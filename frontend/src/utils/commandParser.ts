import { StatusType } from '../types';

export interface ParsedCommand {
  text: string;
  status: StatusType;
  hasCommand: boolean;
}

export const AVAILABLE_COMMANDS = [
  {
    command: '/done',
    status: StatusType.CLOSED,
    description: 'Close the task',
    shortcut: 'done',
  },
  {
    command: '/up',
    status: StatusType.IMPROVEMENT,
    description: 'Mark as improvement',
    shortcut: 'up',
  },
  {
    command: '/down',
    status: StatusType.DECLINE,
    description: 'Mark as decline',
    shortcut: 'down',
  },
  {
    command: '/hold',
    status: StatusType.FROZEN,
    description: 'Freeze/pause the task',
    shortcut: 'hold',
  },
];

/**
 * Parses comment text to extract slash commands
 * Supports: /done, /up, /down, /hold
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
 */
export function getCommandSuggestions(text: string, cursorPos: number): string | null {
  // Find the last "/" before cursor position
  const textBeforeCursor = text.substring(0, cursorPos);
  const lastSlashIndex = textBeforeCursor.lastIndexOf('/');

  if (lastSlashIndex === -1) {
    return null; // No slash found
  }

  // Check if there's only whitespace or nothing after the last slash
  const afterSlash = textBeforeCursor.substring(lastSlashIndex + 1);
  if (!/^\w*$/.test(afterSlash)) {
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
 */
export function filterCommands(input: string): typeof AVAILABLE_COMMANDS {
  if (!input) {
    return AVAILABLE_COMMANDS;
  }

  return AVAILABLE_COMMANDS.filter((cmd) =>
    cmd.shortcut.startsWith(input.toLowerCase()) ||
    cmd.command.substring(1).startsWith(input.toLowerCase())
  );
}

/**
 * Completes the command at cursor position
 */
export function completeCommand(text: string, cursorPos: number, selectedCommand: typeof AVAILABLE_COMMANDS[0]): { text: string; newCursorPos: number } {
  const textBeforeCursor = text.substring(0, cursorPos);
  const lastSlashIndex = textBeforeCursor.lastIndexOf('/');

  if (lastSlashIndex === -1) {
    return { text, newCursorPos: cursorPos };
  }

  // Check if there's only whitespace between last slash and cursor
  const afterSlash = textBeforeCursor.substring(lastSlashIndex + 1);
  if (!/^\w*$/.test(afterSlash)) {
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
