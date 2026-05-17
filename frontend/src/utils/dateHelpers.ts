// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Утилиты для работы с датами и временем
 */

/**
 * Получить последний элемент массива
 */
export const getLastItem = <T,>(arr: T[]): T | undefined =>
  arr.length > 0 ? arr[arr.length - 1] : undefined;

/**
 * Получить предпоследний элемент массива
 */
export const getSecondLastItem = <T,>(arr: T[]): T | undefined =>
  arr.length > 1 ? arr[arr.length - 2] : undefined;

/**
 * Преобразовать строку 'today' в реальную дату для сравнения
 * Если дата это 'today', используем todayStr, иначе парсим как есть
 */
export const getComparableDate = (dateStr: string, todayStr: string): Date => {
  const actualDateStr = dateStr === 'today' ? todayStr : dateStr;
  return new Date(actualDateStr);
};

/**
 * Проверить, является ли дата датой "сегодня"
 */
export const isTodayDate = (dateStr: string, todayStr: string): boolean => {
  const comparableDate = getComparableDate(dateStr, todayStr);
  const today = new Date(todayStr);
  return (
    comparableDate.getDate() === today.getDate() &&
    comparableDate.getMonth() === today.getMonth() &&
    comparableDate.getFullYear() === today.getFullYear()
  );
};

/**
 * Проверить, является ли ISO datetime строка датой "сегодня"
 * Принимает ISO формат "2026-04-09T14:30:45Z" и сравнивает только дату (без времени)
 */
export const isCreatedAtToday = (createdAt: string | undefined, todayStr: string): boolean => {
  if (!createdAt) return false;

  try {
    const date = new Date(createdAt);
    const [day, month, year] = todayStr.split('.').map(Number);
    const today = new Date(year, month - 1, day);

    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  } catch (error) {
    return false;
  }
};

/**
 * Получить дату (без времени) из ISO datetime строки в формате DD.MM.YYYY
 */
export const getDateFromCreatedAt = (createdAt: string | undefined): string => {
  if (!createdAt) return '';

  try {
    const date = new Date(createdAt);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  } catch (error) {
    return '';
  }
};

/**
 * Сравнить две ISO datetime строки - возвращает true если даты (без времени) совпадают
 */
export const isSameDateCreatedAt = (createdAt1: string | undefined, createdAt2: string | undefined): boolean => {
  if (!createdAt1 || !createdAt2) return false;

  const date1 = getDateFromCreatedAt(createdAt1);
  const date2 = getDateFromCreatedAt(createdAt2);

  return date1 === date2;
};
