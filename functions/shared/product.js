// GENERATED from mobile/src/shared/product.ts. Edit that file, then run: npm run shared:build
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BRAND = void 0;
const brand_json_1 = __importDefault(require("./brand.json"));
exports.BRAND = {
    name: { en: brand_json_1.default.name, ar: brand_json_1.default.nameAr },
    tagline: { en: brand_json_1.default.tagline, ar: brand_json_1.default.taglineAr },
    scheme: brand_json_1.default.scheme,
    appId: brand_json_1.default.appId,
};
