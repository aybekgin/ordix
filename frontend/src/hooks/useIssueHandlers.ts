/**
 * Issue event handlers hook
 * Encapsulates all issue-related operations and updates
 */

import { issueAPI, taskStatusAPI, userAPI } from '../services/api';
import type { Issue, DailyUpdate, StatusType } from '../types';

interface UseIssueHandlersProps {
  issues: Issue[];
  setIssues: (updater: (prev: Issue[]) => Issue[]) => void;
  message: any;
}

interface UseIssueHandlersReturn {
  // Handlers для ответственных в комментариях (updates)
  handleSetResponsible: (issueId: string, updateId: string | undefined, userId: string, userName: string, userAccount: string) => Promise<void>;
  handleRemoveResponsible: (issueId: string, updateId: string | undefined, responsibleId: string) => Promise<void>;
  // Handlers для ответственных за issue
  handleSetIssueResponsible: (issueId: string, userId: string, userName: string, userAccount: string) => Promise<void>;
  handleRemoveIssueResponsible: (issueId: string, responsibleId: string) => Promise<void>;
  // Handlers для статусов
  handleChangeStatus: (issueId: string, updateId: string | undefined, statusType: StatusType | null) => Promise<void>;
}

export const useIssueHandlers = ({
  issues,
  setIssues,
  message,
}: UseIssueHandlersProps): UseIssueHandlersReturn => {
  const handleSetResponsible = async (
    issueId: string,
    updateId: string | undefined,
    userId: string,
    userName: string,
    userAccount: string
  ) => {
    if (!updateId) {
      message.error('Cannot set responsible: no update ID');
      return;
    }

    try {
      const issue = issues.find((i) => i.id === issueId);
      if (!issue) throw new Error('Issue not found');

      const update = issue.updates.find((u) => u.id === updateId);
      if (!update) throw new Error('Update not found');

      const currentResponsibles = update.responsibles || [];
      const alreadyResponsible = currentResponsibles.some((r) => r.id === userId);

      if (alreadyResponsible) {
        message.info('User is already responsible');
        return;
      }

      const newResponsibles = [...currentResponsibles, { id: userId, name: userName, account: userAccount }];
      await taskStatusAPI.update(updateId, { responsibles: newResponsibles });

      // Update local state
      setIssues((prevIssues) =>
        prevIssues.map((issue) => {
          if (issue.id !== issueId) return issue;
          return {
            ...issue,
            updates: issue.updates.map((u) =>
              u.id === updateId ? { ...u, responsibles: newResponsibles } : u
            ),
          };
        })
      );

      message.success('Responsible set');
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to set responsible';
      message.error(errorMsg);
      console.error(err);
    }
  };

  const handleChangeStatus = async (
    issueId: string,
    updateId: string | undefined,
    statusType: StatusType | null
  ) => {
    if (!updateId) {
      console.error('Cannot change status: updateId is undefined');
      message.error('Cannot change status: no update ID');
      return;
    }

    try {
      await taskStatusAPI.update(updateId, { status_type: statusType });

      // Update local state
      setIssues((prevIssues) =>
        prevIssues.map((issue) => {
          if (issue.id !== issueId) return issue;
          return {
            ...issue,
            updates: issue.updates.map((u) =>
              u.id === updateId ? { ...u, statusType } : u
            ),
          };
        })
      );

      message.success('Status changed');
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to change status';
      console.error('Failed to change status:', errorMsg);
      message.error(errorMsg);
    }
  };

  const handleRemoveResponsible = async (
    issueId: string,
    updateId: string | undefined,
    responsibleId: string
  ) => {
    if (!updateId) {
      message.error('Cannot remove responsible: no update ID');
      return;
    }

    try {
      const issue = issues.find((i) => i.id === issueId);
      if (!issue) throw new Error('Issue not found');

      const update = issue.updates.find((u) => u.id === updateId);
      if (!update) throw new Error('Update not found');

      const newResponsibles = (update.responsibles || []).filter((r) => r.id !== responsibleId);
      await taskStatusAPI.update(updateId, { responsibles: newResponsibles });

      // Update local state
      setIssues((prevIssues) =>
        prevIssues.map((issue) => {
          if (issue.id !== issueId) return issue;
          return {
            ...issue,
            updates: issue.updates.map((u) =>
              u.id === updateId ? { ...u, responsibles: newResponsibles } : u
            ),
          };
        })
      );

      message.success('Responsible removed');
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to remove responsible';
      message.error(errorMsg);
      console.error(err);
    }
  };

  const handleSetIssueResponsible = async (
    issueId: string,
    userId: string,
    userName: string,
    userAccount: string
  ) => {
    try {
      const issue = issues.find((i) => i.id === issueId);
      if (!issue) throw new Error('Issue not found');

      const currentResponsibles = issue.responsibles || [];
      const alreadyResponsible = currentResponsibles.some((r) => r.id === userId);

      if (alreadyResponsible) {
        message.info('User is already responsible for this issue');
        return;
      }

      await issueAPI.addIssueResponsible(issueId, userId);

      // Update local state
      setIssues((prevIssues) =>
        prevIssues.map((issue) => {
          if (issue.id !== issueId) return issue;
          const newResponsibles = [...(issue.responsibles || []), { id: userId, name: userName, account: userAccount }];
          return {
            ...issue,
            responsibles: newResponsibles,
          };
        })
      );

      message.success('Responsible added to issue');
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to add responsible to issue';
      message.error(errorMsg);
      console.error(err);
    }
  };

  const handleRemoveIssueResponsible = async (
    issueId: string,
    responsibleId: string
  ) => {
    try {
      const issue = issues.find((i) => i.id === issueId);
      if (!issue) throw new Error('Issue not found');

      await issueAPI.removeIssueResponsible(issueId, responsibleId);

      // Update local state
      setIssues((prevIssues) =>
        prevIssues.map((issue) => {
          if (issue.id !== issueId) return issue;
          const newResponsibles = (issue.responsibles || []).filter((r) => r.id !== responsibleId);
          return {
            ...issue,
            responsibles: newResponsibles,
          };
        })
      );

      message.success('Responsible removed from issue');
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to remove responsible from issue';
      message.error(errorMsg);
      console.error(err);
    }
  };

  return {
    handleSetResponsible,
    handleChangeStatus,
    handleRemoveResponsible,
    handleSetIssueResponsible,
    handleRemoveIssueResponsible,
  };
};
