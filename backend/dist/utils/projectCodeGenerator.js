"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateProjectCode = generateProjectCode;
exports.generateUniqueProjectCode = generateUniqueProjectCode;
/**
 * Transliteration map from Cyrillic to Latin
 */
const cyrillicToLatinMap = {
    А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Е: 'E', Ё: 'E', Ж: 'ZH', З: 'Z', И: 'I',
    Й: 'Y', К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T',
    У: 'U', Ф: 'F', Х: 'H', Ц: 'TS', Ч: 'CH', Ш: 'SH', Щ: 'SH', Ъ: '', Ы: 'Y', Ь: '',
    Э: 'E', Ю: 'YU', Я: 'YA',
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
    й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
    у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', ь: '',
    э: 'e', ю: 'yu', я: 'ya',
};
/**
 * Transliterate Cyrillic text to Latin
 */
function transliterate(text) {
    return text
        .split('')
        .map((char) => cyrillicToLatinMap[char] || char)
        .join('');
}
/**
 * Generate a project code like JIRA does
 * Takes first letters of each word and converts to uppercase
 * Maximum 5 characters, letters only (no digits)
 * Examples:
 * "Daily Standup Board" -> "DSB"
 * "Project Management" -> "PM"
 * "Infrastructure Team" -> "IT"
 * "Дневной Стендап" -> "DS"
 * "ДЦСАИРИИ" -> "DTSA" (max 5, letters only)
 */
function generateProjectCode(projectName) {
    // First, check if there are any uppercase letters to extract
    const uppercaseLetters = projectName.match(/[A-ZА-ЯЁ]/g) || [];
    if (uppercaseLetters.length > 0) {
        // Use uppercase letters from the original text
        const code = transliterate(uppercaseLetters.join(''))
            .replace(/[^A-Z]/g, '')
            .substring(0, 5); // Max 5 chars
        if (code.length > 0) {
            return code;
        }
    }
    // Otherwise, transliterate and get first letters of words
    const transliteratedName = transliterate(projectName);
    // Split by spaces and get first letter of each word
    const words = transliteratedName.trim().split(/\s+/);
    const code = words
        .map((word) => word.charAt(0).toUpperCase())
        .join('')
        .replace(/[^A-Z]/g, ''); // Remove any non-letter characters
    // If no letters found, generate random code
    if (code.length === 0) {
        return 'PRJ' + Math.random().toString(36).substring(2, 5).toUpperCase();
    }
    return code.substring(0, 5); // Max 5 chars
}
/**
 * Generate unique code by extending with more letters if code already exists
 * Max length is 5 characters, letters only (no digits)
 */
async function generateUniqueProjectCode(projectName, existingCodes) {
    let code = generateProjectCode(projectName);
    // If code doesn't exist, return it as is
    if (!existingCodes.has(code)) {
        return code;
    }
    // If code already exists, try extending it with more letters from the project name
    const transliteratedName = transliterate(projectName);
    const allLetters = transliteratedName
        .replace(/[^A-Za-z]/g, '')
        .toUpperCase();
    // Try progressively longer substrings of all letters (up to 5 chars)
    for (let length = code.length + 1; length <= 5; length++) {
        const extendedCode = allLetters.substring(0, length);
        if (extendedCode.length === length && !existingCodes.has(extendedCode)) {
            return extendedCode;
        }
    }
    // If all letter combinations are exhausted, try adding letters at different positions
    for (let i = 0; i < allLetters.length && code.length < 5; i++) {
        const suffixCode = code + allLetters[i];
        if (suffixCode.length <= 5 && !existingCodes.has(suffixCode)) {
            return suffixCode;
        }
    }
    // Fallback: use full transliterated name (up to 5 letters)
    const fallback = transliteratedName
        .replace(/[^A-Za-z]/g, '')
        .toUpperCase()
        .substring(0, 5);
    if (fallback.length > 0 && !existingCodes.has(fallback)) {
        return fallback;
    }
    // Last resort: random code with letters only
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let randomCode = '';
    for (let i = 0; i < 5; i++) {
        randomCode += chars[Math.floor(Math.random() * chars.length)];
    }
    return randomCode;
}
//# sourceMappingURL=projectCodeGenerator.js.map