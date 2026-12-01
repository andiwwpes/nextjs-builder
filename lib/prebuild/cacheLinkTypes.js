"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const nextjs_toolkit_1 = require("@silverstripe/nextjs-toolkit");
const queries_1 = require("../build/queries");
const createClient_1 = __importDefault(require("../graphql/createClient"));
const write_1 = require("../cache/write");
const CHUNK_SIZE = 100;
/**
 * Build a `link => type` map once, so getStaticProps does not have to ask the
 * CMS to resolve the type of every fallback page before querying it.
 *
 * The file is written to .ss-cache, which createCacheManifest imports into the
 * server bundle, so it is available at runtime and not dependent on a loose
 * file being deployed.
 */
exports.default = async (ssConfig) => {
    var _a, _b, _c;
    const api = (0, createClient_1.default)(ssConfig);
    const staticPayload = await api.query(queries_1.STATIC_PAYLOAD_QUERY);
    const links = ((_b = (_a = staticPayload === null || staticPayload === void 0 ? void 0 : staticPayload.staticBuild) === null || _a === void 0 ? void 0 : _a.links) !== null && _b !== void 0 ? _b : []).map((link) => link.link);
    const types = {};
    for (let offset = 0; offset < links.length; offset += CHUNK_SIZE) {
        const chunk = links.slice(offset, offset + CHUNK_SIZE);
        const result = await api.query(queries_1.TYPE_RESOLUTION_QUERY, { links: chunk });
        for (const row of (_c = result === null || result === void 0 ? void 0 : result.typesForLinks) !== null && _c !== void 0 ? _c : []) {
            types[(0, nextjs_toolkit_1.linkify)(row.link)] = row.type;
        }
    }
    (0, write_1.writeJSONFile)(`.linkTypes.json`, types);
    console.log(`Link types cached: ${Object.keys(types).length}`);
};
//# sourceMappingURL=cacheLinkTypes.js.map