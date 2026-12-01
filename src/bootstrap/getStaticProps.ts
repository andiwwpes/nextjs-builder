import { GetStaticProps } from "next"
import { CoreQueries } from "../../types"
import {
  resolveAncestry,
  linkify,
} from "@silverstripe/nextjs-toolkit"
import { TYPE_RESOLUTION_QUERY, REDIRECTOR_PAGE_QUERY } from "../build/queries"
import createGetQueryForType from "../build/createGetQueryForType"
import createClient from "../graphql/createClient"
import { ProjectState } from "@silverstripe/nextjs-toolkit"

// Formats current time in a given IANA timezone as "YYYY-MM-DD HH:mm:SS"
const nowInTimeZone = (timeZone: string): string => {
  const d = new Date()

  // Get date/time parts in the target timezone
  const dtf = new Intl.DateTimeFormat("en-NZ", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })
  const parts = dtf.formatToParts(d)

  // Return date-time without timezone, e.g. "2025-09-26 06:58:00"
  const map: Record<string, string> = Object.fromEntries(parts.map(p => [p.type, p.value]))
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`
}

const DEFAULT_REVALIDATE = 60 * 5

// Per-project override via `revalidate` in ss.config, or SS_REVALIDATE.
const getRevalidate = (project: ProjectState): number => {
  const configured = (project.projectConfig as any)?.revalidate
  const fromEnv = process.env.SS_REVALIDATE ? Number(process.env.SS_REVALIDATE) : NaN
  const value = typeof configured === "number" ? configured : fromEnv

  return isFinite(value) && value > 0 ? value : DEFAULT_REVALIDATE
}

const getStaticProps = (project: ProjectState): GetStaticProps => async context => {
  const getQueryForType = createGetQueryForType(project)
  const api = createClient(project.projectConfig)
  const { getPropsManifest, typeAncestry, availableTemplates } = project.cacheManifest
  const page = context?.params?.page ?? []
  let url
  if (Array.isArray(page)) {
    url = page.join(`/`)
  } else {
    url = page
  }

  url = linkify(url)

  if (url.match(/\.[^\/]+$/)) {
    return {
      notFound: true,
    }
  }
  if (!availableTemplates) {
    throw new Error(`No available templates found`)
  }

  const templates = Object.keys(availableTemplates)
  
  try {
    // The prebuild manifest saves a CMS round trip for known links. Draft
    // previews and unknown links still resolve the type live.
    const linkTypes = (project.cacheManifest as any)?.linkTypes ?? {}
    let type: string | undefined = context.draftMode ? undefined : linkTypes[url]

    if (!type) {
      const typeResolutionResult: CoreQueries = await api.query(
        TYPE_RESOLUTION_QUERY,
        { links: [url] }
      )

      if (
        !typeResolutionResult ||
        typeResolutionResult.typesForLinks.length === 0
      ) {
        return {
          notFound: true,
        }
      }

      type = typeResolutionResult.typesForLinks[0].type
    }

    const data = {
      query: null,
      extraProps: null,
    }

    if(type==='RedirectorPage') {
      const redirData = await api.query(
        REDIRECTOR_PAGE_QUERY,
        { link: `${url}` }
      )
      const redirectData = redirData.readOneRedirectorPage

      let redirectUrl = '/'
      if(redirectData.redirectionType==='Internal') redirectUrl = redirectData.linkTo.link
      if(redirectData.redirectionType==='External') redirectUrl = redirectData.externalURL
      if(redirectData.redirectionType==='File')     redirectUrl = redirectData.linkToFile.absoluteLink

      return {
        redirect: {
          destination: redirectUrl, 
          permanent: false, 
        },
      }
    }

    // @ts-ignore
    const ancestors = typeAncestry[type] ?? []
    const stage = context.draftMode ? `DRAFT` : `LIVE`
    const now = nowInTimeZone("Pacific/Auckland")
    const queryStr = getQueryForType(type)
    if (queryStr) {
      // Provide an optional `$now` variable for queries that use it.
      // Servers ignore extra variables if not declared in the operation.
      data.query = (await api.query(queryStr, { link: url, stage, now })) ?? null
    }

    const propsKey = resolveAncestry(
      type,
      ancestors,
      Object.keys(getPropsManifest)
    )
    // @ts-ignore
    const propsFunc = propsKey ? getPropsManifest[propsKey] ?? null : null
    if (propsFunc) {
      data.extraProps = await propsFunc(data.query)
    }


    let basePageData = null

    if(data.query) {
      for (const key in (data.query as any)) {
        const leObj:any = (data.query as any)[key];
        if(leObj.basePageData) {
          basePageData = JSON.parse(leObj.basePageData)
        }
      }
    }
    if( basePageData!==null && stage!==`DRAFT`) {
      if(basePageData.isPublishedInTheFuture) {
        return {
          notFound: true,
        }
      }
    }


    const componentProps = {
      props: {
        data,
        type,
        templates,
      },
      revalidate: getRevalidate(project)
    }
    return componentProps

  // might be not found  
  } catch(err) {

    // @ts-ignore
    if( typeof (err.message as string) !== 'undefined' && (err.message as string).includes('could not be found') ) { 
      return {
        notFound: true,
      }
    }
    
    throw err
  }
}

export default getStaticProps
