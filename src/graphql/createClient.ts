import { readQueryCache } from "../cache/queryCache"
import {
  getCacheKey,
  getQueryName,
  hasPageInfoField,
  ProjectConfig,
} from "@silverstripe/nextjs-toolkit"
import fetch from "node-fetch"
import { parse } from "graphql"

interface ChunkedFetch {
  [key: string]: {
    nodes: Array<{ [key: string]: unknown }>
    pageInfo: {
      hasNextPage: boolean
    }
  }
}

export interface Variables {
  [key: string]: any
}

const timeoutFromEnv = Number(process.env.SS_GRAPHQL_TIMEOUT_MS ?? 30000)
const TIMEOUT_MS = isFinite(timeoutFromEnv) && timeoutFromEnv > 0 ? timeoutFromEnv : 30000

const retriesFromEnv = Number(process.env.SS_GRAPHQL_RETRIES ?? 2)
const RETRIES = isFinite(retriesFromEnv) ? Math.max(0, retriesFromEnv) : 2

const concurrencyFromEnv = Number(process.env.SS_GRAPHQL_CONCURRENCY ?? 4)
const CONCURRENCY =
  isFinite(concurrencyFromEnv) && concurrencyFromEnv > 0 ? concurrencyFromEnv : 4

// Shared across every client in this process, so a build cannot burst the CMS.
let activeRequests = 0
const waiting: Array<() => void> = []

const acquire = (): Promise<void> =>
  new Promise((resolve) => {
    if (activeRequests < CONCURRENCY) {
      activeRequests++
      resolve()
      return
    }
    waiting.push(resolve)
  })

const release = (): void => {
  const next = waiting.shift()
  if (next) {
    next()
    return
  }
  activeRequests = Math.max(0, activeRequests - 1)
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

// Timeouts (AbortError) are deliberately not retryable: retrying a hung CMS
// three times would take 90s and defeat the point of the timeout.
const isNetworkError = (error: any): boolean =>
  error?.name === "FetchError" ||
  error instanceof TypeError ||
  ["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN"].includes(error?.code)

const formatRequestError = (error: unknown, query: string, variables: Variables): string => `
    There was a network error during the request:

    ${error}

    Query:

    ${query}

    Variables:

    ${JSON.stringify(variables)}

            `

const createClient = (projectConfig: ProjectConfig) => {

  const query = async (query: string, variables: Variables = {}) => {
    const cacheKey = getCacheKey(query, variables)
    if (cacheKey) {
      const existing = readQueryCache(cacheKey)
      if (existing) {
        return existing
      }
    }

    const clientConfig = projectConfig.client()
    if (!clientConfig.endpoint) {
      throw new Error(`
            You have no graphql endpoint specified. Please add it to the "client()" function in ss.config.js
            `)
    }

    // add nextJS tag
    const cacheTag = variables.link ? `tag-${variables.link.replaceAll('/', '--')}--page` : `other-tag`

    clientConfig.options.headers["Content-Type"] = `application/json`
    const options = {
      ...clientConfig.options,
      method: `POST`,
      body: JSON.stringify({
        query,
        variables,
      }),
      next: {
        tags: [`${cacheTag}`]
      }
    }

    for (let attempt = 0; attempt <= RETRIES; attempt++) {
      await acquire()
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

      try {
        const res = await fetch(clientConfig.endpoint, {
          ...options,
          signal: controller.signal as any,
        })

        if (!res.ok) {
          const error: any = new Error(`HTTP ${res.status} ${res.statusText}`)
          error.retryable = res.status === 429 || res.status >= 500
          throw error
        }

        const json = await res.json()
        if (json.errors) {
          const error: any = new Error(`
    There was a problem with your GraphQL query:

    ${JSON.stringify(json.errors)}

    Query:

    ${query}

    Variables:

    ${JSON.stringify(variables)}

                `)
          error.retryable = false
          throw error
        }

        return json.data ?? null
      } catch (e) {
        const retryable = (e as any)?.retryable ?? isNetworkError(e)
        if (retryable && attempt < RETRIES) {
          await sleep(250 * 2 ** attempt + Math.floor(Math.random() * 100))
          continue
        }

        if ((e as any)?.retryable === false) {
          throw e
        }

        throw new Error(formatRequestError(e, query, variables))
      } finally {
        clearTimeout(timer)
        release()
      }
    }

    return null

  }


  const createChunkFetch = (queryStr: string, variables: Variables = {}) => {
    const doc = parse(queryStr)
    const queryName = getQueryName(doc)
    if (!queryName) {
      throw new Error(`No query name found on ${queryStr}`)
    }
    if (!hasPageInfoField(doc)) {
      throw new Error(
        `Cannot chunk query ${queryName} because it has no pageInfo selection`
      )
    }
    const limit = variables.limit ?? 100
    let offset = 0
    let hasMore = true

    const fetcher = async (): Promise<ChunkedFetch | null> => {
      if (!hasMore) {
        return null
      }
      const paginatedVariables = {
        ...variables,
        limit,
        offset,
      }
      const result = await query(queryStr, paginatedVariables)
      hasMore = result[queryName].pageInfo.hasNextPage
      offset += limit

      return result
    }

    return fetcher
  }

  return {
    query,
    createChunkFetch,
  }
}

export default createClient
