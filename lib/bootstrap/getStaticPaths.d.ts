import { GetStaticPaths } from "next";
import { ProjectState } from "@silverstripe/nextjs-toolkit";
type PathFilter = (link: string) => boolean;
export declare const getStaticPaths: (project: ProjectState & {
    pathFilter?: PathFilter;
}) => GetStaticPaths;
export default getStaticPaths;
