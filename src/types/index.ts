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

export const ACTIVITY_GROUPS: ActivityGroup[] = ['Video', 'Posts', 'Sharing', 'Engagement', 'Design'];

export type ReportCounts = Record<ActivityKey, number>;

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
  activityType: ActivityKey;
  targetCount: number;
  effectiveDate: string;
}

export interface ScoringWeight {
  activityType: ActivityKey;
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
  | 'team';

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
  entityType: 'report' | 'member' | 'target' | 'weights' | 'portfolio' | 'settings' | 'facebook';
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
  timezone: string;
  maxImageMb: number;
  maxVideoMb: number;
  allowEditWhileSubmitted: boolean;
  maxBackdateDays: number;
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
  // Shared
  | 'report-details'
  | 'profile-settings';

export function createEmptyCounts(): ReportCounts {
  return {
    videosEdited: 0,
    reelsCreated: 0,
    videosUploaded: 0,
    textPosts: 0,
    imagePosts: 0,
    scheduledPosts: 0,
    groupShares: 0,
    pageShares: 0,
    storyShares: 0,
    commentsReplied: 0,
    messagesReplied: 0,
    thumbnailsDesigned: 0,
  };
}

export function formatMemberCode(memberNo: number): string {
  return `IF-${String(memberNo).padStart(3, '0')}`;
}
