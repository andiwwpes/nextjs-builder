import { loadJSONFile } from "./read"
import { writeJSONFile } from "./write"

/**
 * Process-level view of `.queryCache.json`.
 *
 * The file is read once and kept in memory. `warmQuery` only mutates the map
 * and marks it dirty; `flushQueryCache` writes it once. Previously every query
 * parsed the whole file and every warmed link rewrote it, which made a build
 * quadratic in the number of links.
 */
let cache: { [key: string]: unknown } | null = null
let dirty = false

const getCache = (): { [key: string]: unknown } => {
    if (cache === null) {
        cache = loadJSONFile(`.queryCache.json`) ?? {}
    }
    return cache as { [key: string]: unknown }
}

export const readQueryCache = (key: string): unknown | null => {
    return getCache()[key] ?? null
}

export const writeQueryCache = (key: string, result: unknown): void => {
    getCache()[key] = result
    dirty = true
}

export const flushQueryCache = (): void => {
    if (!dirty || cache === null) {
        return
    }
    writeJSONFile(`.queryCache.json`, cache)
    dirty = false
}

export const resetQueryCache = (): void => {
    cache = null
    dirty = false
}
