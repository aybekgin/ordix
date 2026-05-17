// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Custom hook for handling focus on newly created issue
 * Sets focus and cursor position to the new issue's question field
 */

import { useEffect, useRef } from 'react';

/**
 * Hook to focus on new issue question field and move cursor to end
 */
export const useFocusOnNewIssue = (
  focusIssueId: string | null,
  clearFocusIssueId: () => void,
  textareaRefs: React.MutableRefObject<Record<string, HTMLTextAreaElement | null>>
): void => {
  useEffect(() => {
    if (focusIssueId) {
      const cellKey = `${focusIssueId}-null`;
      const textarea = textareaRefs.current[cellKey];
      if (textarea) {
        textarea.focus();
        // Move cursor to end of text using requestAnimationFrame for better timing
        requestAnimationFrame(() => {
          textarea.selectionStart = textarea.value.length;
          textarea.selectionEnd = textarea.value.length;
        });
      }
      clearFocusIssueId();
    }
  }, [focusIssueId, clearFocusIssueId, textareaRefs]);
};
