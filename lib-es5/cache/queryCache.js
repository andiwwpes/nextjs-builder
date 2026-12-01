"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetQueryCache = exports.flushQueryCache = exports.writeQueryCache = exports.readQueryCache = void 0;
var read_1 = require("./read");
var write_1 = require("./write");
/**
 * Process-level view of `.queryCache.json`.
 *
 * The file is read once and kept in memory. `warmQuery` only mutates the map
 * and marks it dirty; `flushQueryCache` writes it once. Previously every query
 * parsed the whole file and every warmed link rewrote it, which made a build
 * quadratic in the number of links.
 */
var cache = null;
var dirty = false;
var getCache = function () {
    var _a;
    if (cache === null) {
        cache = (_a = (0, read_1.loadJSONFile)(".queryCache.json")) !== null && _a !== void 0 ? _a : {};
    }
    return cache;
};
var readQueryCache = function (key) {
    var _a;
    return (_a = getCache()[key]) !== null && _a !== void 0 ? _a : null;
};
exports.readQueryCache = readQueryCache;
var writeQueryCache = function (key, result) {
    getCache()[key] = result;
    dirty = true;
};
exports.writeQueryCache = writeQueryCache;
var flushQueryCache = function () {
    if (!dirty || cache === null) {
        return;
    }
    (0, write_1.writeJSONFile)(".queryCache.json", cache);
    dirty = false;
};
exports.flushQueryCache = flushQueryCache;
var resetQueryCache = function () {
    cache = null;
    dirty = false;
};
exports.resetQueryCache = resetQueryCache;
//# sourceMappingURL=queryCache.js.map