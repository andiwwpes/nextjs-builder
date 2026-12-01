"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const queryCache_1 = require("../cache/queryCache");
const nextjs_toolkit_1 = require("@silverstripe/nextjs-toolkit");
const warmQuery = (query, variables, result) => {
    const key = (0, nextjs_toolkit_1.getCacheKey)(query, variables);
    if (!key) {
        return;
    }
    (0, queryCache_1.writeQueryCache)(key, result);
};
exports.default = warmQuery;
//# sourceMappingURL=warmQuery.js.map