// SPDX-License-Identifier: AGPL-3.0-only

import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

/**
 * Хэшировать пароль
 * @param password - открытый пароль
 * @returns хэшированный пароль
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    return await bcrypt.hash(password, SALT_ROUNDS);
  } catch (error) {
    throw new Error('Failed to hash password');
  }
}

/**
 * Проверить пароль
 * @param password - открытый пароль
 * @param hash - хэшированный пароль
 * @returns true если пароли совпадают
 */
export async function comparePassword(
  password: string,
  hash: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch (error) {
    throw new Error('Failed to compare passwords');
  }
}
