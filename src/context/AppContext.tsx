import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  addFacebookPageDb,
  assignFacebookPageDb,
  callInviteMemberApi,
  callMemberStatusApi,
  createEmptyWorkspaceData,
  deleteAnnouncementDb,
  deletePortfolioItemDb,
  fetchOwnProfile,
  fetchWorkspaceForUser,
  getSignedStorageUrl,
  markAllNotificationsReadDb,
  markNotificationReadDb,
  removeFacebookPageDb,
  reviewDailyReportDb,
  saveAllDailyTargetsDb,
  saveScoringWeightsDb,
  syncReportAttachments,
  updateMemberDetailsAdminDb,
  updateOwnProfileDb,
  updateWorkspaceSettingsDb,
  uploadAvatarFileToStorage,
  uploadBrandLogoToStorage,
  uploadProofFileToStorage,
  uploadReportPngToStorage,
  upsertAnnouncementDb,
  upsertDailyReportRow,
  upsertDailyTargetDb,
  upsertPortfolioItemDb,
} from '../lib/supabaseRepo';
import {
  getEffectiveReportFields,
  type AnnouncementAudience,
  type AnnouncementPriority,
  type AppNotification,
  type AppRoute,
  type DailyReport,
  type FacebookPage,
  type PortfolioItem,
  type Profile,
  type ReportAttachment,
  type ReportCounts,
  type ReportRevision,
  type ReportStatus,
  type ScoringWeight,
  type UserRole,
  type UserStatus,
  type WorkspaceData,
  type WorkspaceSettings,
} from '../types';
import { buildReportCode, getTodayKarachi } from '../utils/date';
import { calculateTargetCompletion, getEffectiveTargetsForMember } from '../utils/scoring';
import {
  canMemberEditReport,
  canTransitionStatus,
  STATUS_LABELS,
  validateDailyReport,
} from '../utils/validation';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'error' | 'info';
}

export interface SaveReportPayload {
  reportId?: string;
  reportDate: string;
  counts: ReportCounts;
  workingHours: number;
  breakMinutes: number;
  workDescription: string;
  otherTasks: string;
  challenges: string;
  nextDayPlan: string;
  notes: string;
  attachments: ReportAttachment[];
  mode: 'draft' | 'submit';
}

interface AppContextValue {
  data: WorkspaceData;
  currentUser: Profile | null;
  route: AppRoute;
  authLoading: boolean;
  dataLoading: boolean;
  dataError: string | null;
  supabaseConfigured: boolean;
  isRecoveryMode: boolean;
  selectedReportId: string | null;
  selectedReportDate: string;
  selectedMemberId: string | null;
  toasts: ToastMessage[];
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  navigate: (route: AppRoute, opts?: { reportId?: string; reportDate?: string; memberId?: string }) => void;
  toast: (title: string, tone?: ToastMessage['tone'], description?: string) => void;
  dismissToast: (id: string) => void;
  refreshWorkspace: () => Promise<void>;

  // RBAC-scoped views
  profilesById: Record<string, Profile>;
  visibleReports: DailyReport[];
  visiblePortfolio: PortfolioItem[];
  visibleNotifications: AppNotification[];
  unreadNotificationCount: number;
  getReportById: (id: string) => DailyReport | null;
  getReportByDate: (memberId: string, dateStr: string) => DailyReport | null;
  getRevisionsForReport: (reportId: string) => ReportRevision[];

  // Auth
  login: (email: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  registerMember: (fullName: string, email: string, password: string) => Promise<{ ok: true; needsEmailConfirmation: boolean } | { ok: false; error: string }>;
  resendSignupConfirmation: (email: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  completePasswordUpdate: (newPassword: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  updateOwnProfile: (updates: {
    fullName: string;
    title: string;
    phone: string;
    profilePhotoPath: string | null;
  }) => Promise<void>;
  uploadAvatarPhoto: (file: File) => Promise<{ ok: true; filePath: string; signedUrl: string | null } | { ok: false; error: string }>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: true } | { ok: false; error: string }>;

  // Storage helpers
  uploadProofFile: (reportDate: string, file: File) => Promise<{ ok: true; filePath: string; signedUrl: string | null } | { ok: false; error: string }>;
  getSignedUrl: (bucket: 'reports' | 'proofs' | 'avatars', path: string) => Promise<string | null>;

  // Reports
  saveReport: (
    payload: SaveReportPayload
  ) => Promise<
    | { ok: true; report: DailyReport; wasDuplicateOpened?: boolean }
    | { ok: false; errors: Record<string, string>; message: string }
  >;
  saveReportPng: (reportId: string, dataUrl: string) => Promise<{ ok: true; pngPath: string } | { ok: false; error: string }>;
  reviewReport: (reportId: string, nextStatus: ReportStatus, feedback: string) => Promise<{ ok: true } | { ok: false; error: string }>;

  // Team (Admin only)
  inviteMember: (input: {
    fullName: string;
    email: string;
    title: string;
    phone: string;
    role: UserRole;
  }) => Promise<{ ok: true; member: Profile } | { ok: false; error: string }>;
  setMemberStatus: (memberId: string, status: UserStatus) => Promise<void>;
  updateMemberDetailsAdmin: (
    memberId: string,
    updates: { fullName: string; title: string; phone: string; role?: UserRole }
  ) => Promise<void>;

  // Targets & weights (Admin only)
  saveDailyTarget: (memberId: string, activityType: string, targetCount: number, effectiveDate: string) => Promise<void>;
  saveAllDailyTargets: (
    memberId: string,
    targets: Array<{ activityType: string; targetCount: number }>,
    effectiveDate: string
  ) => Promise<void>;
  saveScoringWeights: (weights: ScoringWeight[]) => Promise<void>;

  // Portfolio
  savePortfolioItem: (
    item: Omit<PortfolioItem, 'id' | 'memberId' | 'createdAt' | 'updatedAt' | 'sortOrder'> & {
      id?: string;
      memberId?: string;
    }
  ) => Promise<void>;
  deletePortfolioItem: (id: string) => Promise<void>;

  // Notifications & Announcements
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  saveAnnouncement: (input: {
    id?: string;
    title: string;
    message: string;
    priority: AnnouncementPriority;
    targetAudience: AnnouncementAudience;
    isPinned: boolean;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  deleteAnnouncement: (id: string) => Promise<void>;

  // Settings & Facebook Integration
  updateSettings: (updates: Partial<WorkspaceSettings>) => Promise<void>;
  uploadBrandLogo: (file: File) => Promise<{ ok: true; filePath: string; publicUrl: string } | { ok: false; error: string }>;
  addFacebookPage: (page: Omit<FacebookPage, 'id' | 'syncStatus' | 'lastSyncedAt'>) => Promise<void>;
  assignFacebookPage: (pageDocId: string, memberId: string | null) => Promise<void>;
  removeFacebookPage: (pageDocId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeToastId(): string {
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

const ADMIN_ONLY_ROUTES: AppRoute[] = [
  'admin-dashboard',
  'admin-reports',
  'report-review',
  'team-members',
  'member-details',
  'daily-targets',
  'performance-analytics',
  'leaderboard',
  'portfolio-management',
  'exports',
  'facebook-integration',
  'admin-notifications',
  'settings',
  'audit-log',
];

const ADMIN_PATH_TO_ROUTE: Record<string, AppRoute> = {
  '/admin': 'admin-dashboard',
  '/admin/team': 'team-members',
  '/admin/reports': 'admin-reports',
  '/admin/targets': 'daily-targets',
  '/admin/portfolios': 'portfolio-management',
  '/admin/analytics': 'performance-analytics',
  '/admin/leaderboard': 'leaderboard',
  '/admin/notifications': 'admin-notifications',
  '/admin/settings': 'settings',
  '/admin/audit': 'audit-log',
  '/admin/exports': 'exports',
  '/admin/facebook': 'facebook-integration',
};

const ROUTE_TO_ADMIN_PATH: Partial<Record<AppRoute, string>> = {
  'admin-dashboard': '/admin',
  'team-members': '/admin/team',
  'member-details': '/admin/team',
  'admin-reports': '/admin/reports',
  'report-review': '/admin/reports',
  'daily-targets': '/admin/targets',
  'portfolio-management': '/admin/portfolios',
  'performance-analytics': '/admin/analytics',
  'leaderboard': '/admin/leaderboard',
  'admin-notifications': '/admin/notifications',
  'settings': '/admin/settings',
  'audit-log': '/admin/audit',
  'exports': '/admin/exports',
  'facebook-integration': '/admin/facebook',
};

function isAdminPathname(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === '/admin' || clean.startsWith('/admin/');
}

function routeFromPathname(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (ADMIN_PATH_TO_ROUTE[clean]) return 'login';
  if (clean.startsWith('/admin/')) return 'login';
  if (clean === '/team') return 'login';
  return 'home';
}

function urlIndicatesPasswordFlow(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  return (
    hash.includes('type=recovery') ||
    hash.includes('type=invite') ||
    search.includes('type=recovery') ||
    search.includes('type=invite')
  );
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(() => createEmptyWorkspaceData());
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(() => urlIndicatesPasswordFlow());
  const [route, setRoute] = useState<AppRoute>(() => {
    if (urlIndicatesPasswordFlow()) return 'set-password';
    if (typeof window !== 'undefined') return routeFromPathname(window.location.pathname);
    return 'home';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [selectedReportDate, setSelectedReportDate] = useState<string>(() => getTodayKarachi());
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const recoveryRef = useRef(isRecoveryMode);
  recoveryRef.current = isRecoveryMode;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((title: string, tone: ToastMessage['tone'] = 'info', description?: string) => {
    const id = makeToastId();
    setToasts((prev) => [...prev.slice(-1), { id, title, tone, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Listen to Supabase Auth session state
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data: sessionData }) => {
        if (!active) return;
        const uid = sessionData?.session?.user?.id ?? null;
        setSessionUserId(uid);
        if (!uid) {
          setCurrentUser(null);
          setData(createEmptyWorkspaceData());
          setAuthLoading(false);
        }
      })
      .catch(() => {
        if (!active) return;
        setSessionUserId(null);
        setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
        setRoute('set-password');
      }
      const uid = session?.user?.id ?? null;
      setSessionUserId(uid);
      if (!uid) {
        setCurrentUser(null);
        setData(createEmptyWorkspaceData());
        setSelectedReportId(null);
        setSelectedMemberId(null);
        setDataError(null);
        setAuthLoading(false);
        if (!recoveryRef.current) {
          setRoute('home');
        }
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const loadForUserId = useCallback(
    async (uid: string, navigateOnAuthRoute: boolean) => {
      if (!supabase) return;
      setDataLoading(true);
      setDataError(null);
      try {
        const profile = await fetchOwnProfile(uid);
        if (!profile) {
          await supabase.auth.signOut();
          setCurrentUser(null);
          setSessionUserId(null);
          setData(createEmptyWorkspaceData());
          setDataError('No workspace profile found for this account.');
          toast('No workspace profile found for this account.', 'error');
          setRoute('home');
          return;
        }
        const isAdminPortal = isAdminPathname(window.location.pathname);
        if (isAdminPortal && profile.role !== 'admin') {
          await supabase.auth.signOut();
          setCurrentUser(null);
          setSessionUserId(null);
          setData(createEmptyWorkspaceData());
          setDataError('This is the administrator portal. Please use the team sign-in page.');
          setRoute('login');
          return;
        }
        if (profile.status !== 'active') {
          await supabase.auth.signOut();
          setCurrentUser(null);
          setSessionUserId(null);
          setData(createEmptyWorkspaceData());
          setDataError('This account has been deactivated. Contact your administrator.');
          toast('This account has been deactivated.', 'error');
          setRoute('home');
          return;
        }

        const workspace = await fetchWorkspaceForUser(profile);
        setCurrentUser(profile);
        setData(workspace);

        if (recoveryRef.current) {
          setRoute('set-password');
        } else if (navigateOnAuthRoute) {
          const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
          const requestedAdminRoute = ADMIN_PATH_TO_ROUTE[cleanPath];
          setRoute((prev) => {
            if (prev === 'home' || prev === 'login' || prev === 'signup' || prev === 'forgot-password' || prev === 'set-password') {
              if (profile.role === 'admin') {
                return requestedAdminRoute || 'admin-dashboard';
              }
              return 'member-dashboard';
            }
            if (profile.role !== 'admin' && ADMIN_ONLY_ROUTES.includes(prev)) {
              return 'member-dashboard';
            }
            return prev;
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load workspace from Supabase.';
        setDataError(message);
        toast('Could not load workspace data.', 'error', message);
      } finally {
        setAuthLoading(false);
        setDataLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!sessionUserId || !isSupabaseConfigured || !supabase) return;
    void loadForUserId(sessionUserId, true);
  }, [sessionUserId, loadForUserId]);

  const refreshWorkspace = useCallback(async () => {
    if (!sessionUserId) return;
    await loadForUserId(sessionUserId, false);
  }, [sessionUserId, loadForUserId]);

  const profilesById = useMemo(() => {
    const map: Record<string, Profile> = {};
    for (const p of data.profiles) {
      map[p.id] = p;
    }
    return map;
  }, [data.profiles]);

  // Sync browser back/forward navigation across /admin/*, /team, and /
  useEffect(() => {
    const onPopState = () => {
      const clean = window.location.pathname.replace(/\/+$/, '') || '/';
      if (!currentUser) {
        setRoute(routeFromPathname(clean));
        return;
      }
      if (currentUser.role === 'admin' && ADMIN_PATH_TO_ROUTE[clean]) {
        setRoute(ADMIN_PATH_TO_ROUTE[clean]);
      } else if (clean === '/') {
        setRoute(currentUser.role === 'admin' ? 'admin-dashboard' : 'member-dashboard');
      } else if (currentUser.role !== 'admin' && isAdminPathname(clean)) {
        setRoute('member-dashboard');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser]);

  // Reflect configured workspace app name in browser tab title
  useEffect(() => {
    if (data.settings.organizationName) {
      document.title = `${data.settings.organizationName} · Team Tracker`;
    }
  }, [data.settings.organizationName]);

  const navigate = useCallback(
    (nextRoute: AppRoute, opts?: { reportId?: string; reportDate?: string; memberId?: string }) => {
      if (opts?.reportId !== undefined) setSelectedReportId(opts.reportId);
      if (opts?.reportDate !== undefined) setSelectedReportDate(opts.reportDate);
      if (opts?.memberId !== undefined) setSelectedMemberId(opts.memberId);

      if (currentUser && currentUser.role !== 'admin' && ADMIN_ONLY_ROUTES.includes(nextRoute)) {
        toast('Access restricted to administrators.', 'error');
        setRoute('member-dashboard');
        return;
      }

      setRoute(nextRoute);
      const adminPath = ROUTE_TO_ADMIN_PATH[nextRoute];
      if (nextRoute === 'home') {
        if (window.location.pathname !== '/') window.history.pushState({}, '', '/');
      } else if (nextRoute === 'login' && !isAdminPathname(window.location.pathname)) {
        if (window.location.pathname !== '/team') window.history.pushState({}, '', '/team');
      } else if (currentUser?.role === 'admin' && adminPath) {
        if (window.location.pathname !== adminPath) window.history.pushState({}, '', adminPath);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [currentUser, toast]
  );

  const visibleReports = useMemo(() => {
    if (!currentUser) return [];
    const list =
      currentUser.role === 'admin'
        ? data.reports
        : data.reports.filter((r) => r.memberId === currentUser.id);
    return [...list].sort((a, b) => {
      if (b.reportDate !== a.reportDate) return b.reportDate.localeCompare(a.reportDate);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [currentUser, data.reports]);

  const visiblePortfolio = useMemo(() => {
    if (!currentUser) return [];
    const list =
      currentUser.role === 'admin'
        ? data.portfolio
        : data.portfolio.filter((item) => item.memberId === currentUser.id);
    return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [currentUser, data.portfolio]);

  const visibleNotifications = useMemo(() => {
    if (!currentUser) return [];
    return data.notifications
      .filter((n) => n.userId === currentUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [currentUser, data.notifications]);

  const unreadNotificationCount = useMemo(
    () => visibleNotifications.filter((n) => !n.isRead).length,
    [visibleNotifications]
  );

  const getReportById = useCallback(
    (id: string): DailyReport | null => {
      if (!currentUser) return null;
      const found = data.reports.find((r) => r.id === id) ?? null;
      if (!found) return null;
      if (currentUser.role !== 'admin' && found.memberId !== currentUser.id) return null;
      return found;
    },
    [currentUser, data.reports]
  );

  const getReportByDate = useCallback(
    (memberId: string, dateStr: string): DailyReport | null => {
      if (!currentUser) return null;
      if (currentUser.role !== 'admin' && memberId !== currentUser.id) return null;
      return data.reports.find((r) => r.memberId === memberId && r.reportDate === dateStr) ?? null;
    },
    [currentUser, data.reports]
  );

  const getRevisionsForReport = useCallback(
    (reportId: string): ReportRevision[] => {
      if (!currentUser) return [];
      const report = data.reports.find((r) => r.id === reportId);
      if (!report) return [];
      if (currentUser.role !== 'admin' && report.memberId !== currentUser.id) return [];
      return data.revisions
        .filter((rev) => rev.reportId === reportId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    [currentUser, data.reports, data.revisions]
  );

  const registerMember = useCallback(
    async (fullName: string, email: string, password: string): Promise<{ ok: true; needsEmailConfirmation: boolean } | { ok: false; error: string }> => {
      if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
      if (fullName.trim().length < 2) return { ok: false, error: 'Please enter your full name.' };
      if (password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
      const { data: authData, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(), password,
        options: { data: { full_name: fullName.trim() }, emailRedirectTo: window.location.origin + '/team' },
      });
      if (error) return { ok: false, error: error.message };
      if (authData.user && authData.session) {
        setIsRecoveryMode(false); setSessionUserId(authData.user.id);
      }
      return { ok: true, needsEmailConfirmation: !authData.session };
    },
    []
  );

  const resendSignupConfirmation = useCallback(
    async (email: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
      const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: window.location.origin + '/team' } });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    },
    []
  );

  const login = useCallback(
    async (email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' };
      }
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error || !authData.user) {
        return { ok: false, error: error?.message || 'Invalid email or password.' };
      }
      setIsRecoveryMode(false);
      setSessionUserId(authData.user.id);
      return { ok: true };
    },
    []
  );

  const logout = useCallback(async () => {
    setIsRecoveryMode(false);
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setSessionUserId(null);
    setCurrentUser(null);
    setData(createEmptyWorkspaceData());
    setSelectedReportId(null);
    setSelectedMemberId(null);
    setRoute('home');
    window.history.pushState({}, '', '/');
  }, []);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured.' };
      }
      const redirectTo = `${window.location.origin}/#type=recovery`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    []
  );

  const completePasswordUpdate = useCallback(
    async (newPassword: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured.' };
      }
      if (newPassword.length < 8) {
        return { ok: false, error: 'New password must be at least 8 characters long.' };
      }
      const { data: authData, error } = await supabase.auth.updateUser({ password: newPassword });
      if (error || !authData.user) {
        return { ok: false, error: error?.message || 'Could not update password. Open your latest invite or reset email link.' };
      }

      await supabase
        .from('profiles')
        .update({ must_set_password: false })
        .eq('id', authData.user.id);

      setIsRecoveryMode(false);
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      toast('Password updated successfully.', 'success');
      await loadForUserId(authData.user.id, true);
      return { ok: true };
    },
    [loadForUserId, toast]
  );

  const updateOwnProfile = useCallback(
    async (updates: { fullName: string; title: string; phone: string; profilePhotoPath: string | null }) => {
      if (!currentUser) return;
      try {
        await updateOwnProfileDb(currentUser.id, updates);
        await refreshWorkspace();
        toast('Profile settings saved.', 'success');
      } catch (err) {
        toast('Could not save profile.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const uploadAvatarPhoto = useCallback(
    async (file: File) => {
      if (!currentUser) return { ok: false as const, error: 'Not signed in.' };
      try {
        const res = await uploadAvatarFileToStorage(currentUser.id, file);
        return { ok: true as const, ...res };
      } catch (err) {
        return { ok: false as const, error: err instanceof Error ? err.message : 'Upload failed.' };
      }
    },
    [currentUser]
  );

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!currentUser || !supabase) return { ok: false, error: 'Not signed in.' };
      if (newPassword.length < 8) {
        return { ok: false, error: 'New password must be at least 8 characters.' };
      }
      // Re-verify current password before allowing update
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: currentUser.email,
        password: currentPassword,
      });
      if (verifyError) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { ok: false, error: error.message };
      }
      await supabase.from('profiles').update({ must_set_password: false }).eq('id', currentUser.id);
      toast('Password changed.', 'success');
      return { ok: true };
    },
    [currentUser, toast]
  );

  const uploadProofFile = useCallback(
    async (reportDate: string, file: File) => {
      if (!currentUser) return { ok: false as const, error: 'Not signed in.' };
      try {
        const res = await uploadProofFileToStorage(currentUser.id, reportDate, file);
        return { ok: true as const, ...res };
      } catch (err) {
        return { ok: false as const, error: err instanceof Error ? err.message : 'Proof upload failed.' };
      }
    },
    [currentUser]
  );

  const getSignedUrl = useCallback(async (bucket: 'reports' | 'proofs' | 'avatars', path: string) => {
    try {
      return await getSignedStorageUrl(bucket, path);
    } catch {
      return null;
    }
  }, []);

  const saveReport = useCallback(
    async (
      payload: SaveReportPayload
    ): Promise<
      | { ok: true; report: DailyReport; wasDuplicateOpened?: boolean }
      | { ok: false; errors: Record<string, string>; message: string }
    > => {
      if (!currentUser) {
        return { ok: false, errors: {}, message: 'Please sign in first.' };
      }

      const effectiveFields = getEffectiveReportFields(data.settings);
      const validation = validateDailyReport({
        reportDate: payload.reportDate,
        counts: payload.counts,
        workingHours: payload.workingHours,
        breakMinutes: payload.breakMinutes,
        workDescription: payload.workDescription,
        mode: payload.mode,
        settings: data.settings,
        fields: effectiveFields,
      });

      if (!validation.valid) {
        const firstErr = Object.values(validation.errors)[0] || 'Please fix the highlighted fields.';
        return { ok: false, errors: validation.errors, message: firstErr };
      }

      const existingByDate = data.reports.find(
        (r) => r.memberId === currentUser.id && r.reportDate === payload.reportDate
      );
      const targetExisting = payload.reportId
        ? data.reports.find((r) => r.id === payload.reportId && r.memberId === currentUser.id)
        : existingByDate;

      if (targetExisting && !canMemberEditReport(targetExisting.status, data.settings.allowEditWhileSubmitted)) {
        return {
          ok: false,
          errors: {},
          message: `This report is ${STATUS_LABELS[targetExisting.status]} and locked from editing.`,
        };
      }

      const visibleFields = effectiveFields.filter((f) => !f.hidden);
      const effTargets = getEffectiveTargetsForMember(currentUser.id, payload.reportDate, data.targets, visibleFields);
      const completion = calculateTargetCompletion(payload.counts, effTargets, visibleFields);
      const nextStatus: ReportStatus = payload.mode === 'submit' ? 'submitted' : 'draft';
      const reportCode = targetExisting?.reportCode || buildReportCode(payload.reportDate, currentUser.memberNo);

      try {
        const saved = await upsertDailyReportRow({
          reportId: targetExisting?.id,
          memberId: currentUser.id,
          reportCode,
          reportDate: payload.reportDate,
          status: nextStatus,
          counts: payload.counts,
          workingHours: payload.workingHours,
          breakMinutes: payload.breakMinutes,
          workDescription: payload.workDescription,
          otherTasks: payload.otherTasks,
          challenges: payload.challenges,
          nextDayPlan: payload.nextDayPlan,
          notes: payload.notes,
          targetCompletion: completion,
        });

        const syncedAttachments = await syncReportAttachments(saved.id, payload.attachments);
        const fullReport: DailyReport = { ...saved, attachments: syncedAttachments };

        await refreshWorkspace();
        setSelectedReportId(fullReport.id);

        return {
          ok: true,
          report: fullReport,
          wasDuplicateOpened: !payload.reportId && Boolean(existingByDate),
        };
      } catch (err) {
        return {
          ok: false,
          errors: {},
          message: err instanceof Error ? err.message : 'Could not save report to database.',
        };
      }
    },
    [currentUser, data.reports, data.settings, data.targets, refreshWorkspace]
  );

  const saveReportPng = useCallback(
    async (reportId: string, dataUrl: string): Promise<{ ok: true; pngPath: string } | { ok: false; error: string }> => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const report = data.reports.find((r) => r.id === reportId);
      if (!report) return { ok: false, error: 'Report not found.' };
      if (currentUser.role !== 'admin' && report.memberId !== currentUser.id) {
        return { ok: false, error: 'Access denied.' };
      }
      try {
        const { pngPath, pngGeneratedAt } = await uploadReportPngToStorage(
          report.id,
          report.memberId,
          report.reportCode,
          dataUrl
        );
        setData((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => (r.id === reportId ? { ...r, pngPath, pngGeneratedAt } : r)),
        }));
        return { ok: true, pngPath };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Could not upload PNG.' };
      }
    },
    [currentUser, data.reports]
  );

  const reviewReport = useCallback(
    async (reportId: string, nextStatus: ReportStatus, feedback: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!currentUser || currentUser.role !== 'admin') {
        return { ok: false, error: 'Only administrators can review reports.' };
      }
      const report = data.reports.find((r) => r.id === reportId);
      if (!report) return { ok: false, error: 'Report not found.' };
      if (!canTransitionStatus(report.status, nextStatus, 'admin')) {
        return { ok: false, error: `Cannot change status from ${STATUS_LABELS[report.status]} to ${STATUS_LABELS[nextStatus]}.` };
      }
      if (nextStatus === 'changes_requested' && feedback.trim().length < 5) {
        return { ok: false, error: 'Provide brief feedback explaining the requested changes.' };
      }
      try {
        await reviewDailyReportDb({
          reportId: report.id,
          adminId: currentUser.id,
          adminName: currentUser.fullName,
          reportCode: report.reportCode,
          nextStatus,
          feedback,
        });
        await refreshWorkspace();
        toast(`Report marked as ${STATUS_LABELS[nextStatus]}.`, 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Could not save review.' };
      }
    },
    [currentUser, data.reports, refreshWorkspace, toast]
  );

  const inviteMember = useCallback(
    async (input: { fullName: string; email: string; title: string; phone: string; role: UserRole }) => {
      if (!currentUser || currentUser.role !== 'admin') {
        return { ok: false as const, error: 'Only administrators can invite members.' };
      }
      const res = await callInviteMemberApi(input);
      if (!res.ok) return res;
      await refreshWorkspace();
      toast(`Invite email sent to ${input.email}.`, 'success');
      return res;
    },
    [currentUser, refreshWorkspace, toast]
  );

  const setMemberStatus = useCallback(
    async (memberId: string, status: UserStatus) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      const res = await callMemberStatusApi(memberId, status);
      if (!res.ok) {
        toast('Could not update member status.', 'error', res.error);
        return;
      }
      await refreshWorkspace();
      toast(`Member status set to ${status}.`, 'success');
    },
    [currentUser, refreshWorkspace, toast]
  );

  const updateMemberDetailsAdmin = useCallback(
    async (memberId: string, updates: { fullName: string; title: string; phone: string; role?: UserRole }) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await updateMemberDetailsAdminDb(memberId, updates);
        await refreshWorkspace();
        toast('Member details updated.', 'success');
      } catch (err) {
        toast('Could not update member.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const saveDailyTarget = useCallback(
    async (memberId: string, activityType: string, targetCount: number, effectiveDate: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await upsertDailyTargetDb(currentUser.id, currentUser.fullName, memberId, activityType, targetCount, effectiveDate);
        await refreshWorkspace();
        toast('Daily target saved.', 'success');
      } catch (err) {
        toast('Could not save daily target.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const saveAllDailyTargets = useCallback(
    async (
      memberId: string,
      targets: Array<{ activityType: string; targetCount: number }>,
      effectiveDate: string
    ) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await saveAllDailyTargetsDb(memberId, targets, effectiveDate);
        await refreshWorkspace();
        toast('All daily targets saved.', 'success');
      } catch (err) {
        toast('Could not save targets.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const saveScoringWeights = useCallback(
    async (weights: ScoringWeight[]) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await saveScoringWeightsDb(currentUser.id, currentUser.fullName, weights);
        await refreshWorkspace();
        toast('Scoring weights updated.', 'success');
      } catch (err) {
        toast('Could not update weights.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const savePortfolioItem = useCallback(
    async (
      item: Omit<PortfolioItem, 'id' | 'memberId' | 'createdAt' | 'updatedAt' | 'sortOrder'> & {
        id?: string;
        memberId?: string;
      }
    ) => {
      if (!currentUser) return;
      const targetMemberId = currentUser.role === 'admin' && item.memberId ? item.memberId : currentUser.id;
      try {
        await upsertPortfolioItemDb(targetMemberId, item);
        await refreshWorkspace();
        toast(item.id ? 'Portfolio item updated.' : 'Portfolio item added.', 'success');
      } catch (err) {
        toast('Could not save portfolio item.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const deletePortfolioItem = useCallback(
    async (id: string) => {
      if (!currentUser) return;
      try {
        await deletePortfolioItemDb(id);
        await refreshWorkspace();
        toast('Portfolio item deleted.', 'info');
      } catch (err) {
        toast('Could not delete portfolio item.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!currentUser) return;
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id && n.userId === currentUser.id ? { ...n, isRead: true } : n
        ),
      }));
      await markNotificationReadDb(id).catch(() => undefined);
    },
    [currentUser]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.userId === currentUser.id ? { ...n, isRead: true } : n)),
    }));
    await markAllNotificationsReadDb(currentUser.id).catch(() => undefined);
    toast('All notifications marked as read.', 'info');
  }, [currentUser, toast]);

  const saveAnnouncement = useCallback(
    async (input: {
      id?: string;
      title: string;
      message: string;
      priority: AnnouncementPriority;
      targetAudience: AnnouncementAudience;
      isPinned: boolean;
    }): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!currentUser || currentUser.role !== 'admin') {
        return { ok: false, error: 'Only administrators can manage announcements.' };
      }
      if (input.title.trim().length < 2 || input.message.trim().length < 2) {
        return { ok: false, error: 'Enter both a title and message.' };
      }
      try {
        await upsertAnnouncementDb(currentUser.id, input);
        await refreshWorkspace();
        toast(input.id ? 'Announcement updated.' : 'Announcement published.', 'success');
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not save announcement.';
        toast('Could not save announcement.', 'error', msg);
        return { ok: false, error: msg };
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await deleteAnnouncementDb(id);
        await refreshWorkspace();
        toast('Announcement deleted.', 'info');
      } catch (err) {
        toast('Could not delete announcement.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const updateSettings = useCallback(
    async (updates: Partial<WorkspaceSettings>) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await updateWorkspaceSettingsDb(currentUser.id, currentUser.fullName, updates);
        await refreshWorkspace();
        toast('Settings saved.', 'success');
      } catch (err) {
        toast('Could not save settings.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const uploadBrandLogo = useCallback(
    async (file: File) => {
      if (!currentUser || currentUser.role !== 'admin') {
        return { ok: false as const, error: 'Only administrators can upload a logo.' };
      }
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        return { ok: false as const, error: 'Upload a PNG, JPG, or WEBP image.' };
      }
      if (file.size > 2 * 1024 * 1024) {
        return { ok: false as const, error: 'Logo file must be 2 MB or smaller.' };
      }
      try {
        const res = await uploadBrandLogoToStorage(file);
        return { ok: true as const, ...res };
      } catch (err) {
        return { ok: false as const, error: err instanceof Error ? err.message : 'Logo upload failed.' };
      }
    },
    [currentUser]
  );

  const addFacebookPage = useCallback(
    async (page: Omit<FacebookPage, 'id' | 'syncStatus' | 'lastSyncedAt'>) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await addFacebookPageDb(page);
        await refreshWorkspace();
        toast(`Page "${page.pageName}" registered (pending Meta Graph API OAuth).`, 'info');
      } catch (err) {
        toast('Could not add page.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const assignFacebookPage = useCallback(
    async (pageDocId: string, memberId: string | null) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await assignFacebookPageDb(pageDocId, memberId);
        await refreshWorkspace();
        toast('Page assignment updated.', 'success');
      } catch (err) {
        toast('Could not assign page.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  const removeFacebookPage = useCallback(
    async (pageDocId: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      try {
        await removeFacebookPageDb(pageDocId);
        await refreshWorkspace();
        toast('Page removed from workspace.', 'info');
      } catch (err) {
        toast('Could not remove page.', 'error', err instanceof Error ? err.message : undefined);
      }
    },
    [currentUser, refreshWorkspace, toast]
  );

  return (
    <AppContext.Provider
      value={{
        data,
        currentUser,
        route,
        authLoading,
        dataLoading,
        dataError,
        supabaseConfigured: isSupabaseConfigured,
        isRecoveryMode,
        selectedReportId,
        selectedReportDate,
        selectedMemberId,
        toasts,
        sidebarCollapsed,
        setSidebarCollapsed,
        navigate,
        toast,
        dismissToast,
        refreshWorkspace,
        profilesById,
        visibleReports,
        visiblePortfolio,
        visibleNotifications,
        unreadNotificationCount,
        getReportById,
        getReportByDate,
        getRevisionsForReport,
        login,
        registerMember,
        resendSignupConfirmation,
        logout,
        requestPasswordReset,
        completePasswordUpdate,
        updateOwnProfile,
        uploadAvatarPhoto,
        changeOwnPassword,
        uploadProofFile,
        getSignedUrl,
        saveReport,
        saveReportPng,
        reviewReport,
        inviteMember,
        setMemberStatus,
        updateMemberDetailsAdmin,
        saveDailyTarget,
        saveAllDailyTargets,
        saveScoringWeights,
        savePortfolioItem,
        deletePortfolioItem,
        markNotificationRead,
        markAllNotificationsRead,
        saveAnnouncement,
        deleteAnnouncement,
        updateSettings,
        uploadBrandLogo,
        addFacebookPage,
        assignFacebookPage,
        removeFacebookPage,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
