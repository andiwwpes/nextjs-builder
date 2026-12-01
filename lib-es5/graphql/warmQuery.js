"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var queryCache_1 = require("../cache/queryCache");
var nextjs_toolkit_1 = require("@silverstripe/nextjs-toolkit");
var warmQuery = function (query, variables, result) {
    var key = (0, nextjs_toolkit_1.getCacheKey)(query, variables);
    if (!key) {
        return;
    }
    (0, queryCache_1.writeQueryCache)(key, result);
};
exports.default = warmQuery;
//# sourceMappingURL=warmQuery.js.map