// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Custom hook for managing table UI state
 * Uses useReducer to consolidate 24+ useState calls into a single, optimized state object
 * This reduces re-renders and improves performance significantly
 */

import { useReducer, useCallback } from 'react';

/**
 * Complete UI state structure for the table
 */
interface TableUIState {
  // Autocomplete
  autocomplete: {
    show: boolean;
    activeCellKey: string | null;
    cursorPos: number;
  };

  // Cell editing
  editing: {
    cellKey: string | null;
    deadlineId: string | null;
    responsibleCellKey: string | null;
  };

  // Responsible search/selection
  responsibleSearch: {
    input: string;
    results: any[];
    selectedIndex: number;
  };

  // Hover states
  hover: {
    cellKey: string | null;
    tableHeader: boolean;
    button: boolean;
  };

  // Menus and panels
  statusMenuCellKey: string | null;
  questionActionsMenuIssueId: string | null;
  selectedIssue: any | null;
  showAddIssueRow: boolean;
  focusIssueId: string | null;

  // Drag listeners
  dragListeners: Record<string, { listeners: any; attributes: any }>;
}

/**
 * Union type for all possible actions
 */
type TableUIAction =
  // Autocomplete actions
  | {
      type: 'SHOW_AUTOCOMPLETE';
      payload: { cellKey: string; cursorPos: number };
    }
  | { type: 'HIDE_AUTOCOMPLETE' }
  | { type: 'SET_ACTIVE_CELL'; payload: string | null }
  | { type: 'SET_CURSOR_POS'; payload: number }
  // Edit actions
  | { type: 'START_EDIT_CELL'; payload: string | null }
  | { type: 'START_EDIT_DEADLINE'; payload: string | null }
  | { type: 'START_EDIT_RESPONSIBLE'; payload: string | null }
  | { type: 'STOP_EDITING' }
  // Responsible search actions
  | { type: 'SET_RESPONSIBLE_SEARCH_INPUT'; payload: string }
  | {
      type: 'SET_RESPONSIBLE_SEARCH_RESULTS';
      payload: any[];
    }
  | { type: 'SET_SELECTED_RESPONSIBLE_INDEX'; payload: number }
  // Hover actions
  | { type: 'SET_HOVERED_CELL'; payload: string | null }
  | { type: 'SET_TABLE_HEADER_HOVER'; payload: boolean }
  | { type: 'SET_BUTTON_HOVER'; payload: boolean }
  // Menu/panel actions
  | { type: 'SHOW_STATUS_MENU'; payload: string }
  | { type: 'HIDE_STATUS_MENU' }
  | { type: 'SHOW_QUESTION_ACTIONS_MENU'; payload: string }
  | { type: 'HIDE_QUESTION_ACTIONS_MENU' }
  | { type: 'SELECT_ISSUE'; payload: any | null }
  | { type: 'SHOW_ADD_ISSUE_ROW' }
  | { type: 'HIDE_ADD_ISSUE_ROW' }
  | { type: 'SET_FOCUS_ISSUE'; payload: string | null }
  // Drag listeners
  | {
      type: 'SET_DRAG_LISTENER';
      payload: { id: string; listeners: any; attributes: any };
    }
  | { type: 'REMOVE_DRAG_LISTENER'; payload: string }
  // Reset
  | { type: 'RESET' };

/**
 * Initial state
 */
const initialState: TableUIState = {
  autocomplete: {
    show: false,
    activeCellKey: null,
    cursorPos: 0,
  },
  editing: {
    cellKey: null,
    deadlineId: null,
    responsibleCellKey: null,
  },
  responsibleSearch: {
    input: '',
    results: [],
    selectedIndex: 0,
  },
  hover: {
    cellKey: null,
    tableHeader: false,
    button: false,
  },
  statusMenuCellKey: null,
  questionActionsMenuIssueId: null,
  selectedIssue: null,
  showAddIssueRow: false,
  focusIssueId: null,
  dragListeners: {},
};

/**
 * Reducer function
 */
function tableUIReducer(
  state: TableUIState,
  action: TableUIAction
): TableUIState {
  switch (action.type) {
    // Autocomplete
    case 'SHOW_AUTOCOMPLETE':
      return {
        ...state,
        autocomplete: {
          show: true,
          activeCellKey: action.payload.cellKey,
          cursorPos: action.payload.cursorPos,
        },
      };
    case 'HIDE_AUTOCOMPLETE':
      return {
        ...state,
        autocomplete: { show: false, activeCellKey: null, cursorPos: 0 },
      };
    case 'SET_ACTIVE_CELL':
      return {
        ...state,
        autocomplete: { ...state.autocomplete, activeCellKey: action.payload },
      };
    case 'SET_CURSOR_POS':
      return {
        ...state,
        autocomplete: { ...state.autocomplete, cursorPos: action.payload },
      };

    // Editing
    case 'START_EDIT_CELL':
      return {
        ...state,
        editing: { ...state.editing, cellKey: action.payload },
      };
    case 'START_EDIT_DEADLINE':
      return {
        ...state,
        editing: { ...state.editing, deadlineId: action.payload },
      };
    case 'START_EDIT_RESPONSIBLE':
      return {
        ...state,
        editing: { ...state.editing, responsibleCellKey: action.payload },
      };
    case 'STOP_EDITING':
      return {
        ...state,
        editing: {
          cellKey: null,
          deadlineId: null,
          responsibleCellKey: null,
        },
      };

    // Responsible search
    case 'SET_RESPONSIBLE_SEARCH_INPUT':
      return {
        ...state,
        responsibleSearch: { ...state.responsibleSearch, input: action.payload },
      };
    case 'SET_RESPONSIBLE_SEARCH_RESULTS':
      return {
        ...state,
        responsibleSearch: {
          ...state.responsibleSearch,
          results: action.payload,
          selectedIndex: 0,
        },
      };
    case 'SET_SELECTED_RESPONSIBLE_INDEX':
      return {
        ...state,
        responsibleSearch: {
          ...state.responsibleSearch,
          selectedIndex: action.payload,
        },
      };

    // Hover
    case 'SET_HOVERED_CELL':
      return {
        ...state,
        hover: { ...state.hover, cellKey: action.payload },
      };
    case 'SET_TABLE_HEADER_HOVER':
      return {
        ...state,
        hover: { ...state.hover, tableHeader: action.payload },
      };
    case 'SET_BUTTON_HOVER':
      return {
        ...state,
        hover: { ...state.hover, button: action.payload },
      };

    // Menus/panels
    case 'SHOW_STATUS_MENU':
      return { ...state, statusMenuCellKey: action.payload };
    case 'HIDE_STATUS_MENU':
      return { ...state, statusMenuCellKey: null };
    case 'SHOW_QUESTION_ACTIONS_MENU':
      return { ...state, questionActionsMenuIssueId: action.payload };
    case 'HIDE_QUESTION_ACTIONS_MENU':
      return { ...state, questionActionsMenuIssueId: null };
    case 'SELECT_ISSUE':
      return { ...state, selectedIssue: action.payload };
    case 'SHOW_ADD_ISSUE_ROW':
      return { ...state, showAddIssueRow: true };
    case 'HIDE_ADD_ISSUE_ROW':
      return { ...state, showAddIssueRow: false };
    case 'SET_FOCUS_ISSUE':
      return { ...state, focusIssueId: action.payload };

    // Drag listeners
    case 'SET_DRAG_LISTENER':
      return {
        ...state,
        dragListeners: {
          ...state.dragListeners,
          [action.payload.id]: {
            listeners: action.payload.listeners,
            attributes: action.payload.attributes,
          },
        },
      };
    case 'REMOVE_DRAG_LISTENER': {
      const { [action.payload]: _, ...rest } = state.dragListeners;
      return { ...state, dragListeners: rest };
    }

    // Reset
    case 'RESET':
      return initialState;

    default:
      return state;
  }
}

/**
 * Hook return type with convenient action dispatch methods
 */
export interface UseTableUIStateReturn {
  // State
  state: TableUIState;

  // Autocomplete
  showAutocomplete: (cellKey: string, cursorPos: number) => void;
  hideAutocomplete: () => void;
  setActiveCellKey: (cellKey: string | null) => void;
  setCursorPos: (pos: number) => void;

  // Editing
  startEditCell: (cellKey: string | null) => void;
  startEditDeadline: (deadlineId: string | null) => void;
  startEditResponsible: (cellKey: string | null) => void;
  stopEditing: () => void;

  // Responsible search
  setResponsibleSearchInput: (input: string) => void;
  setResponsibleSearchResults: (results: any[]) => void;
  setSelectedResponsibleIndex: (index: number) => void;

  // Hover
  setHoveredCellKey: (cellKey: string | null) => void;
  setHoverTableHeader: (hover: boolean) => void;
  setHoverButton: (hover: boolean) => void;

  // Menus/panels
  showStatusMenu: (cellKey: string) => void;
  hideStatusMenu: () => void;
  showQuestionActionsMenu: (issueId: string) => void;
  hideQuestionActionsMenu: () => void;
  selectIssue: (issue: any | null) => void;
  showAddIssueRow: () => void;
  hideAddIssueRow: () => void;
  setFocusIssueId: (issueId: string | null) => void;

  // Drag listeners
  setDragListener: (id: string, listeners: any, attributes: any) => void;
  removeDragListener: (id: string) => void;

  // Reset
  reset: () => void;
}

/**
 * Main hook implementation
 */
export const useTableUIState = (): UseTableUIStateReturn => {
  const [state, dispatch] = useReducer(tableUIReducer, initialState);

  // Autocomplete
  const showAutocomplete = useCallback(
    (cellKey: string, cursorPos: number) => {
      dispatch({ type: 'SHOW_AUTOCOMPLETE', payload: { cellKey, cursorPos } });
    },
    []
  );

  const hideAutocomplete = useCallback(() => {
    dispatch({ type: 'HIDE_AUTOCOMPLETE' });
  }, []);

  const setActiveCellKey = useCallback((cellKey: string | null) => {
    dispatch({ type: 'SET_ACTIVE_CELL', payload: cellKey });
  }, []);

  const setCursorPos = useCallback((pos: number) => {
    dispatch({ type: 'SET_CURSOR_POS', payload: pos });
  }, []);

  // Editing
  const startEditCell = useCallback((cellKey: string | null) => {
    dispatch({ type: 'START_EDIT_CELL', payload: cellKey });
  }, []);

  const startEditDeadline = useCallback((deadlineId: string | null) => {
    dispatch({ type: 'START_EDIT_DEADLINE', payload: deadlineId });
  }, []);

  const startEditResponsible = useCallback((cellKey: string | null) => {
    dispatch({ type: 'START_EDIT_RESPONSIBLE', payload: cellKey });
  }, []);

  const stopEditing = useCallback(() => {
    dispatch({ type: 'STOP_EDITING' });
  }, []);

  // Responsible search
  const setResponsibleSearchInput = useCallback((input: string) => {
    dispatch({ type: 'SET_RESPONSIBLE_SEARCH_INPUT', payload: input });
  }, []);

  const setResponsibleSearchResults = useCallback((results: any[]) => {
    dispatch({ type: 'SET_RESPONSIBLE_SEARCH_RESULTS', payload: results });
  }, []);

  const setSelectedResponsibleIndex = useCallback((index: number) => {
    dispatch({ type: 'SET_SELECTED_RESPONSIBLE_INDEX', payload: index });
  }, []);

  // Hover
  const setHoveredCellKey = useCallback((cellKey: string | null) => {
    dispatch({ type: 'SET_HOVERED_CELL', payload: cellKey });
  }, []);

  const setHoverTableHeader = useCallback((hover: boolean) => {
    dispatch({ type: 'SET_TABLE_HEADER_HOVER', payload: hover });
  }, []);

  const setHoverButton = useCallback((hover: boolean) => {
    dispatch({ type: 'SET_BUTTON_HOVER', payload: hover });
  }, []);

  // Menus/panels
  const showStatusMenu = useCallback((cellKey: string) => {
    dispatch({ type: 'SHOW_STATUS_MENU', payload: cellKey });
  }, []);

  const hideStatusMenu = useCallback(() => {
    dispatch({ type: 'HIDE_STATUS_MENU' });
  }, []);

  const showQuestionActionsMenu = useCallback((issueId: string) => {
    dispatch({ type: 'SHOW_QUESTION_ACTIONS_MENU', payload: issueId });
  }, []);

  const hideQuestionActionsMenu = useCallback(() => {
    dispatch({ type: 'HIDE_QUESTION_ACTIONS_MENU' });
  }, []);

  const selectIssue = useCallback((issue: any | null) => {
    dispatch({ type: 'SELECT_ISSUE', payload: issue });
  }, []);

  const showAddIssueRowFn = useCallback(() => {
    dispatch({ type: 'SHOW_ADD_ISSUE_ROW' });
  }, []);

  const hideAddIssueRowFn = useCallback(() => {
    dispatch({ type: 'HIDE_ADD_ISSUE_ROW' });
  }, []);

  const setFocusIssueId = useCallback((issueId: string | null) => {
    dispatch({ type: 'SET_FOCUS_ISSUE', payload: issueId });
  }, []);

  // Drag listeners
  const setDragListener = useCallback(
    (id: string, listeners: any, attributes: any) => {
      dispatch({
        type: 'SET_DRAG_LISTENER',
        payload: { id, listeners, attributes },
      });
    },
    []
  );

  const removeDragListener = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_DRAG_LISTENER', payload: id });
  }, []);

  // Reset
  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  return {
    state,
    showAutocomplete,
    hideAutocomplete,
    setActiveCellKey,
    setCursorPos,
    startEditCell,
    startEditDeadline,
    startEditResponsible,
    stopEditing,
    setResponsibleSearchInput,
    setResponsibleSearchResults,
    setSelectedResponsibleIndex,
    setHoveredCellKey,
    setHoverTableHeader,
    setHoverButton,
    showStatusMenu,
    hideStatusMenu,
    showQuestionActionsMenu,
    hideQuestionActionsMenu,
    selectIssue,
    showAddIssueRow: showAddIssueRowFn,
    hideAddIssueRow: hideAddIssueRowFn,
    setFocusIssueId,
    setDragListener,
    removeDragListener,
    reset,
  };
};
