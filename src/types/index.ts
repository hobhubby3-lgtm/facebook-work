export type UserRole = 'admin' | 'member';
export type UserStatus = 'active' | 'inactive';

export type ReportStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'changes_requested';

export type ActivityKey =
  | 'videosEdited'
  | 'reelsCreated'
  | 'videosUploaded'
  | 'textPosts'
  | 'imagePosts'
  | 'scheduledPosts'
  | 'groupShares'
  | 'pageShares'
  | 'storyShares'
  | 'commentsReplied'
  | 'messagesReplied'
  | 'thumbnailsDesigned';

export type ActivityGroup = 'Video' | 'Posts' | 'Sharing' | 'Engagement' | 'Design';

export interface ActivityMeta {
  key: ActivityKey;
  label: string;
  shortLabel: string;
  group: ActivityGroup;
  defaultTarget: number;
  defaultWeight: number;
}

export const ACTIVITY_METADATA: ActivityMeta[] = [
  { key: 'videosEdited', label: 'Videos Edited', shortLabel: 'Videos Edited', group: 'Video', defaultTarget: 2, defaultWeight: 10 },
  { key: 'reelsCreated', label: 'Reels Created', shortLabel: 'Reels Created', group: 'Video', defaultTarget: 3, defaultWeight: 8 },
  { key: 'videosUploaded', label: 'Videos Uploaded', shortLabel: 'Uploads', group: 'Video', defaultTarget: 3, defaultWeight: 4 },
  { key: 'textPosts', label: 'Text Posts', shortLabel: 'Text Posts', group: 'Posts', defaultTarget: 3, defaultWeight: 3 },
  { key: 'imagePosts', label: 'Image Posts', shortLabel: 'Image Posts', group: 'Posts', defaultTarget: 4, defaultWeight: 5 },
  { key: 'scheduledPosts', label: 'Scheduled Posts', shortLabel: 'Scheduled', group: 'Posts', defaultTarget: 3, defaultWeight: 2 },
  { key: 'groupShares', label: 'Group Shares', shortLabel: 'Group Shares', group: 'Sharing', defaultTarget: 15, defaultWeight: 1 },
  { key: 'pageShares', label: 'Page Shares', shortLabel: 'Page Shares', group: 'Sharing', defaultTarget: 8, defaultWeight: 1.5 },
  { key: 'storyShares', label: 'Story Shares', shortLabel: 'Story Shares', group: 'Sharing', defaultTarget: 5, defaultWeight: 1 },
  { key: 'commentsReplied', label: 'Comments Replied', shortLabel: 'Comments', group: 'Engagement', defaultTarget: 25, defaultWeight: 0.5 },
  { key: 'messagesReplied', label: 'Messages Replied', shortLabel: 'Messages', group: 'Engagement', defaultTarget: 15, defaultWeight: 0.8 },
  { key: 'thumbnailsDesigned', label: 'Thumbnails & Designs', shortLabel: 'Designs', group: 'Design', defaultTarget: 4, defaultWeight: 6 },
];

export interface ReportFormField {
  key: string;
  label: string;
  shortLabel: string;
  group: ActivityGroup;
  defaultTarget: number;
  defaultWeight: number;
  hidden?: boolean;
  isCustom?: boolean;
}

export const ACTIVITY_GROUPS: ActivityGroup[] = ['Video', 'Posts', 'Sharing', 'Engagement', 'Design'];

export type ReportCounts = Record<string, number>;

export interface Profile {
  id: string;
  memberNo: number;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  title: string;
  phone: string;
  profilePhotoPath: string | null;
  profilePhoto: string | null;
  mustSetPassword: boolean;
  createdAt: string;
}

export interface ReportAttachment {
  id: string;
  reportId: string;
  kind: 'image' | 'video' | 'link';
  name: string;
  filePath: string | null;
  url: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface ReportRevision {
  id: string;
  reportId: string;
  actorId: string;
  actorName: string;
  action: string;
  oldStatus: ReportStatus;
  newStatus: ReportStatus;
  oldCounts: ReportCounts;
  oldWorkingHours: number;
  oldDescription: string;
  createdAt: string;
}

export interface DailyReport {
  id: string;
  reportCode: string;
  memberId: string;
  reportDate: string; // YYYY-MM-DD in Asia/Karachi
  status: ReportStatus;
  counts: ReportCounts;
  workingHours: number;
  breakMinutes: number;
  workDescription: string;
  otherTasks: string;
  challenges: string;
  nextDayPlan: string;
  notes: string;
  feedback: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  targetCompletion: number; // 0-100+ percentage
  pngPath: string | null;
  pngGeneratedAt: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  attachments: ReportAttachment[];
}

export interface DailyTarget {
  id: string;
  memberId: string;
  activityType: string;
  targetCount: number;
  effectiveDate: string;
}

export interface ScoringWeight {
  activityType: string;
  weight: number;
}

export type PortfolioStatus = 'draft' | 'published' | 'featured';

export interface PortfolioItem {
  id: string;
  memberId: string;
  projectName: string;
  description: string;
  category: string;
  thumbnailUrl: string;
  videoUrl: string;
  postUrl: string;
  imageUrls: string[];
  completionDate: string;
  skills: string[];
  status: PortfolioStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type NotificationCategory =
  | 'submission'
  | 'review'
  | 'feedback'
  | 'target'
  | 'proof'
  | 'team'
  | 'announcement';

export type AnnouncementPriority = 'normal' | 'important' | 'urgent';
export type AnnouncementAudience = 'all' | 'members' | 'admins';

export interface Announcement {
  id: string;
  title: string;
  message: string;
  priority: AnnouncementPriority;
  targetAudience: AnnouncementAudience;
  isPinned: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  relatedRoute?: AppRoute;
  relatedId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType:
    | 'report'
    | 'member'
    | 'target'
    | 'weights'
    | 'weight'
    | 'portfolio'
    | 'settings'
    | 'facebook'
    | 'announcement';
  entityId: string;
  details: string;
  createdAt: string;
}

export interface FacebookPage {
  id: string;
  pageId: string;
  pageName: string;
  category: string;
  assignedMemberId: string | null;
  syncStatus: 'disconnected' | 'pending_approval' | 'error';
  lastSyncedAt: string | null;
}

export interface WorkspaceSettings {
  organizationName: string;
  tagline: string;
  logoUrl: string;
  logoPath: string | null;
  timezone: string;
  maxImageMb: number;
  maxVideoMb: number;
  allowEditWhileSubmitted: boolean;
  maxBackdateDays: number;
  reportFormFields: ReportFormField[];
  metaAppConnected: boolean;
}

export interface WorkspaceData {
  version: number;
  profiles: Profile[];
  reports: DailyReport[];
  revisions: ReportRevision[];
  targets: DailyTarget[];
  weights: ScoringWeight[];
  portfolio: PortfolioItem[];
  notifications: AppNotification[];
  announcements: Announcement[];
  auditLogs: AuditLog[];
  facebookPages: FacebookPage[];
  settings: WorkspaceSettings;
}

export type AuthRoute = 'login' | 'signup' | 'forgot-password' | 'set-password';

export type AppRoute =
  | 'home'
  | AuthRoute
  // Member
  | 'member-dashboard'
  | 'daily-report'
  | 'report-preview'
  | 'previous-reports'
  | 'my-downloads'
  | 'my-portfolio'
  | 'my-performance'
  | 'member-notifications'
  // Admin
  | 'admin-dashboard'
  | 'admin-reports'
  | 'report-review'
  | 'team-members'
  | 'member-details'
  | 'daily-targets'
  | 'performance-analytics'
  | 'leaderboard'
  | 'portfolio-management'
  | 'exports'
  | 'facebook-integration'
  | 'admin-notifications'
  | 'settings'
  | 'audit-log'
  // Shared
  | 'report-details'
  | 'profile-settings';

export function getDefaultReportFields(): ReportFormField[] {
  return ACTIVITY_METADATA.map((m) => ({
    key: m.key,
    label: m.label,
    shortLabel: m.shortLabel,
    group: m.group,
    defaultTarget: m.defaultTarget,
    defaultWeight: m.defaultWeight,
    hidden: false,
    isCustom: false,
  }));
}

/**
 * Merges configured reportFormFields from workspace settings with built-in defaults
 * so existing built-in fields are always present (can be renamed or hidden) and custom
 * fields are preserved cleanly.
 */
export function getEffectiveReportFields(
  settings?: Pick<WorkspaceSettings, 'reportFormFields'> | null
): ReportFormField[] {
  const configured = settings?.reportFormFields;
  if (!Array.isArray(configured) || configured.length === 0) {
    return getDefaultReportFields();
  }
  const byKey = new Map<string, ReportFormField>();
  for (const f of configured) {
    if (f && typeof f.key === 'string' && /^[a-zA-Z0-9_]+$/.test(f.key)) {
      byKey.set(f.key, {
        key: f.key,
        label: String(f.label || f.key),
        shortLabel: String(f.shortLabel || f.label || f.key),
        group: ACTIVITY_GROUPS.includes(f.group) ? f.group : 'Posts',
        defaultTarget: Number.isFinite(Number(f.defaultTarget)) ? Math.max(0, Number(f.defaultTarget)) : 0,
        defaultWeight: Number.isFinite(Number(f.defaultWeight)) ? Math.max(0, Number(f.defaultWeight)) : 1,
        hidden: Boolean(f.hidden),
        isCustom: Boolean(f.isCustom),
      });
    }
  }
  const merged: ReportFormField[] = [];
  for (const base of ACTIVITY_METADATA) {
    const ov = byKey.get(base.key);
    if (ov) {
      merged.push({ ...ov, isCustom: false });
      byKey.delete(base.key);
    } else {
      merged.push({
        key: base.key,
        label: base.label,
        shortLabel: base.shortLabel,
        group: base.group,
        defaultTarget: base.defaultTarget,
        defaultWeight: base.defaultWeight,
        hidden: false,
        isCustom: false,
      });
    }
  }
  for (const custom of byKey.values()) {
    merged.push({ ...custom, isCustom: true });
  }
  return merged;
}

export function createEmptyCounts(fields?: ReportFormField[]): ReportCounts {
  const list = fields ?? ACTIVITY_METADATA;
  const counts: ReportCounts = {};
  for (const f of list) {
    counts[f.key] = 0;
  }
  return counts;
}

export function formatMemberCode(memberNo: number): string {
  return `IF-${String(memberNo).padStart(3, '0')}`;
}
