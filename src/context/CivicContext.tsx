import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import type {
  CitizenNotification,
  DepartmentName,
  IssuePriority,
  IssueReport,
  IssueStatus,
  ReportDraft,
} from '../types/civic';

interface CivicContextValue {
  issues: IssueReport[];
  notifications: CitizenNotification[];
  isLoading: boolean;
  error: string | null;
  currentPath: string;
  navigate: (path: string) => void;
  refreshIssues: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  createIssue: (draft: ReportDraft) => Promise<IssueReport>;
  updateIssueAdmin: (
    id: string,
    payload: {
      status?: IssueStatus;
      assignedDepartment?: DepartmentName;
      priority?: IssuePriority;
      adminNote?: string;
      adminSummary?: string;
    }
  ) => Promise<IssueReport>;
  addCitizenUpdate: (id: string, message: string) => Promise<IssueReport>;
  upvoteIssue: (id: string) => Promise<IssueReport>;
  deleteIssue: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
}

const CivicContext = createContext<CivicContextValue | null>(null);

export function CivicProvider({ children }: { children: React.ReactNode }) {
  const { token, getToken, user } = useAuth();
  const [issues, setIssues] = useState<IssueReport[]>([]);
  const [notifications, setNotifications] = useState<CitizenNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(() => {
    const { pathname, hash } = window.location;
    return `${pathname}${hash}`;
  });

  const navigate = useCallback((path: string) => {
    const [rawPath, hashPart] = path.split('#');
    const targetPath = rawPath || '/';
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    if (hashPart) {
      setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else if (!targetPath.startsWith('/citizen') && !targetPath.startsWith('/admin')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(`${window.location.pathname}${window.location.hash}`);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshIssues = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/issues');
      if (!res.ok) throw new Error('Failed to load civic issue ledger.');
      const data = (await res.json()) as { issues: IssueReport[] };
      setIssues(data.issues);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load issues.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    const activeToken = getToken();
    if (!activeToken) {
      setNotifications([]);
      return;
    }
    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { notifications: CitizenNotification[] };
        setNotifications(data.notifications);
      }
    } catch {
      // Ignore transient notification fetch error
    }
  }, [getToken]);

  useEffect(() => {
    refreshIssues();
  }, [refreshIssues]);

  useEffect(() => {
    if (user && token) {
      refreshNotifications();
    } else {
      setNotifications([]);
    }
  }, [user, token, refreshNotifications]);

  const createIssue = useCallback(
    async (draft: ReportDraft) => {
      const activeToken = getToken();
      if (!activeToken) {
        throw new Error('Please sign in to submit an official civic report.');
      }
      const res = await fetch('/api/issues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(draft),
      });
      const data = (await res.json()) as { issue?: IssueReport; error?: string };
      if (!res.ok || !data.issue) {
        throw new Error(data.error || 'Could not submit issue report.');
      }
      setIssues((prev) => [data.issue!, ...prev]);
      refreshNotifications();
      return data.issue;
    },
    [getToken, refreshNotifications]
  );

  const updateIssueAdmin = useCallback(
    async (
      id: string,
      payload: {
        status?: IssueStatus;
        assignedDepartment?: DepartmentName;
        priority?: IssuePriority;
        adminNote?: string;
        adminSummary?: string;
      }
    ) => {
      const activeToken = getToken();
      if (!activeToken) throw new Error('Administrator sign-in required.');
      const res = await fetch(`/api/issues/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { issue?: IssueReport; error?: string };
      if (!res.ok || !data.issue) {
        throw new Error(data.error || 'Failed to update report.');
      }
      setIssues((prev) => prev.map((item) => (item.id === id ? data.issue! : item)));
      return data.issue;
    },
    [getToken]
  );

  const addCitizenUpdate = useCallback(
    async (id: string, message: string) => {
      const activeToken = getToken();
      if (!activeToken) throw new Error('Sign in required to post updates.');
      const res = await fetch(`/api/issues/${encodeURIComponent(id)}/updates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({ message }),
      });
      const data = (await res.json()) as { issue?: IssueReport; error?: string };
      if (!res.ok || !data.issue) {
        throw new Error(data.error || 'Could not post update.');
      }
      setIssues((prev) => prev.map((item) => (item.id === id ? data.issue! : item)));
      return data.issue;
    },
    [getToken]
  );

  const upvoteIssue = useCallback(async (id: string) => {
    const res = await fetch(`/api/issues/${encodeURIComponent(id)}/upvote`, {
      method: 'POST',
    });
    const data = (await res.json()) as { issue?: IssueReport; error?: string };
    if (!res.ok || !data.issue) {
      throw new Error(data.error || 'Could not record support vote.');
    }
    setIssues((prev) => prev.map((item) => (item.id === id ? data.issue! : item)));
    return data.issue;
  }, []);

  const deleteIssue = useCallback(
    async (id: string) => {
      const activeToken = getToken();
      if (!activeToken) throw new Error('Administrator sign-in required.');
      const res = await fetch(`/api/issues/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || 'Failed to delete issue.');
      }
      setIssues((prev) => prev.filter((item) => item.id !== id));
    },
    [getToken]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      const activeToken = getToken();
      if (!activeToken) return;
      const res = await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
      }
    },
    [getToken]
  );

  return (
    <CivicContext.Provider
      value={{
        issues,
        notifications,
        isLoading,
        error,
        currentPath,
        navigate,
        refreshIssues,
        refreshNotifications,
        createIssue,
        updateIssueAdmin,
        addCitizenUpdate,
        upvoteIssue,
        deleteIssue,
        markNotificationRead,
      }}
    >
      {children}
    </CivicContext.Provider>
  );
}

export function useCivic() {
  const ctx = useContext(CivicContext);
  if (!ctx) {
    throw new Error('useCivic must be used inside CivicProvider');
  }
  return ctx;
}
