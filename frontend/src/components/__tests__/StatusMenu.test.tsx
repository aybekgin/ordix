import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StatusMenu } from '../StatusMenu';

describe('StatusMenu', () => {
  const mockOnStatusChange = vi.fn();
  const mockOnClose = vi.fn();

  const renderStatusMenu = (isOpen: boolean = true, currentStatus: any = 'BACKLOG') => {
    return render(
      <StatusMenu
        currentStatus={currentStatus}
        isOpen={isOpen}
        onStatusChange={mockOnStatusChange}
        onClose={mockOnClose}
      />
    );
  };

  describe('Rendering', () => {
    it('should not render when isOpen is false', () => {
      const { container } = renderStatusMenu(false);
      expect(container.firstChild).toBeNull();
    });

    it('should render when isOpen is true', () => {
      const { container } = renderStatusMenu(true);
      expect(container.querySelector('[data-status-menu="true"]')).toBeInTheDocument();
    });

    it('should render all status options', () => {
      renderStatusMenu(true);

      const statuses = ['BACKLOG', 'IMPROVEMENT', 'DECLINE', 'CLOSED', 'FROZEN', 'DONE', 'REVIEW', 'TEST', 'PROGRESS', 'BACKLOG'];
      statuses.forEach(status => {
        // Check that status label exists
        expect(screen.getByText(status)).toBeInTheDocument();
      });
    });

    it('should highlight current status', () => {
      renderStatusMenu(true, 'IMPROVEMENT');

      const items = screen.getAllByText('IMPROVEMENT')[0];
      // Parent div should have the highlight color
      expect(items.closest('div')?.parentElement?.style.backgroundColor).toBe('#e6f7ff');
    });
  });

  describe('User Interactions', () => {
    it('should call onStatusChange when status is clicked', () => {
      renderStatusMenu(true);

      const doneButton = screen.getByText('DONE');
      fireEvent.click(doneButton);

      expect(mockOnStatusChange).toHaveBeenCalledWith('DONE');
    });

    it('should call onClose after status change', () => {
      renderStatusMenu(true);

      const testButton = screen.getByText('TEST');
      fireEvent.click(testButton);

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should not propagate click events outside the menu', () => {
      const { container } = renderStatusMenu(true);
      const menu = container.querySelector('[data-status-menu="true"]');

      const clickEvent = new MouseEvent('click', { bubbles: true });
      const stopPropagation = vi.spyOn(clickEvent, 'stopPropagation');

      menu?.dispatchEvent(clickEvent);

      expect(stopPropagation).toHaveBeenCalled();
    });

    it('should handle multiple status changes', () => {
      renderStatusMenu(true);

      fireEvent.click(screen.getByText('BACKLOG'));
      expect(mockOnStatusChange).toHaveBeenCalledWith('BACKLOG');

      fireEvent.click(screen.getByText('PROGRESS'));
      expect(mockOnStatusChange).toHaveBeenCalledWith('PROGRESS');

      expect(mockOnStatusChange).toHaveBeenCalledTimes(2);
    });
  });

  describe('Styling', () => {
    it('should have proper menu structure', () => {
      const { container } = renderStatusMenu(true);
      const menu = container.querySelector('[data-status-menu="true"]');

      expect(menu).toHaveStyle({
        position: 'absolute',
        top: '25px',
        left: '0',
        backgroundColor: '#fff',
        border: '1px solid #d9d9d9',
        borderRadius: '4px',
        zIndex: '1000',
      });
    });

    it('should have hover effects on status items', () => {
      renderStatusMenu(true);

      const items = screen.getAllByText(/^(NORMAL|IMPROVEMENT|DECLINE|CLOSED|FROZEN|DONE|REVIEW|TEST|PROGRESS|BACKLOG)$/);

      items.forEach(item => {
        const parent = item.closest('div')?.parentElement;

        // Initial state
        expect(parent?.style.backgroundColor).toBe('#fff');

        // Hover state
        fireEvent.mouseEnter(parent!);
        expect(parent?.style.backgroundColor).toBe('#f5f5f5');

        // Leave hover
        fireEvent.mouseLeave(parent!);
        expect(parent?.style.backgroundColor).toBe('#fff');
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle null currentStatus', () => {
      renderStatusMenu(true, null);

      // Should not throw and should render all options
      const items = screen.getAllByText(/^(NORMAL|IMPROVEMENT|DECLINE|CLOSED|FROZEN|DONE|REVIEW|TEST|PROGRESS|BACKLOG)$/);
      expect(items.length).toBeGreaterThan(0);
    });

    it('should handle invalid status gracefully', () => {
      renderStatusMenu(true, 'INVALID_STATUS');

      // Should render all options and not highlight anything
      expect(screen.getByText('BACKLOG')).toBeInTheDocument();
      expect(screen.getByText('DONE')).toBeInTheDocument();
    });

    it('should handle rapid clicks', () => {
      renderStatusMenu(true);

      const button = screen.getByText('BACKLOG');

      fireEvent.click(button);
      fireEvent.click(button);
      fireEvent.click(button);

      expect(mockOnStatusChange).toHaveBeenCalledTimes(3);
    });
  });
});
