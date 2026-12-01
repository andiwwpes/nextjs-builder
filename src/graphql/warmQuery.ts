import { writeQueryCache } from "../cache/queryCache"
import { getCacheKey } from "@silverstripe/nextjs-toolkit"
import { Variables } from "./createClient"

const warmQuery = (query: string, variables: Variables, result: unknown) => {
    const key = getCacheKey(query, variables)
    if (!key) {
        return
    }
    writeQueryCache(key, result)
}

export default warmQuery
