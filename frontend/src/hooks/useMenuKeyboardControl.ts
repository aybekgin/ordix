// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Custom hook for managing menu keyboard and click-outside behavior
 * Closes menu on Escape key or click outside
 */

import { useEffect } from 'react';

/**
 * Hook to handle Escape key and click-outside for menu closing
 */
export const useMenuKeyboardControl = (
  statusMenuCellKey: string | null,
  hideStatusMenu: () => void
): void => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && statusMenuCellKey) {
        hideStatusMenu();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (statusMenuCellKey) {
        const target = e.target as HTMLElement;
        // Check if click was on menu element or its content
        if (!target.closest('[data-status-menu]')) {
          hideStatusMenu();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [statusMenuCellKey, hideStatusMenu]);
};
