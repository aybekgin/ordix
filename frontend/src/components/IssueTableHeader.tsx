// SPDX-License-Identifier: AGPL-3.0-only

/**
 * IssueTableHeader Component
 * Renders the header row of the issues table with column titles
 * Includes the add-new-issue button and column visibility controls
 */

import { Button } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import ColumnVisibilityMenu from './ColumnVisibilityMenu';
import type { ProjectColumn, Issue } from '../types';

interface ColumnHeader {
  date: string | null;
  label: string;
}

interface IssueTableHeaderProps {
  projectId: string | undefined;
  projectName: string;
  projectCode: string;
  projectColumns: ProjectColumn[];
  hiddenColumns: Set<string>;
  columnHeaders: ColumnHeader[];
  showAddIssueRow: boolean;
  hoverTableHeader: boolean;
  hoverButton: boolean;
  codeColumnWidth: number;
  questionColumnWidth: number;

  // Event handlers
  onToggleColumnVisibility: (columnId: string, isVisible: boolean) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onButtonMouseEnter: () => void;
  onButtonMouseLeave: () => void;
  onAddIssueClick: () => void;
  onRemoveAddRowClick: () => void;

  // Utilities
  getColumnWidth: (date: string | null) => number | undefined;
}

export const IssueTableHeader: React.FC<IssueTableHeaderProps> = ({
  projectId,
  projectName,
  projectColumns,
  hiddenColumns,
  columnHeaders,
  showAddIssueRow,
  hoverTableHeader,
  hoverButton,
  codeColumnWidth,
  questionColumnWidth,
  onToggleColumnVisibility,
  onMouseEnter,
  onMouseLeave,
  onButtonMouseEnter,
  onButtonMouseLeave,
  onAddIssueClick,
  onRemoveAddRowClick,
  getColumnWidth,
}) => {
  const { t } = useTranslation();
  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#fff' }}>
      <div
        style={{ display: 'flex', marginBottom: '0', position: 'relative' }}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {/* Код задачи колонка */}
        {!hiddenColumns.has('code') && (
          <div
            style={{
              width: `${codeColumnWidth}px`,
              height: '70px',
              borderRight: '1px solid #d9d9d9',
              borderBottom: '1px solid #d9d9d9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              backgroundColor: '#f0f2f5',
              flexShrink: 0,
              padding: '8px',
              position: 'sticky',
              left: 0,
              zIndex: 11,
              fontSize: '12px',
              borderTopLeftRadius: '8px',
            }}
          >
            <span>№</span>
          </div>
        )}

        {/* Вопрос колонка */}
        <div
          style={{
            ...(hiddenColumns.has('last') && hiddenColumns.has('today')
              ? { flex: 1, minWidth: 0 }
              : { width: `${questionColumnWidth}px`, flexShrink: 0 }
            ),
            height: '70px',
            borderRight: '1px solid #d9d9d9',
            borderBottom: '1px solid #d9d9d9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontWeight: 'bold',
            backgroundColor: '#f0f2f5',
            padding: '8px',
            position: 'sticky',
            left: hiddenColumns.has('code') ? 0 : `${codeColumnWidth}px`,
            zIndex: 11,
            borderTopLeftRadius: hiddenColumns.has('code') ? '8px' : '0px',
          }}
        >
          <span>{t('issueTable.question')} {projectName && `${projectName}`}</span>
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            {projectId && (
              <ColumnVisibilityMenu
                projectId={projectId}
                columns={projectColumns}
                hiddenColumns={hiddenColumns}
                onToggleVisibility={onToggleColumnVisibility}
              />
            )}
          </div>
        </div>

        {/* Дата колонки */}
        {columnHeaders.slice(1).map((header, index, visibleHeaders) => {
          // Скрыть колонку если она отмечена как скрытая
          if (header.date === 'last' && hiddenColumns.has('last')) {
            return null;
          }
          if (header.date === 'today' && hiddenColumns.has('today')) {
            return null;
          }

          const isLastColumn = index === visibleHeaders.length - 1;

          return (
            <div
              key={header.label}
              style={{
                ...(getColumnWidth(header.date) !== undefined
                  ? { width: `${getColumnWidth(header.date)}px`, flexShrink: 0 }
                  : { flex: 1, minWidth: 0 }
                ),
                height: '70px',
                borderRight: isLastColumn ? 'none' : '1px solid #d9d9d9',
                borderBottom: '1px solid #d9d9d9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                backgroundColor: '#f0f2f5',
                fontSize: '16px',
                padding: '8px',
                textAlign: 'center',
                position: 'relative',
                borderTopRightRadius: isLastColumn ? '8px' : '0px',
              }}
            >
              {header.label}
            </div>
          );
        })}
      </div>

      {/* Add new issue button */}
      <div
        style={{
          position: 'absolute',
          top: '70px',
          left: hiddenColumns.has('code') ? '0px' : `${codeColumnWidth / 2 + 50}px`,
          transform: 'translate(-50%, -50%)',
          zIndex: 100,
          pointerEvents: 'auto',
          transition: 'opacity 0.2s ease',
          opacity: hoverTableHeader || hoverButton ? 1 : 0.45,
        }}
        onMouseEnter={onButtonMouseEnter}
        onMouseLeave={onButtonMouseLeave}
      >
        <Button
          type="text"
          shape="circle"
          size="large"
          icon={showAddIssueRow ? <DeleteOutlined /> : <PlusOutlined />}
          onClick={() => {
            if (!showAddIssueRow) {
              onAddIssueClick();
            } else {
              onRemoveAddRowClick();
            }
          }}
          title={showAddIssueRow ? t('issueTable.hideAddRow') : t('issueTable.addIssue')}
          style={{
            backgroundColor: 'rgb(38 151 255 / 77%)',
            color: 'rgb(255 255 255)',
            fontSize: '18px',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            transition: 'all 0.3s ease',
            transform: 'scale(0.85)',
          }}
        />
      </div>
    </div>
  );
};
