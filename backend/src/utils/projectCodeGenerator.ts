// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Transliteration map from Cyrillic to Latin
 */
const cyrillicToLatinMap: { [key: string]: string } = {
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
function transliterate(text: string): string {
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
export function generateProjectCode(projectName: string): string {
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
 *
 * Strategy:
 * 1. Try base code (first letters of words)
 * 2. Add letters from words sequentially (maintains readability)
 * 3. Try all possible substrings from all letters
 * 4. Generate random code with uniqueness check
 *
 * Examples:
 * "Дневной Стендап" -> "DS"
 * If "DS" exists -> "DST" (second letter of "Стендап")
 * If "DST" exists -> "DSTE" (third letter of "Стендап")
 */
export async function generateUniqueProjectCode(
  projectName: string,
  existingCodes: Set<string>
): Promise<string> {
  // 1. Try base code (first letters of words)
  const code = generateProjectCode(projectName);
  if (!existingCodes.has(code)) {
    return code;
  }

  // 2. Get all letters and word structure for readability
  const transliteratedName = transliterate(projectName);
  const words = transliteratedName.trim().split(/\s+/);

  const allLetters = transliteratedName
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase();

  // 3. Build letter pool from words (maintains readability)
  // Priority: second letters of each word, then third, etc.
  const letterPool: string[] = [];

  // Extract letters from words, prioritizing early positions
  const maxWordLength = Math.max(...words.map(w => w.length));
  for (let position = 1; position < maxWordLength; position++) {
    words.forEach(word => {
      if (position < word.length) {
        const letter = word.charAt(position).toUpperCase();
        if (/[A-Z]/.test(letter)) {
          letterPool.push(letter);
        }
      }
    });
  }

  // 4. Try adding letters from pool to base code
  let candidate = code;
  for (const letter of letterPool) {
    if (candidate.length >= 5) break;
    candidate += letter;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }

  // 5. Try all possible substrings of allLetters (exhaustive search)
  for (let len = code.length + 1; len <= 5 && len <= allLetters.length; len++) {
    for (let start = 0; start <= allLetters.length - len; start++) {
      const substring = allLetters.substring(start, start + len);
      if (!existingCodes.has(substring)) {
        return substring;
      }
    }
  }

  // 6. Last resort: random code with uniqueness check
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let attempts = 0;
  while (attempts < 1000) {
    let randomCode = '';
    for (let i = 0; i < 5; i++) {
      randomCode += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!existingCodes.has(randomCode)) {
      return randomCode;
    }
    attempts++;
  }

  // If we couldn't generate unique code after 1000 attempts, throw error
  throw new Error(`Unable to generate unique project code for "${projectName}" after 1000 attempts`);
}
