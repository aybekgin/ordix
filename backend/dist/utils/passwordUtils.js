"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.comparePassword = comparePassword;
const bcrypt_1 = __importDefault(require("bcrypt"));
const SALT_ROUNDS = 10;
/**
 * Хэшировать пароль
 * @param password - открытый пароль
 * @returns хэшированный пароль
 */
async function hashPassword(password) {
    try {
        return await bcrypt_1.default.hash(password, SALT_ROUNDS);
    }
    catch (error) {
        throw new Error('Failed to hash password');
    }
}
/**
 * Проверить пароль
 * @param password - открытый пароль
 * @param hash - хэшированный пароль
 * @returns true если пароли совпадают
 */
async function comparePassword(password, hash) {
    try {
        return await bcrypt_1.default.compare(password, hash);
    }
    catch (error) {
        throw new Error('Failed to compare passwords');
    }
}
//# sourceMappingURL=passwordUtils.js.map