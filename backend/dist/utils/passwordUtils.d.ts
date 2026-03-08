/**
 * Хэшировать пароль
 * @param password - открытый пароль
 * @returns хэшированный пароль
 */
export declare function hashPassword(password: string): Promise<string>;
/**
 * Проверить пароль
 * @param password - открытый пароль
 * @param hash - хэшированный пароль
 * @returns true если пароли совпадают
 */
export declare function comparePassword(password: string, hash: string): Promise<boolean>;
//# sourceMappingURL=passwordUtils.d.ts.map