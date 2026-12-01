import { linkify, ProjectConfig } from "@silverstripe/nextjs-toolkit"
import { STATIC_PAYLOAD_QUERY, TYPE_RESOLUTION_QUERY } from "../build/queries"
import createClient from "../graphql/createClient"
import { writeJSONFile } from "../cache/write"

const CHUNK_SIZE = 100

/**
 * Build a `link => type` map once, so getStaticProps does not have to ask the
 * CMS to resolve the type of every fallback page before querying it.
 *
 * The file is written to .ss-cache, which createCacheManifest imports into the
 * server bundle, so it is available at runtime and not dependent on a loose
 * file being deployed.
 */
export default async (ssConfig: ProjectConfig): Promise<void> => {
    const api = createClient(ssConfig)
    const staticPayload: any = await api.query(STATIC_PAYLOAD_QUERY)
    const links: string[] = (staticPayload?.staticBuild?.links ?? []).map(
        (link: any) => link.link
    )

    const types: { [link: string]: string } = {}

    for (let offset = 0; offset < links.length; offset += CHUNK_SIZE) {
        const chunk = links.slice(offset, offset + CHUNK_SIZE)
        const result: any = await api.query(TYPE_RESOLUTION_QUERY, { links: chunk })

        for (const row of result?.typesForLinks ?? []) {
            types[linkify(row.link)] = row.type
        }
    }

    writeJSONFile(`.linkTypes.json`, types)
    console.log(`Link types cached: ${Object.keys(types).length}`)
}
