"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a, _b, _c;
Object.defineProperty(exports, "__esModule", { value: true });
const queryCache_1 = require("../cache/queryCache");
const nextjs_toolkit_1 = require("@silverstripe/nextjs-toolkit");
const node_fetch_1 = __importDefault(require("node-fetch"));
const graphql_1 = require("graphql");
const timeoutFromEnv = Number((_a = process.env.SS_GRAPHQL_TIMEOUT_MS) !== null && _a !== void 0 ? _a : 30000);
const TIMEOUT_MS = isFinite(timeoutFromEnv) && timeoutFromEnv > 0 ? timeoutFromEnv : 30000;
const retriesFromEnv = Number((_b = process.env.SS_GRAPHQL_RETRIES) !== null && _b !== void 0 ? _b : 2);
const RETRIES = isFinite(retriesFromEnv) ? Math.max(0, retriesFromEnv) : 2;
const concurrencyFromEnv = Number((_c = process.env.SS_GRAPHQL_CONCURRENCY) !== null && _c !== void 0 ? _c : 4);
const CONCURRENCY = isFinite(concurrencyFromEnv) && concurrencyFromEnv > 0 ? concurrencyFromEnv : 4;
// Shared across every client in this process, so a build cannot burst the CMS.
let activeRequests = 0;
const waiting = [];
const acquire = () => new Promise((resolve) => {
    if (activeRequests < CONCURRENCY) {
        activeRequests++;
        resolve();
        return;
    }
    waiting.push(resolve);
});
const release = () => {
    const next = waiting.shift();
    if (next) {
        next();
        return;
    }
    activeRequests = Math.max(0, activeRequests - 1);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// Timeouts (AbortError) are deliberately not retryable: retrying a hung CMS
// three times would take 90s and defeat the point of the timeout.
const isNetworkError = (error) => (error === null || error === void 0 ? void 0 : error.name) === "FetchError" ||
    error instanceof TypeError ||
    ["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN"].includes(error === null || error === void 0 ? void 0 : error.code);
const formatRequestError = (error, query, variables) => `
    There was a network error during the request:

    ${error}

    Query:

    ${query}

    Variables:

    ${JSON.stringify(variables)}

            `;
const createClient = (projectConfig) => {
    const query = async (query, variables = {}) => {
        var _a, _b;
        const cacheKey = (0, nextjs_toolkit_1.getCacheKey)(query, variables);
        if (cacheKey) {
            const existing = (0, queryCache_1.readQueryCache)(cacheKey);
            if (existing) {
                return existing;
            }
        }
        const clientConfig = projectConfig.client();
        if (!clientConfig.endpoint) {
            throw new Error(`
            You have no graphql endpoint specified. Please add it to the "client()" function in ss.config.js
            `);
        }
        // add nextJS tag
        const cacheTag = variables.link ? `tag-${variables.link.replaceAll('/', '--')}--page` : `other-tag`;
        clientConfig.options.headers["Content-Type"] = `application/json`;
        const options = Object.assign(Object.assign({}, clientConfig.options), { method: `POST`, body: JSON.stringify({
                query,
                variables,
            }), next: {
                tags: [`${cacheTag}`]
            } });
        for (let attempt = 0; attempt <= RETRIES; attempt++) {
            await acquire();
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
            try {
                const res = await (0, node_fetch_1.default)(clientConfig.endpoint, Object.assign(Object.assign({}, options), { signal: controller.signal }));
                if (!res.ok) {
                    const error = new Error(`HTTP ${res.status} ${res.statusText}`);
                    error.retryable = res.status === 429 || res.status >= 500;
                    throw error;
                }
                const json = await res.json();
                if (json.errors) {
                    const error = new Error(`
    There was a problem with your GraphQL query:

    ${JSON.stringify(json.errors)}

    Query:

    ${query}

    Variables:

    ${JSON.stringify(variables)}

                `);
                    error.retryable = false;
                    throw error;
                }
                return (_a = json.data) !== null && _a !== void 0 ? _a : null;
            }
            catch (e) {
                const retryable = (_b = e === null || e === void 0 ? void 0 : e.retryable) !== null && _b !== void 0 ? _b : isNetworkError(e);
                if (retryable && attempt < RETRIES) {
                    await sleep(250 * 2 ** attempt + Math.floor(Math.random() * 100));
                    continue;
                }
                if ((e === null || e === void 0 ? void 0 : e.retryable) === false) {
                    throw e;
                }
                throw new Error(formatRequestError(e, query, variables));
            }
            finally {
                clearTimeout(timer);
                release();
            }
        }
        return null;
    };
    const createChunkFetch = (queryStr, variables = {}) => {
        var _a;
        const doc = (0, graphql_1.parse)(queryStr);
        const queryName = (0, nextjs_toolkit_1.getQueryName)(doc);
        if (!queryName) {
            throw new Error(`No query name found on ${queryStr}`);
        }
        if (!(0, nextjs_toolkit_1.hasPageInfoField)(doc)) {
            throw new Error(`Cannot chunk query ${queryName} because it has no pageInfo selection`);
        }
        const limit = (_a = variables.limit) !== null && _a !== void 0 ? _a : 100;
        let offset = 0;
        let hasMore = true;
        const fetcher = async () => {
            if (!hasMore) {
                return null;
            }
            const paginatedVariables = Object.assign(Object.assign({}, variables), { limit,
                offset });
            const result = await query(queryStr, paginatedVariables);
            hasMore = result[queryName].pageInfo.hasNextPage;
            offset += limit;
            return result;
        };
        return fetcher;
    };
    return {
        query,
        createChunkFetch,
    };
};
exports.default = createClient;
//# sourceMappingURL=createClient.js.map