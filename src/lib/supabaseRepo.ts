import {
  ACTIVITY_METADATA,
  createEmptyCounts,
  getDefaultReportFields,
  type Announcement,
  type AnnouncementAudience,
  type AnnouncementPriority,
  type AppNotification,
  type AuditLog,
  type DailyReport,
  type DailyTarget,
  type FacebookPage,
  type NotificationCategory,
  type PortfolioItem,
  type Profile,
  type ReportAttachment,
  type ReportCounts,
  type ReportFormField,
  type ReportRevision,
  type ReportStatus,
  type ScoringWeight,
  type UserRole,
  type UserStatus,
  type WorkspaceData,
  type WorkspaceSettings,
} from '../types';
import { supabase } from './supabase';

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  organizationName: 'INSPIRE FACEBOOK',
  tagline: 'CREATE • TRACK • GROW',
  logoUrl: '',
  logoPath: null,
  timezone: 'Asia/Karachi',
  maxImageMb: 5,
  maxVideoMb: 50,
  allowEditWhileSubmitted: true,
  maxBackdateDays: 0,
  reportFormFields: getDefaultReportFields(),
  metaAppConnected: false,
};

export const DEFAULT_SCORING_WEIGHTS: ScoringWeight[] = ACTIVITY_METADATA.map((m) => ({
  activityType: m.key,
  weight: m.defaultWeight,
}));

export function createEmptyWorkspaceData(): WorkspaceData {
  return {
    version: 3,
    profiles: [],
    reports: [],
    revisions: [],
    targets: [],
    weights: [...DEFAULT_SCORING_WEIGHTS],
    portfolio: [],
    notifications: [],
    announcements: [],
    auditLogs: [],
    facebookPages: [],
    settings: { ...DEFAULT_WORKSPACE_SETTINGS, reportFormFields: getDefaultReportFields() },
  };
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

function mapCounts(raw: unknown): ReportCounts {
  const counts = createEmptyCounts();
  if (!raw || typeof raw !== 'object') return counts;
  const record = raw as Record<string, unknown>;
  for (const [key, rawVal] of Object.entries(record)) {
    if (/^[a-zA-Z0-9_]+$/.test(key)) {
      const val = Number(rawVal);
      counts[key] = Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
    }
  }
  return counts;
}

function mapProfile(row: Record<string, unknown>, signedAvatarUrl: string | null = null): Profile {
  return {
    id: String(row.id),
    memberNo: Number(row.member_no || 0),
    fullName: String(row.full_name || ''),
    email: String(row.email || ''),
    role: row.role === 'admin' ? 'admin' : 'member',
    status: row.status === 'inactive' ? 'inactive' : 'active',
    title: String(row.title || ''),
    phone: String(row.phone || ''),
    profilePhotoPath: row.profile_photo_path ? String(row.profile_photo_path) : null,
    profilePhoto: signedAvatarUrl,
    mustSetPassword: Boolean(row.must_set_password),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapAttachment(row: Record<string, unknown>): ReportAttachment {
  const kind = row.kind === 'image' || row.kind === 'video' ? row.kind : 'link';
  return {
    id: String(row.id),
    reportId: String(row.report_id),
    kind,
    name: String(row.original_filename || 'Proof'),
    filePath: row.file_path ? String(row.file_path) : null,
    url: String(row.url || ''),
    mimeType: String(row.file_type || ''),
    sizeBytes: Number(row.size_bytes || 0),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapReport(row: Record<string, unknown>, attachments: ReportAttachment[]): DailyReport {
  return {
    id: String(row.id),
    reportCode: String(row.report_code || ''),
    memberId: String(row.member_id),
    reportDate: String(row.report_date),
    status: (row.status as ReportStatus) || 'draft',
    counts: mapCounts(row.counts),
    workingHours: Number(row.working_hours || 0),
    breakMinutes: Number(row.break_minutes || 0),
    workDescription: String(row.work_description || ''),
    otherTasks: String(row.other_tasks || ''),
    challenges: String(row.challenges || ''),
    nextDayPlan: String(row.next_day_plan || ''),
    notes: String(row.notes || ''),
    feedback: row.feedback ? String(row.feedback) : null,
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    targetCompletion: Number(row.target_completion || 0),
    pngPath: row.png_path ? String(row.png_path) : null,
    pngGeneratedAt: row.png_generated_at ? String(row.png_generated_at) : null,
    submittedAt: row.submitted_at ? String(row.submitted_at) : null,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
    attachments,
  };
}

function mapRevision(row: Record<string, unknown>): ReportRevision {
  const oldData = (row.old_data && typeof row.old_data === 'object' ? row.old_data : {}) as Record<string, unknown>;
  return {
    id: String(row.id),
    reportId: String(row.report_id),
    actorId: String(row.actor_id || ''),
    actorName: String(row.actor_name || 'User'),
    action: String(row.action || 'Updated report'),
    oldStatus: (oldData.status as ReportStatus) || 'draft',
    newStatus: (row.new_status as ReportStatus) || 'draft',
    oldCounts: mapCounts(oldData.counts),
    oldWorkingHours: Number(oldData.working_hours || 0),
    oldDescription: String(oldData.work_description || ''),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapTarget(row: Record<string, unknown>): DailyTarget {
  return {
    id: String(row.id),
    memberId: String(row.member_id),
    activityType: String(row.activity_type),
    targetCount: Number(row.target_count || 0),
    effectiveDate: String(row.effective_date),
  };
}

function mapWeight(row: Record<string, unknown>): ScoringWeight {
  return {
    activityType: String(row.activity_type),
    weight: Number(row.weight || 0),
  };
}

function mapPortfolio(row: Record<string, unknown>): PortfolioItem {
  return {
    id: String(row.id),
    memberId: String(row.member_id),
    projectName: String(row.project_name || ''),
    description: String(row.description || ''),
    category: String(row.category || 'Video & Reels'),
    thumbnailUrl: String(row.thumbnail_path || ''),
    videoUrl: String(row.video_url || ''),
    postUrl: String(row.post_url || ''),
    imageUrls: Array.isArray(row.image_paths) ? row.image_paths.map(String) : [],
    completionDate: String(row.completion_date || ''),
    skills: Array.isArray(row.skills) ? row.skills.map(String) : [],
    status:
      row.status === 'featured' || row.status === 'draft' ? row.status : 'published',
    sortOrder: Number(row.sort_order || 0),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapNotification(row: Record<string, unknown>): AppNotification {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title || ''),
    message: String(row.message || ''),
    category: (row.category as NotificationCategory) || 'review',
    relatedRoute: row.related_route ? (String(row.related_route) as AppNotification['relatedRoute']) : undefined,
    relatedId: row.related_id ? String(row.related_id) : undefined,
    isRead: Boolean(row.is_read),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapAuditLog(row: Record<string, unknown>): AuditLog {
  return {
    id: String(row.id),
    actorId: String(row.actor_id || ''),
    actorName: String(row.actor_name || 'System'),
    action: String(row.action || ''),
    entityType: (row.entity_type as AuditLog['entityType']) || 'report',
    entityId: String(row.entity_id || ''),
    details: String(row.details || ''),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapFacebookPage(row: Record<string, unknown>): FacebookPage {
  return {
    id: String(row.id),
    pageId: String(row.page_id || ''),
    pageName: String(row.page_name || ''),
    category: String(row.category || 'Media / Content'),
    assignedMemberId: row.assigned_member_id ? String(row.assigned_member_id) : null,
    syncStatus:
      row.sync_status === 'disconnected' || row.sync_status === 'error'
        ? row.sync_status
        : 'pending_approval',
    lastSyncedAt: row.last_synced_at ? String(row.last_synced_at) : null,
  };
}

function mapAnnouncement(row: Record<string, unknown>): Announcement {
  const pri = row.priority === 'urgent' || row.priority === 'important' ? row.priority : 'normal';
  const aud = row.target_audience === 'members' || row.target_audience === 'admins' ? row.target_audience : 'all';
  return {
    id: String(row.id),
    title: String(row.title || ''),
    message: String(row.message || ''),
    priority: pri,
    targetAudience: aud,
    isPinned: Boolean(row.is_pinned),
    createdBy: row.created_by ? String(row.created_by) : null,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapSettings(row: Record<string, unknown> | null): WorkspaceSettings {
  if (!row) return { ...DEFAULT_WORKSPACE_SETTINGS, reportFormFields: getDefaultReportFields() };
  const rawFields = Array.isArray(row.report_form_fields) ? (row.report_form_fields as ReportFormField[]) : [];
  return {
    organizationName: String(row.organization_name || DEFAULT_WORKSPACE_SETTINGS.organizationName),
    tagline: String(row.tagline || DEFAULT_WORKSPACE_SETTINGS.tagline),
    logoUrl: String(row.logo_url || ''),
    logoPath: row.logo_path ? String(row.logo_path) : null,
    timezone: String(row.timezone || DEFAULT_WORKSPACE_SETTINGS.timezone),
    maxImageMb: Number(row.max_image_mb ?? DEFAULT_WORKSPACE_SETTINGS.maxImageMb),
    maxVideoMb: Number(row.max_video_mb ?? DEFAULT_WORKSPACE_SETTINGS.maxVideoMb),
    allowEditWhileSubmitted: Boolean(row.allow_edit_while_submitted ?? true),
    maxBackdateDays: Number(row.max_backdate_days ?? 0),
    reportFormFields: rawFields.length > 0 ? rawFields : getDefaultReportFields(),
    metaAppConnected: Boolean(row.meta_app_connected ?? false),
  };
}

export async function getSignedStorageUrl(
  bucket: 'reports' | 'proofs' | 'avatars',
  path: string,
  expiresInSeconds = 3600
): Promise<string | null> {
  const client = requireClient();
  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function fetchOwnProfile(userId: string): Promise<Profile | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('profiles')
    .select('id, member_no, full_name, email, role, status, title, phone, profile_photo_path, must_set_password, created_at')
    .eq('id', userId)
    .single();
  if (error || !data) return null;
  const avatarUrl = data.profile_photo_path
    ? await getSignedStorageUrl('avatars', String(data.profile_photo_path))
    : null;
  return mapProfile(data as Record<string, unknown>, avatarUrl);
}

/**
 * Loads all records visible to the signed-in user under PostgreSQL RLS.
 */
export async function fetchWorkspaceForUser(user: Profile): Promise<WorkspaceData> {
  const client = requireClient();
  const isAdmin = user.role === 'admin';

  const [
    profilesRes,
    reportsRes,
    attachmentsRes,
    revisionsRes,
    targetsRes,
    weightsRes,
    portfolioRes,
    notificationsRes,
    announcementsRes,
    settingsRes,
    fbPagesRes,
    auditRes,
  ] = await Promise.all([
    client
      .from('profiles')
      .select('id, member_no, full_name, email, role, status, title, phone, profile_photo_path, must_set_password, created_at')
      .order('member_no', { ascending: true }),
    client
      .from('daily_reports')
      .select('*')
      .order('report_date', { ascending: false })
      .limit(500),
    client
      .from('report_attachments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1000),
    client
      .from('report_revisions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500),
    client.from('daily_targets').select('*').order('effective_date', { ascending: false }),
    client.from('scoring_weights').select('*'),
    client.from('portfolio_items').select('*').order('sort_order', { ascending: true }),
    client
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200),
    client
      .from('announcements')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100),
    client.from('workspace_settings').select('*').eq('id', 1).maybeSingle(),
    client.from('connected_facebook_pages').select('*').order('created_at', { ascending: false }),
    isAdmin
      ? client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(500)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const rawProfiles = (profilesRes.data || []) as Record<string, unknown>[];
  const avatarUrls = await Promise.all(
    rawProfiles.map((p) =>
      p.profile_photo_path
        ? getSignedStorageUrl('avatars', String(p.profile_photo_path)).catch(() => null)
        : Promise.resolve(null)
    )
  );
  const profiles = rawProfiles.map((row, idx) => mapProfile(row, avatarUrls[idx]));

  const rawAttachments = (attachmentsRes.data || []) as Record<string, unknown>[];
  const attachmentsByReport: Record<string, ReportAttachment[]> = {};
  for (const row of rawAttachments) {
    const att = mapAttachment(row);
    if (!attachmentsByReport[att.reportId]) attachmentsByReport[att.reportId] = [];
    attachmentsByReport[att.reportId].push(att);
  }

  const reports = ((reportsRes.data || []) as Record<string, unknown>[]).map((row) =>
    mapReport(row, attachmentsByReport[String(row.id)] || [])
  );

  const weightsRows = (weightsRes.data || []) as Record<string, unknown>[];
  const weights = weightsRows.length > 0 ? weightsRows.map(mapWeight) : [...DEFAULT_SCORING_WEIGHTS];

  return {
    version: 3,
    profiles,
    reports,
    revisions: ((revisionsRes.data || []) as Record<string, unknown>[]).map(mapRevision),
    targets: ((targetsRes.data || []) as Record<string, unknown>[]).map(mapTarget),
    weights,
    portfolio: ((portfolioRes.data || []) as Record<string, unknown>[]).map(mapPortfolio),
    notifications: ((notificationsRes.data || []) as Record<string, unknown>[]).map(mapNotification),
    announcements: ((announcementsRes.data || []) as Record<string, unknown>[]).map(mapAnnouncement),
    auditLogs: ((auditRes.data || []) as Record<string, unknown>[]).map(mapAuditLog),
    facebookPages: ((fbPagesRes.data || []) as Record<string, unknown>[]).map(mapFacebookPage),
    settings: mapSettings((settingsRes.data || null) as Record<string, unknown> | null),
  };
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'file';
}

export async function uploadProofFileToStorage(
  userId: string,
  reportDate: string,
  file: File
): Promise<{ filePath: string; signedUrl: string | null }> {
  const client = requireClient();
  const safeName = `${Date.now()}-${sanitizeFilename(file.name)}`;
  const filePath = `${userId}/${reportDate}/${safeName}`;

  const { error } = await client.storage.from('proofs').upload(filePath, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const signedUrl = await getSignedStorageUrl('proofs', filePath);
  return { filePath, signedUrl };
}

export async function uploadAvatarFileToStorage(
  userId: string,
  file: File
): Promise<{ filePath: string; signedUrl: string | null }> {
  const client = requireClient();
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${userId}/avatar.${ext}`;

  const { error } = await client.storage.from('avatars').upload(filePath, file, {
    contentType: file.type,
    upsert: true,
  });
  if (error) throw new Error(error.message);

  const signedUrl = await getSignedStorageUrl('avatars', filePath);
  return { filePath, signedUrl };
}

export async function uploadBrandLogoToStorage(
  file: File
): Promise<{ filePath: string; publicUrl: string }> {
  const client = requireClient();
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `workspace-logo-${Date.now()}.${ext}`;
  const { error } = await client.storage.from('brand').upload(filePath, file, {
    contentType: file.type,
    upsert: true,
  });
  if (error) throw new Error(error.message);
  const { data } = client.storage.from('brand').getPublicUrl(filePath);
  return { filePath, publicUrl: data.publicUrl };
}

export async function uploadReportPngToStorage(
  reportId: string,
  memberId: string,
  reportCode: string,
  dataUrl: string
): Promise<{ pngPath: string; pngGeneratedAt: string }> {
  const client = requireClient();
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const safeCode = sanitizeFilename(reportCode || reportId);
  const pngPath = `${memberId}/${safeCode}.png`;

  const { error: uploadError } = await client.storage.from('reports').upload(pngPath, blob, {
    contentType: 'image/png',
    upsert: true,
  });
  if (uploadError) throw new Error(uploadError.message);

  const pngGeneratedAt = new Date().toISOString();
  const { error: dbError } = await client
    .from('daily_reports')
    .update({ png_path: pngPath, png_generated_at: pngGeneratedAt })
    .eq('id', reportId);

  if (dbError) {
    // Keep uploaded PNG path even if locked report row rejects member update
    console.warn('Could not persist png_path on locked report:', dbError.message);
  }

  return { pngPath, pngGeneratedAt };
}

export async function upsertDailyReportRow(input: {
  reportId?: string;
  memberId: string;
  reportCode: string;
  reportDate: string;
  status: ReportStatus;
  counts: ReportCounts;
  workingHours: number;
  breakMinutes: number;
  workDescription: string;
  otherTasks: string;
  challenges: string;
  nextDayPlan: string;
  notes: string;
  targetCompletion: number;
}): Promise<DailyReport> {
  const client = requireClient();
  const rowPayload = {
    report_code: input.reportCode,
    status: input.status,
    counts: input.counts,
    working_hours: input.workingHours,
    break_minutes: input.breakMinutes,
    work_description: input.workDescription.trim(),
    other_tasks: input.otherTasks.trim(),
    challenges: input.challenges.trim(),
    next_day_plan: input.nextDayPlan.trim(),
    notes: input.notes.trim(),
    target_completion: input.targetCompletion,
  };

  if (input.reportId) {
    const { data, error } = await client
      .from('daily_reports')
      .update(rowPayload)
      .eq('id', input.reportId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Could not update report.');
    return mapReport(data as Record<string, unknown>, []);
  }

  const { data, error } = await client
    .from('daily_reports')
    .insert({
      ...rowPayload,
      member_id: input.memberId,
      report_date: input.reportDate,
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Could not create report.');
  return mapReport(data as Record<string, unknown>, []);
}

export async function syncReportAttachments(
  reportId: string,
  attachments: ReportAttachment[]
): Promise<ReportAttachment[]> {
  const client = requireClient();
  const { data: existingRows } = await client
    .from('report_attachments')
    .select('id')
    .eq('report_id', reportId);

  const existingIds = new Set((existingRows || []).map((r) => String(r.id)));
  const keepIds = new Set(attachments.filter((a) => existingIds.has(a.id)).map((a) => a.id));

  const toDelete = [...existingIds].filter((id) => !keepIds.has(id));
  if (toDelete.length > 0) {
    await client.from('report_attachments').delete().in('id', toDelete);
  }

  const toInsert = attachments.filter((a) => !existingIds.has(a.id));
  if (toInsert.length > 0) {
    const { error } = await client.from('report_attachments').insert(
      toInsert.map((a) => ({
        report_id: reportId,
        kind: a.kind,
        file_path: a.filePath,
        url: a.kind === 'link' ? a.url : '',
        file_type: a.mimeType,
        original_filename: a.name,
        size_bytes: a.sizeBytes,
      }))
    );
    if (error) throw new Error(error.message);
  }

  const { data: fresh } = await client
    .from('report_attachments')
    .select('*')
    .eq('report_id', reportId)
    .order('created_at', { ascending: false });

  return ((fresh || []) as Record<string, unknown>[]).map(mapAttachment);
}

export async function reviewDailyReportDb(input: {
  reportId: string;
  adminId: string;
  adminName: string;
  reportCode: string;
  nextStatus: ReportStatus;
  feedback: string;
}): Promise<void> {
  const client = requireClient();
  const updates: Record<string, unknown> = { status: input.nextStatus };
  if (input.feedback.trim()) {
    updates.feedback = input.feedback.trim();
  }

  const { error } = await client
    .from('daily_reports')
    .update(updates)
    .eq('id', input.reportId);
  if (error) throw new Error(error.message);

  if (input.nextStatus === 'under_review' || input.nextStatus === 'approved' || input.nextStatus === 'changes_requested') {
    await client.from('report_reviews').insert({
      report_id: input.reportId,
      admin_id: input.adminId,
      status: input.nextStatus,
      feedback: input.feedback.trim(),
    });
  }
}

export async function updateOwnProfileDb(
  userId: string,
  updates: { fullName: string; title: string; phone: string; profilePhotoPath: string | null }
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('profiles')
    .update({
      full_name: updates.fullName.trim(),
      title: updates.title.trim(),
      phone: updates.phone.trim(),
      profile_photo_path: updates.profilePhotoPath,
    })
    .eq('id', userId);
  if (error) throw new Error(error.message);
}

export async function updateMemberDetailsAdminDb(
  memberId: string,
  updates: { fullName: string; title: string; phone: string; role?: UserRole }
): Promise<void> {
  const client = requireClient();
  const payload: Record<string, unknown> = {
    full_name: updates.fullName.trim(),
    title: updates.title.trim(),
    phone: updates.phone.trim(),
  };
  if (updates.role === 'admin' || updates.role === 'member') {
    payload.role = updates.role;
  }
  const { error } = await client.from('profiles').update(payload).eq('id', memberId);
  if (error) throw new Error(error.message);
}

export async function upsertDailyTargetDb(
  _adminId: string,
  _adminName: string,
  memberId: string,
  activityType: string,
  targetCount: number,
  effectiveDate: string
): Promise<void> {
  const client = requireClient();
  const safeCount = Math.max(0, Math.floor(targetCount));
  const { error } = await client.from('daily_targets').upsert(
    {
      member_id: memberId,
      activity_type: activityType,
      target_count: safeCount,
      effective_date: effectiveDate,
    },
    { onConflict: 'member_id,activity_type,effective_date' }
  );
  if (error) throw new Error(error.message);

  await client.from('notifications').insert({
    user_id: memberId,
    title: 'Daily target updated',
    message: `Your daily target for ${activityType} is now ${safeCount} effective ${effectiveDate}.`,
    category: 'target',
    related_route: 'daily-report',
  });
}

export async function saveAllDailyTargetsDb(
  memberId: string,
  targets: Array<{ activityType: string; targetCount: number }>,
  effectiveDate: string
): Promise<void> {
  const client = requireClient();
  const rows = targets.map((t) => ({
    member_id: memberId,
    activity_type: t.activityType,
    target_count: Math.max(0, Math.floor(t.targetCount)),
    effective_date: effectiveDate,
  }));
  const { error } = await client
    .from('daily_targets')
    .upsert(rows, { onConflict: 'member_id,activity_type,effective_date' });
  if (error) throw new Error(error.message);

  await client.from('notifications').insert({
    user_id: memberId,
    title: 'Daily targets updated',
    message: `Your daily targets were updated effective ${effectiveDate}.`,
    category: 'target',
    related_route: 'daily-report',
  });
}

export async function saveScoringWeightsDb(
  _adminId: string,
  _adminName: string,
  weights: ScoringWeight[]
): Promise<void> {
  const client = requireClient();
  const rows = weights.map((w) => ({
    activity_type: w.activityType,
    weight: Math.max(0, w.weight),
    updated_at: new Date().toISOString(),
  }));
  const { error } = await client
    .from('scoring_weights')
    .upsert(rows, { onConflict: 'activity_type' });
  if (error) throw new Error(error.message);
}

export async function upsertPortfolioItemDb(
  memberId: string,
  item: Omit<PortfolioItem, 'id' | 'memberId' | 'createdAt' | 'updatedAt' | 'sortOrder'> & { id?: string }
): Promise<void> {
  const client = requireClient();
  const payload = {
    project_name: item.projectName.trim(),
    description: item.description.trim(),
    category: item.category.trim(),
    thumbnail_path: item.thumbnailUrl.trim(),
    video_url: item.videoUrl.trim(),
    post_url: item.postUrl.trim(),
    image_paths: item.imageUrls,
    completion_date: item.completionDate,
    skills: item.skills,
    status: item.status,
    updated_at: new Date().toISOString(),
  };

  if (item.id) {
    const { error } = await client.from('portfolio_items').update(payload).eq('id', item.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await client
      .from('portfolio_items')
      .insert({ ...payload, member_id: memberId });
    if (error) throw new Error(error.message);
  }
}

export async function deletePortfolioItemDb(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('portfolio_items').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function markNotificationReadDb(id: string): Promise<void> {
  const client = requireClient();
  await client.from('notifications').update({ is_read: true }).eq('id', id);
}

export async function markAllNotificationsReadDb(userId: string): Promise<void> {
  const client = requireClient();
  await client.from('notifications').update({ is_read: true }).eq('user_id', userId);
}

export async function upsertAnnouncementDb(
  adminId: string,
  input: {
    id?: string;
    title: string;
    message: string;
    priority: AnnouncementPriority;
    targetAudience: AnnouncementAudience;
    isPinned: boolean;
  }
): Promise<void> {
  const client = requireClient();
  const payload = {
    title: input.title.trim(),
    message: input.message.trim(),
    priority: input.priority,
    target_audience: input.targetAudience,
    is_pinned: input.isPinned,
    updated_at: new Date().toISOString(),
  };
  if (input.id) {
    const { error } = await client.from('announcements').update(payload).eq('id', input.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await client
      .from('announcements')
      .insert({ ...payload, created_by: adminId });
    if (error) throw new Error(error.message);
  }
}

export async function deleteAnnouncementDb(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('announcements').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateWorkspaceSettingsDb(
  _adminId: string,
  _adminName: string,
  updates: Partial<WorkspaceSettings>
): Promise<void> {
  const client = requireClient();
  const payload: Record<string, unknown> = { id: 1, updated_at: new Date().toISOString() };
  if (updates.organizationName !== undefined) payload.organization_name = updates.organizationName.trim();
  if (updates.tagline !== undefined) payload.tagline = updates.tagline.trim();
  if (updates.logoUrl !== undefined) payload.logo_url = updates.logoUrl.trim();
  if (updates.logoPath !== undefined) payload.logo_path = updates.logoPath;
  if (updates.timezone !== undefined) payload.timezone = updates.timezone;
  if (updates.maxImageMb !== undefined) payload.max_image_mb = updates.maxImageMb;
  if (updates.maxVideoMb !== undefined) payload.max_video_mb = updates.maxVideoMb;
  if (updates.allowEditWhileSubmitted !== undefined)
    payload.allow_edit_while_submitted = updates.allowEditWhileSubmitted;
  if (updates.maxBackdateDays !== undefined) payload.max_backdate_days = updates.maxBackdateDays;
  if (updates.reportFormFields !== undefined) payload.report_form_fields = updates.reportFormFields;
  if (updates.metaAppConnected !== undefined) payload.meta_app_connected = updates.metaAppConnected;

  const { error } = await client.from('workspace_settings').upsert(payload, { onConflict: 'id' });
  if (error) throw new Error(error.message);
}

export async function addFacebookPageDb(
  page: Omit<FacebookPage, 'id' | 'syncStatus' | 'lastSyncedAt'>
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('connected_facebook_pages').insert({
    page_id: page.pageId,
    page_name: page.pageName,
    category: page.category,
    assigned_member_id: page.assignedMemberId,
    sync_status: 'pending_approval',
  });
  if (error) throw new Error(error.message);
}

export async function assignFacebookPageDb(pageDocId: string, memberId: string | null): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('connected_facebook_pages')
    .update({ assigned_member_id: memberId })
    .eq('id', pageDocId);
  if (error) throw new Error(error.message);
}

export async function removeFacebookPageDb(pageDocId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('connected_facebook_pages').delete().eq('id', pageDocId);
  if (error) throw new Error(error.message);
}

async function getAccessToken(): Promise<string> {
  const client = requireClient();
  const { data } = await client.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new Error('You must be signed in to perform this action.');
  return token;
}

export async function callInviteMemberApi(input: {
  fullName: string;
  email: string;
  title: string;
  phone: string;
  role: UserRole;
}): Promise<{ ok: true; member: Profile } | { ok: false; error: string }> {
  try {
    const token = await getAccessToken();
    const res = await fetch('/api/admin/invite-member', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: body.error || 'Could not send invite.' };
    }
    return { ok: true, member: mapProfile(body.profile as Record<string, unknown>, null) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error inviting member.' };
  }
}

export async function callMemberStatusApi(
  memberId: string,
  status: UserStatus
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const token = await getAccessToken();
    const res = await fetch('/api/admin/member-status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ memberId, status }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: body.error || 'Could not update member status.' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error updating status.' };
  }
}
