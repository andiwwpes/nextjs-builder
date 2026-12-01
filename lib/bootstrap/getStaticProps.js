"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const nextjs_toolkit_1 = require("@silverstripe/nextjs-toolkit");
const queries_1 = require("../build/queries");
const createGetQueryForType_1 = __importDefault(require("../build/createGetQueryForType"));
const createClient_1 = __importDefault(require("../graphql/createClient"));
// Formats current time in a given IANA timezone as "YYYY-MM-DD HH:mm:SS"
const nowInTimeZone = (timeZone) => {
    const d = new Date();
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
    });
    const parts = dtf.formatToParts(d);
    // Return date-time without timezone, e.g. "2025-09-26 06:58:00"
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`;
};
const DEFAULT_REVALIDATE = 60 * 5;
// Per-project override via `revalidate` in ss.config, or SS_REVALIDATE.
const getRevalidate = (project) => {
    var _a;
    const configured = (_a = project.projectConfig) === null || _a === void 0 ? void 0 : _a.revalidate;
    const fromEnv = process.env.SS_REVALIDATE ? Number(process.env.SS_REVALIDATE) : NaN;
    const value = typeof configured === "number" ? configured : fromEnv;
    return isFinite(value) && value > 0 ? value : DEFAULT_REVALIDATE;
};
const getStaticProps = (project) => async (context) => {
    var _a, _b, _c, _d, _e, _f, _g;
    const getQueryForType = (0, createGetQueryForType_1.default)(project);
    const api = (0, createClient_1.default)(project.projectConfig);
    const { getPropsManifest, typeAncestry, availableTemplates } = project.cacheManifest;
    const page = (_b = (_a = context === null || context === void 0 ? void 0 : context.params) === null || _a === void 0 ? void 0 : _a.page) !== null && _b !== void 0 ? _b : [];
    let url;
    if (Array.isArray(page)) {
        url = page.join(`/`);
    }
    else {
        url = page;
    }
    url = (0, nextjs_toolkit_1.linkify)(url);
    if (url.match(/\.[^\/]+$/)) {
        return {
            notFound: true,
        };
    }
    if (!availableTemplates) {
        throw new Error(`No available templates found`);
    }
    const templates = Object.keys(availableTemplates);
    try {
        // The prebuild manifest saves a CMS round trip for known links. Draft
        // previews and unknown links still resolve the type live.
        const linkTypes = (_d = (_c = project.cacheManifest) === null || _c === void 0 ? void 0 : _c.linkTypes) !== null && _d !== void 0 ? _d : {};
        let type = context.draftMode ? undefined : linkTypes[url];
        if (!type) {
            const typeResolutionResult = await api.query(queries_1.TYPE_RESOLUTION_QUERY, { links: [url] });
            if (!typeResolutionResult ||
                typeResolutionResult.typesForLinks.length === 0) {
                return {
                    notFound: true,
                };
            }
            type = typeResolutionResult.typesForLinks[0].type;
        }
        const data = {
            query: null,
            extraProps: null,
        };
        if (type === 'RedirectorPage') {
            const redirData = await api.query(queries_1.REDIRECTOR_PAGE_QUERY, { link: `${url}` });
            const redirectData = redirData.readOneRedirectorPage;
            let redirectUrl = '/';
            if (redirectData.redirectionType === 'Internal')
                redirectUrl = redirectData.linkTo.link;
            if (redirectData.redirectionType === 'External')
                redirectUrl = redirectData.externalURL;
            if (redirectData.redirectionType === 'File')
                redirectUrl = redirectData.linkToFile.absoluteLink;
            return {
                redirect: {
                    destination: redirectUrl,
                    permanent: false,
                },
            };
        }
        // @ts-ignore
        const ancestors = (_e = typeAncestry[type]) !== null && _e !== void 0 ? _e : [];
        const stage = context.draftMode ? `DRAFT` : `LIVE`;
        const now = nowInTimeZone("Pacific/Auckland");
        const queryStr = getQueryForType(type);
        if (queryStr) {
            // Provide an optional `$now` variable for queries that use it.
            // Servers ignore extra variables if not declared in the operation.
            data.query = (_f = (await api.query(queryStr, { link: url, stage, now }))) !== null && _f !== void 0 ? _f : null;
        }
        const propsKey = (0, nextjs_toolkit_1.resolveAncestry)(type, ancestors, Object.keys(getPropsManifest));
        // @ts-ignore
        const propsFunc = propsKey ? (_g = getPropsManifest[propsKey]) !== null && _g !== void 0 ? _g : null : null;
        if (propsFunc) {
            data.extraProps = await propsFunc(data.query);
        }
        let basePageData = null;
        if (data.query) {
            for (const key in data.query) {
                const leObj = data.query[key];
                if (leObj.basePageData) {
                    basePageData = JSON.parse(leObj.basePageData);
                }
            }
        }
        if (basePageData !== null && stage !== `DRAFT`) {
            if (basePageData.isPublishedInTheFuture) {
                return {
                    notFound: true,
                };
            }
        }
        const componentProps = {
            props: {
                data,
                type,
                templates,
            },
            revalidate: getRevalidate(project)
        };
        return componentProps;
        // might be not found  
    }
    catch (err) {
        // @ts-ignore
        if (typeof err.message !== 'undefined' && err.message.includes('could not be found')) {
            return {
                notFound: true,
            };
        }
        throw err;
    }
};
exports.default = getStaticProps;
//# sourceMappingURL=getStaticProps.js.map