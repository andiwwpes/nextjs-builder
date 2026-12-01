"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
var nextjs_toolkit_1 = require("@silverstripe/nextjs-toolkit");
var queries_1 = require("../build/queries");
var createGetQueryForType_1 = __importDefault(require("../build/createGetQueryForType"));
var createClient_1 = __importDefault(require("../graphql/createClient"));
// Formats current time in a given IANA timezone as "YYYY-MM-DD HH:mm:SS"
var nowInTimeZone = function (timeZone) {
    var d = new Date();
    // Get date/time parts in the target timezone
    var dtf = new Intl.DateTimeFormat("en-NZ", {
        timeZone: timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    });
    var parts = dtf.formatToParts(d);
    // Return date-time without timezone, e.g. "2025-09-26 06:58:00"
    var map = Object.fromEntries(parts.map(function (p) { return [p.type, p.value]; }));
    return "".concat(map.year, "-").concat(map.month, "-").concat(map.day, " ").concat(map.hour, ":").concat(map.minute, ":").concat(map.second);
};
var DEFAULT_REVALIDATE = 60 * 5;
// Per-project override via `revalidate` in ss.config, or SS_REVALIDATE.
var getRevalidate = function (project) {
    var _a;
    var configured = (_a = project.projectConfig) === null || _a === void 0 ? void 0 : _a.revalidate;
    var fromEnv = process.env.SS_REVALIDATE ? Number(process.env.SS_REVALIDATE) : NaN;
    var value = typeof configured === "number" ? configured : fromEnv;
    return isFinite(value) && value > 0 ? value : DEFAULT_REVALIDATE;
};
var getStaticProps = function (project) { return function (context) { return __awaiter(void 0, void 0, void 0, function () {
    var getQueryForType, api, _a, getPropsManifest, typeAncestry, availableTemplates, page, url, templates, linkTypes, type, typeResolutionResult, data, redirData, redirectData, redirectUrl, ancestors, stage, now, queryStr, _b, propsKey, propsFunc, _c, basePageData, key, leObj, componentProps, err_1;
    var _d, _e, _f, _g, _h, _j, _k;
    return __generator(this, function (_l) {
        switch (_l.label) {
            case 0:
                getQueryForType = (0, createGetQueryForType_1.default)(project);
                api = (0, createClient_1.default)(project.projectConfig);
                _a = project.cacheManifest, getPropsManifest = _a.getPropsManifest, typeAncestry = _a.typeAncestry, availableTemplates = _a.availableTemplates;
                page = (_e = (_d = context === null || context === void 0 ? void 0 : context.params) === null || _d === void 0 ? void 0 : _d.page) !== null && _e !== void 0 ? _e : [];
                if (Array.isArray(page)) {
                    url = page.join("/");
                }
                else {
                    url = page;
                }
                url = (0, nextjs_toolkit_1.linkify)(url);
                if (url.match(/\.[^\/]+$/)) {
                    return [2 /*return*/, {
                            notFound: true,
                        }];
                }
                if (!availableTemplates) {
                    throw new Error("No available templates found");
                }
                templates = Object.keys(availableTemplates);
                _l.label = 1;
            case 1:
                _l.trys.push([1, 10, , 11]);
                linkTypes = (_g = (_f = project.cacheManifest) === null || _f === void 0 ? void 0 : _f.linkTypes) !== null && _g !== void 0 ? _g : {};
                type = context.draftMode ? undefined : linkTypes[url];
                if (!!type) return [3 /*break*/, 3];
                return [4 /*yield*/, api.query(queries_1.TYPE_RESOLUTION_QUERY, { links: [url] })];
            case 2:
                typeResolutionResult = _l.sent();
                if (!typeResolutionResult ||
                    typeResolutionResult.typesForLinks.length === 0) {
                    return [2 /*return*/, {
                            notFound: true,
                        }];
                }
                type = typeResolutionResult.typesForLinks[0].type;
                _l.label = 3;
            case 3:
                data = {
                    query: null,
                    extraProps: null,
                };
                if (!(type === 'RedirectorPage')) return [3 /*break*/, 5];
                return [4 /*yield*/, api.query(queries_1.REDIRECTOR_PAGE_QUERY, { link: "".concat(url) })];
            case 4:
                redirData = _l.sent();
                redirectData = redirData.readOneRedirectorPage;
                redirectUrl = '/';
                if (redirectData.redirectionType === 'Internal')
                    redirectUrl = redirectData.linkTo.link;
                if (redirectData.redirectionType === 'External')
                    redirectUrl = redirectData.externalURL;
                if (redirectData.redirectionType === 'File')
                    redirectUrl = redirectData.linkToFile.absoluteLink;
                return [2 /*return*/, {
                        redirect: {
                            destination: redirectUrl,
                            permanent: false,
                        },
                    }];
            case 5:
                ancestors = (_h = typeAncestry[type]) !== null && _h !== void 0 ? _h : [];
                stage = context.draftMode ? "DRAFT" : "LIVE";
                now = nowInTimeZone("Pacific/Auckland");
                queryStr = getQueryForType(type);
                if (!queryStr) return [3 /*break*/, 7];
                // Provide an optional `$now` variable for queries that use it.
                // Servers ignore extra variables if not declared in the operation.
                _b = data;
                return [4 /*yield*/, api.query(queryStr, { link: url, stage: stage, now: now })];
            case 6:
                // Provide an optional `$now` variable for queries that use it.
                // Servers ignore extra variables if not declared in the operation.
                _b.query = (_j = (_l.sent())) !== null && _j !== void 0 ? _j : null;
                _l.label = 7;
            case 7:
                propsKey = (0, nextjs_toolkit_1.resolveAncestry)(type, ancestors, Object.keys(getPropsManifest));
                propsFunc = propsKey ? (_k = getPropsManifest[propsKey]) !== null && _k !== void 0 ? _k : null : null;
                if (!propsFunc) return [3 /*break*/, 9];
                _c = data;
                return [4 /*yield*/, propsFunc(data.query)];
            case 8:
                _c.extraProps = _l.sent();
                _l.label = 9;
            case 9:
                basePageData = null;
                if (data.query) {
                    for (key in data.query) {
                        leObj = data.query[key];
                        if (leObj.basePageData) {
                            basePageData = JSON.parse(leObj.basePageData);
                        }
                    }
                }
                if (basePageData !== null && stage !== "DRAFT") {
                    if (basePageData.isPublishedInTheFuture) {
                        return [2 /*return*/, {
                                notFound: true,
                            }];
                    }
                }
                componentProps = {
                    props: {
                        data: data,
                        type: type,
                        templates: templates,
                    },
                    revalidate: getRevalidate(project)
                };
                return [2 /*return*/, componentProps
                    // might be not found  
                ];
            case 10:
                err_1 = _l.sent();
                // @ts-ignore
                if (typeof err_1.message !== 'undefined' && err_1.message.includes('could not be found')) {
                    return [2 /*return*/, {
                            notFound: true,
                        }];
                }
                throw err_1;
            case 11: return [2 /*return*/];
        }
    });
}); }; };
exports.default = getStaticProps;
//# sourceMappingURL=getStaticProps.js.map