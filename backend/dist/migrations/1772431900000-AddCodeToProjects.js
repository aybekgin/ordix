"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddCodeToProjects1772431900000 = void 0;
const typeorm_1 = require("typeorm");
class AddCodeToProjects1772431900000 {
    constructor() {
        this.cyrillicToLatinMap = {
            А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Е: 'E', Ё: 'E', Ж: 'ZH', З: 'Z', И: 'I',
            Й: 'Y', К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T',
            У: 'U', Ф: 'F', Х: 'H', Ц: 'TS', Ч: 'CH', Ш: 'SH', Щ: 'SH', Ъ: '', Ы: 'Y', Ь: '',
            Э: 'E', Ю: 'YU', Я: 'YA',
            а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
            й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
            у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', ь: '',
            э: 'e', ю: 'yu', я: 'ya',
        };
    }
    async up(queryRunner) {
        // Add code column as nullable first
        await queryRunner.addColumn('projects', new typeorm_1.TableColumn({
            name: 'code',
            type: 'varchar',
            length: '50',
            isNullable: true,
            default: null,
        }));
        // Generate codes for existing projects based on their names
        const projects = await queryRunner.query('SELECT id, name FROM projects ORDER BY created_at');
        const usedCodes = new Set();
        for (const project of projects) {
            const code = this.generateUniqueProjectCode(project.name, usedCodes);
            usedCodes.add(code);
            await queryRunner.query('UPDATE projects SET code = $1 WHERE id = $2', [code, project.id]);
        }
        // Make code column not nullable and add unique constraint
        await queryRunner.query('ALTER TABLE projects ALTER COLUMN code SET NOT NULL');
        await queryRunner.query('ALTER TABLE projects ADD CONSTRAINT UQ_projects_code UNIQUE(code)');
    }
    async down(queryRunner) {
        await queryRunner.query('ALTER TABLE projects DROP CONSTRAINT UQ_projects_code');
        await queryRunner.dropColumn('projects', 'code');
    }
    transliterate(text) {
        return text
            .split('')
            .map((char) => this.cyrillicToLatinMap[char] || char)
            .join('');
    }
    generateProjectCode(projectName) {
        // First, check if there are any uppercase letters to extract
        const uppercaseLetters = projectName.match(/[A-ZА-ЯЁ]/g) || [];
        if (uppercaseLetters.length > 0) {
            // Use uppercase letters from the original text
            const code = this.transliterate(uppercaseLetters.join(''))
                .replace(/[^A-Z]/g, '')
                .substring(0, 5); // Max 5 chars
            if (code.length > 0) {
                return code;
            }
        }
        // Otherwise, transliterate and get first letters of words
        const transliteratedName = this.transliterate(projectName);
        const words = transliteratedName.trim().split(/\s+/);
        const code = words
            .map((word) => word.charAt(0).toUpperCase())
            .join('')
            .replace(/[^A-Z]/g, '');
        if (code.length === 0) {
            return 'PRJ' + Math.random().toString(36).substring(2, 5).toUpperCase();
        }
        return code.substring(0, 5); // Max 5 chars
    }
    generateUniqueProjectCode(projectName, usedCodes) {
        let code = this.generateProjectCode(projectName);
        // If code doesn't exist, return it as is
        if (!usedCodes.has(code)) {
            return code;
        }
        // If code already exists, try extending it with more letters from the project name
        const transliteratedName = this.transliterate(projectName);
        const allLetters = transliteratedName
            .replace(/[^A-Za-z]/g, '')
            .toUpperCase();
        // Try progressively longer substrings of all letters (up to 5 chars)
        for (let length = code.length + 1; length <= 5; length++) {
            const extendedCode = allLetters.substring(0, length);
            if (extendedCode.length === length && !usedCodes.has(extendedCode)) {
                return extendedCode;
            }
        }
        // If all letter combinations are exhausted, try adding letters at different positions
        for (let i = 0; i < allLetters.length && code.length < 5; i++) {
            const suffixCode = code + allLetters[i];
            if (suffixCode.length <= 5 && !usedCodes.has(suffixCode)) {
                return suffixCode;
            }
        }
        // Fallback: use full transliterated name (up to 5 letters)
        const fallback = transliteratedName
            .replace(/[^A-Za-z]/g, '')
            .toUpperCase()
            .substring(0, 5);
        if (fallback.length > 0 && !usedCodes.has(fallback)) {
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
}
exports.AddCodeToProjects1772431900000 = AddCodeToProjects1772431900000;
//# sourceMappingURL=1772431900000-AddCodeToProjects.js.map