"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a, _b, _c;
Object.defineProperty(exports, "__esModule", { value: true });
var queryCache_1 = require("../cache/queryCache");
var nextjs_toolkit_1 = require("@silverstripe/nextjs-toolkit");
var node_fetch_1 = __importDefault(require("node-fetch"));
var graphql_1 = require("graphql");
var timeoutFromEnv = Number((_a = process.env.SS_GRAPHQL_TIMEOUT_MS) !== null && _a !== void 0 ? _a : 30000);
var TIMEOUT_MS = isFinite(timeoutFromEnv) && timeoutFromEnv > 0 ? timeoutFromEnv : 30000;
var retriesFromEnv = Number((_b = process.env.SS_GRAPHQL_RETRIES) !== null && _b !== void 0 ? _b : 2);
var RETRIES = isFinite(retriesFromEnv) ? Math.max(0, retriesFromEnv) : 2;
var concurrencyFromEnv = Number((_c = process.env.SS_GRAPHQL_CONCURRENCY) !== null && _c !== void 0 ? _c : 4);
var CONCURRENCY = isFinite(concurrencyFromEnv) && concurrencyFromEnv > 0 ? concurrencyFromEnv : 4;
// Shared across every client in this process, so a build cannot burst the CMS.
var activeRequests = 0;
var waiting = [];
var acquire = function () {
    return new Promise(function (resolve) {
        if (activeRequests < CONCURRENCY) {
            activeRequests++;
            resolve();
            return;
        }
        waiting.push(resolve);
    });
};
var release = function () {
    var next = waiting.shift();
    if (next) {
        next();
        return;
    }
    activeRequests = Math.max(0, activeRequests - 1);
};
var sleep = function (ms) {
    return new Promise(function (resolve) { return setTimeout(resolve, ms); });
};
var isAbortError = function (error) { return (error === null || error === void 0 ? void 0 : error.name) === "AbortError"; };
var isNetworkError = function (error) {
    return isAbortError(error) ||
        (error === null || error === void 0 ? void 0 : error.name) === "FetchError" ||
        error instanceof TypeError ||
        ["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN"].includes(error === null || error === void 0 ? void 0 : error.code);
};
var formatRequestError = function (error, query, variables) { return "\n    There was a network error during the request:\n\n    ".concat(error, "\n\n    Query:\n\n    ").concat(query, "\n\n    Variables:\n\n    ").concat(JSON.stringify(variables), "\n\n            "); };
var createClient = function (projectConfig) {
    var query = function (query, variables) {
        if (variables === void 0) { variables = {}; }
        return __awaiter(void 0, void 0, void 0, function () {
            var cacheKey, existing, clientConfig, cacheTag, options, _loop_1, attempt, state_1;
            var _a, _b;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        cacheKey = (0, nextjs_toolkit_1.getCacheKey)(query, variables);
                        if (cacheKey) {
                            existing = (0, queryCache_1.readQueryCache)(cacheKey);
                            if (existing) {
                                return [2 /*return*/, existing];
                            }
                        }
                        clientConfig = projectConfig.client();
                        if (!clientConfig.endpoint) {
                            throw new Error("\n            You have no graphql endpoint specified. Please add it to the \"client()\" function in ss.config.js\n            ");
                        }
                        cacheTag = variables.link ? "tag-".concat(variables.link.replaceAll('/', '--'), "--page") : "other-tag";
                        clientConfig.options.headers["Content-Type"] = "application/json";
                        options = __assign(__assign({}, clientConfig.options), { method: "POST", body: JSON.stringify({
                                query: query,
                                variables: variables,
                            }), next: {
                                tags: ["".concat(cacheTag)]
                            } });
                        _loop_1 = function (attempt) {
                            var controller, timer, res, error, json, error, e_1, retryable;
                            return __generator(this, function (_d) {
                                switch (_d.label) {
                                    case 0: return [4 /*yield*/, acquire()];
                                    case 1:
                                        _d.sent();
                                        controller = new AbortController();
                                        timer = setTimeout(function () { return controller.abort(); }, TIMEOUT_MS);
                                        _d.label = 2;
                                    case 2:
                                        _d.trys.push([2, 5, 8, 9]);
                                        return [4 /*yield*/, (0, node_fetch_1.default)(clientConfig.endpoint, __assign(__assign({}, options), { signal: controller.signal }))];
                                    case 3:
                                        res = _d.sent();
                                        if (!res.ok) {
                                            error = new Error("HTTP ".concat(res.status, " ").concat(res.statusText));
                                            error.retryable = res.status === 429 || res.status >= 500;
                                            throw error;
                                        }
                                        return [4 /*yield*/, res.json()];
                                    case 4:
                                        json = _d.sent();
                                        if (json.errors) {
                                            error = new Error("\n    There was a problem with your GraphQL query:\n\n    ".concat(JSON.stringify(json.errors), "\n\n    Query:\n\n    ").concat(query, "\n\n    Variables:\n\n    ").concat(JSON.stringify(variables), "\n\n                "));
                                            error.retryable = false;
                                            throw error;
                                        }
                                        return [2 /*return*/, { value: (_a = json.data) !== null && _a !== void 0 ? _a : null }];
                                    case 5:
                                        e_1 = _d.sent();
                                        retryable = (_b = e_1 === null || e_1 === void 0 ? void 0 : e_1.retryable) !== null && _b !== void 0 ? _b : isNetworkError(e_1);
                                        if (!(retryable && attempt < RETRIES)) return [3 /*break*/, 7];
                                        return [4 /*yield*/, sleep(250 * Math.pow(2, attempt) + Math.floor(Math.random() * 100))];
                                    case 6:
                                        _d.sent();
                                        return [2 /*return*/, "continue"];
                                    case 7:
                                        if ((e_1 === null || e_1 === void 0 ? void 0 : e_1.retryable) === false) {
                                            throw e_1;
                                        }
                                        throw new Error(formatRequestError(e_1, query, variables));
                                    case 8:
                                        clearTimeout(timer);
                                        release();
                                        return [7 /*endfinally*/];
                                    case 9: return [2 /*return*/];
                                }
                            });
                        };
                        attempt = 0;
                        _c.label = 1;
                    case 1:
                        if (!(attempt <= RETRIES)) return [3 /*break*/, 4];
                        return [5 /*yield**/, _loop_1(attempt)];
                    case 2:
                        state_1 = _c.sent();
                        if (typeof state_1 === "object")
                            return [2 /*return*/, state_1.value];
                        _c.label = 3;
                    case 3:
                        attempt++;
                        return [3 /*break*/, 1];
                    case 4: return [2 /*return*/, null];
                }
            });
        });
    };
    var createChunkFetch = function (queryStr, variables) {
        var _a;
        if (variables === void 0) { variables = {}; }
        var doc = (0, graphql_1.parse)(queryStr);
        var queryName = (0, nextjs_toolkit_1.getQueryName)(doc);
        if (!queryName) {
            throw new Error("No query name found on ".concat(queryStr));
        }
        if (!(0, nextjs_toolkit_1.hasPageInfoField)(doc)) {
            throw new Error("Cannot chunk query ".concat(queryName, " because it has no pageInfo selection"));
        }
        var limit = (_a = variables.limit) !== null && _a !== void 0 ? _a : 100;
        var offset = 0;
        var hasMore = true;
        var fetcher = function () { return __awaiter(void 0, void 0, void 0, function () {
            var paginatedVariables, result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (!hasMore) {
                            return [2 /*return*/, null];
                        }
                        paginatedVariables = __assign(__assign({}, variables), { limit: limit, offset: offset });
                        return [4 /*yield*/, query(queryStr, paginatedVariables)];
                    case 1:
                        result = _a.sent();
                        hasMore = result[queryName].pageInfo.hasNextPage;
                        offset += limit;
                        return [2 /*return*/, result];
                }
            });
        }); };
        return fetcher;
    };
    return {
        query: query,
        createChunkFetch: createChunkFetch,
    };
};
exports.default = createClient;
//# sourceMappingURL=createClient.js.map