// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState, useEffect, useRef } from 'react';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { AVAILABLE_COMMANDS, filterCommands, completeCommand } from '../utils/commandParser';

interface CommandAutocompleteProps {
  isVisible: boolean;
  inputValue: string;
  cursorPosition: number;
  onCommandSelect: (command: typeof AVAILABLE_COMMANDS[0], completedText: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

export default function CommandAutocomplete({
  isVisible,
  inputValue,
  cursorPosition,
  onCommandSelect,
  textareaRef,
}: CommandAutocompleteProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Extract command text after "/"
  const lastSlashIndex = inputValue.lastIndexOf('/');
  const commandInput = lastSlashIndex !== -1 ? inputValue.substring(lastSlashIndex + 1).toLowerCase() : '';
  const filteredCommands = filterCommands(commandInput);

  // Calculate tooltip position based on textarea cursor position
  useEffect(() => {
    if (!isVisible || !textareaRef.current) return;

    const textarea = textareaRef.current;
    const coords = getCaretCoordinates(textarea, cursorPosition);

    const rect = textarea.getBoundingClientRect();
    const scrollParent = textarea.closest('[style*="overflow"]') || document.documentElement;
    const scrollRect = scrollParent.getBoundingClientRect();

    // Position tooltip absolutely relative to viewport, accounting for scroll
    setPosition({
      top: rect.top + coords.top - 5, // Position above cursor
      left: rect.left + coords.left,
    });
  }, [isVisible, cursorPosition, textareaRef]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isVisible || !textareaRef.current) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredCommands.length - 1));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < filteredCommands.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selectedCommand = filteredCommands[selectedIndex];
        if (selectedCommand) {
          // Find the last slash in inputValue
          const lastSlashIndex = inputValue.lastIndexOf('/');
          if (lastSlashIndex !== -1) {
            // Replace the slash command part with the full command
            const textBeforeSlash = inputValue.substring(0, lastSlashIndex);
            const completedText = `${textBeforeSlash} ${selectedCommand.command}`.trim();
            onCommandSelect(selectedCommand, completedText);
          }
        }
      }
    };

    const textarea = textareaRef.current;
    textarea.addEventListener('keydown', handleKeyDown);
    return () => textarea.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, selectedIndex, filteredCommands, inputValue, cursorPosition, onCommandSelect, textareaRef]);

  if (!isVisible || filteredCommands.length === 0) {
    return null;
  }

  return (
    <div
      ref={tooltipRef}
      style={{
        position: 'fixed',
        top: `${position.top}px`,
        left: `${position.left}px`,
        backgroundColor: '#fff',
        border: '1px solid #d9d9d9',
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
        zIndex: 1000,
        minWidth: '200px',
        maxWidth: '250px',
      }}
    >
      <div style={{ padding: '8px 0', fontSize: '12px' }}>
        {filteredCommands.map((cmd, idx) => (
          <div
            key={cmd.command}
            style={{
              padding: '8px 12px',
              backgroundColor: idx === selectedIndex ? '#e6f7ff' : 'transparent',
              cursor: 'pointer',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
            onClick={() => {
              // Find the last slash in inputValue
              const lastSlashIndex = inputValue.lastIndexOf('/');
              if (lastSlashIndex !== -1) {
                // Replace the slash command part with the full command
                const textBeforeSlash = inputValue.substring(0, lastSlashIndex);
                const completedText = `${textBeforeSlash} ${cmd.command}`.trim();
                onCommandSelect(cmd, completedText);
              }
            }}
            onMouseEnter={() => setSelectedIndex(idx)}
          >
            <div>
              <div style={{ fontWeight: 500 }}>{cmd.command}</div>
              <div style={{ color: '#888', fontSize: '11px' }}>{cmd.description}</div>
            </div>
          </div>
        ))}
      </div>
      <div
        style={{
          padding: '4px 12px',
          borderTop: '1px solid #f0f0f0',
          fontSize: '11px',
          color: '#999',
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        <ArrowUpOutlined style={{ fontSize: '10px' }} />
        <ArrowDownOutlined style={{ fontSize: '10px' }} />
        <span>Navigate</span>
        <span style={{ marginLeft: '8px' }}>↵ Select</span>
      </div>
    </div>
  );
}

/**
 * Get caret coordinates relative to textarea
 * Adapted from: https://github.com/component/textarea-caret-position
 */
function getCaretCoordinates(
  textarea: HTMLTextAreaElement,
  position: number
): { top: number; left: number } {
  const div = document.createElement('div');
  const style = window.getComputedStyle(textarea);

  ['direction', 'boxSizing', 'width', 'height', 'overflowX', 'overflowY'].forEach((prop) => {
    div.style[prop as any] = style[prop as any];
  });

  ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'fontStyle', 'fontVariant', 'fontWeight', 'fontStretch', 'fontSize', 'fontSizeAdjust', 'lineHeight', 'fontFamily', 'textAlign', 'textTransform', 'textIndent', 'textDecoration', 'letterSpacing', 'wordSpacing'].forEach((prop) => {
    div.style[prop as any] = style[prop as any];
  });

  div.style.position = 'absolute';
  div.style.visibility = 'hidden';
  div.style.whiteSpace = 'pre-wrap';
  div.style.wordWrap = 'break-word';

  document.body.appendChild(div);

  const text = textarea.value.substring(0, position);
  div.textContent = text;

  const span = document.createElement('span');
  span.textContent = textarea.value.substring(position) || '.';
  div.appendChild(span);

  const coordinates = {
    top: span.offsetTop - textarea.scrollTop,
    left: span.offsetLeft - textarea.scrollLeft,
  };

  document.body.removeChild(div);

  return coordinates;
}
