import { StatusType } from '../types';

export interface ParsedCommand {
  text: string;
  status: StatusType;
  hasCommand: boolean;
}

export const AVAILABLE_COMMANDS = [
  {
    command: '/normal',
    status: StatusType.NORMAL,
    description: 'Обычный',
    shortcut: 'normal',
    cyrillic: 'обычный',
  },
  {
    command: '/improve',
    status: StatusType.IMPROVEMENT,
    description: 'Улучшение',
    shortcut: 'improve',
    cyrillic: 'улучшение',
  },
  {
    command: '/decline',
    status: StatusType.DECLINE,
    description: 'Снижение',
    shortcut: 'decline',
    cyrillic: 'снижение',
  },
  {
    command: '/done',
    status: StatusType.DONE,
    description: 'Исполнено',
    shortcut: 'done',
    cyrillic: 'исполнено',
  },
  {
    command: '/review',
    status: StatusType.REVIEW,
    description: 'На рассмотрение',
    shortcut: 'review',
    cyrillic: 'рассмотрение',
  },
  {
    command: '/test',
    status: StatusType.TEST,
    description: 'На тестировании',
    shortcut: 'test',
    cyrillic: 'тестировании',
  },
  {
    command: '/progress',
    status: StatusType.PROGRESS,
    description: 'В работе',
    shortcut: 'progress',
    cyrillic: 'работе',
  },
  {
    command: '/backlog',
    status: StatusType.BACKLOG,
    description: 'Бэклог',
    shortcut: 'backlog',
    cyrillic: 'бэклог',
  },
  {
    command: '/closed',
    status: StatusType.CLOSED,
    description: 'Закрыто',
    shortcut: 'closed',
    cyrillic: 'закрыто',
  },
  {
    command: '/frozen',
    status: StatusType.FROZEN,
    description: 'Заморожено',
    shortcut: 'frozen',
    cyrillic: 'заморожено',
  },
];

/**
 * Parses comment text to extract slash commands
 * Supports: /normal, /improve, /decline, /done, /review, /test, /progress, /backlog, /closed, /frozen
 * Default status is NORMAL if no command found
 */
export function parseCommand(text: string): ParsedCommand {
  const trimmedText = text.trim();

  // Check if text ends with a slash command
  for (const cmd of AVAILABLE_COMMANDS) {
    const regex = new RegExp(`\\s*${cmd.command}\\s*$`, 'i');
    if (regex.test(trimmedText)) {
      const cleanedText = trimmedText.replace(regex, '').trim();
      return {
        text: cleanedText,
        status: cmd.status,
        hasCommand: true,
      };
    }
  }

  // Default: NORMAL status, no command
  return {
    text: trimmedText,
    status: StatusType.NORMAL,
    hasCommand: false,
  };
}

/**
 * Extracts the current slash command being typed
 * Returns the command text after "/" if cursor is in command mode
 * Supports both Latin and Cyrillic characters
 */
export function getCommandSuggestions(text: string, cursorPos: number): string | null {
  // Find the last "/" before cursor position
  const textBeforeCursor = text.substring(0, cursorPos);
  const lastSlashIndex = textBeforeCursor.lastIndexOf('/');

  if (lastSlashIndex === -1) {
    return null; // No slash found
  }

  // Check if there's only whitespace or nothing after the last slash
  // Supports Latin characters (\w) and Cyrillic characters (Cyrillic Unicode range)
  const afterSlash = textBeforeCursor.substring(lastSlashIndex + 1);
  if (!/^[\w\u0400-\u04FF]*$/.test(afterSlash)) {
    return null; // Invalid command format
  }

  // Check if slash is at word boundary (start or after space)
  if (lastSlashIndex > 0 && text[lastSlashIndex - 1] !== ' ' && text[lastSlashIndex - 1] !== '\n') {
    return null; // Slash is in the middle of a word
  }

  return afterSlash.toLowerCase();
}

/**
 * Filters available commands based on input
 * Supports both English and Cyrillic input
 */
export function filterCommands(input: string): typeof AVAILABLE_COMMANDS {
  if (!input) {
    return AVAILABLE_COMMANDS;
  }

  const lowerInput = input.toLowerCase();
  return AVAILABLE_COMMANDS.filter((cmd) =>
    cmd.shortcut.startsWith(lowerInput) ||
    cmd.command.substring(1).startsWith(lowerInput) ||
    (cmd as any).cyrillic?.startsWith(lowerInput)
  );
}

/**
 * Completes the command at cursor position
 * Supports both Latin and Cyrillic characters
 */
export function completeCommand(text: string, cursorPos: number, selectedCommand: typeof AVAILABLE_COMMANDS[0]): { text: string; newCursorPos: number } {
  const textBeforeCursor = text.substring(0, cursorPos);
  const lastSlashIndex = textBeforeCursor.lastIndexOf('/');

  if (lastSlashIndex === -1) {
    return { text, newCursorPos: cursorPos };
  }

  // Check if there's only whitespace between last slash and cursor
  // Supports Latin characters (\w) and Cyrillic characters (Cyrillic Unicode range)
  const afterSlash = textBeforeCursor.substring(lastSlashIndex + 1);
  if (!/^[\w\u0400-\u04FF]*$/.test(afterSlash)) {
    return { text, newCursorPos: cursorPos };
  }

  // Replace the slash command with the full command
  const textBeforeSlash = text.substring(0, lastSlashIndex);
  const textAfterCursor = text.substring(cursorPos);

  // Build new text with command at the end
  const newText = `${textBeforeSlash} ${selectedCommand.command} ${textAfterCursor}`.trim();
  const newCursorPos = (textBeforeSlash + ' ' + selectedCommand.command).length;

  return { text: newText, newCursorPos };
}
