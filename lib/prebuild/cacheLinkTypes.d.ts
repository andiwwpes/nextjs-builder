import { ProjectConfig } from "@silverstripe/nextjs-toolkit";
/**
 * Build a `link => type` map once, so getStaticProps does not have to ask the
 * CMS to resolve the type of every fallback page before querying it.
 *
 * The file is written to .ss-cache, which createCacheManifest imports into the
 * server bundle, so it is available at runtime and not dependent on a loose
 * file being deployed.
 */
declare const _default: (ssConfig: ProjectConfig) => Promise<void>;
export default _default;
