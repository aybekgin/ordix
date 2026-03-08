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
export declare function generateProjectCode(projectName: string): string;
/**
 * Generate unique code by extending with more letters if code already exists
 * Max length is 5 characters, letters only (no digits)
 */
export declare function generateUniqueProjectCode(projectName: string, existingCodes: Set<string>): Promise<string>;
//# sourceMappingURL=projectCodeGenerator.d.ts.map