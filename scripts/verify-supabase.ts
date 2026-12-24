/**
 * Standalone live verification script for INSPIRE FACEBOOK on Supabase.
 *
 * Proves:
 *  1) A report + private PNG submitted by Member A appears for the Admin session.
 *  2) Member B cannot read Member A's report rows, revisions, notifications, or PNG object.
 *  3) Member A cannot self-promote to admin, tamper with feedback, create duplicate dates,
 *     or modify an approved report.
 *
 * Required environment variables:
 *   SUPABASE_URL
 *   SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Run with:
 *   npx tsx scripts/verify-supabase.ts
 */
import 'dotenv/config';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

if (!url || !anonKey || !serviceKey) {
  console.error(
    'Missing required env vars: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.'
  );
  process.exit(1);
}

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

const runId = Date.now();
const testDate = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10); // Asia/Karachi today
const adminEmail = `verify-admin-${runId}@example.test`;
const memberAEmail = `verify-a-${runId}@example.test`;
const memberBEmail = `verify-b-${runId}@example.test`;
const tempPass = `Verify!${runId}Aa`;

const adminService = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function anonClient() {
  return createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function main() {
  const createdUserIds: string[] = [];
  let createdPngPath: string | null = null;
  let createdAnnouncementId: string | null = null;
  let createdBrandPath: string | null = null;

  try {
    console.log('1) Creating temporary Admin, Member A, and Member B accounts...');
    for (const [email, name, role] of [
      [adminEmail, 'Verify Admin', 'admin'],
      [memberAEmail, 'Verify Member A', 'member'],
      [memberBEmail, 'Verify Member B', 'member'],
    ] as const) {
      const { data, error } = await adminService.auth.admin.createUser({
        email,
        password: tempPass,
        email_confirm: true,
        user_metadata: { full_name: name },
      });
      if (error || !data.user) throw new Error(`Create user failed for ${email}: ${error?.message}`);
      createdUserIds.push(data.user.id);
      await adminService.from('profiles').update({ role, status: 'active', full_name: name }).eq('id', data.user.id);
    }

    const [adminId, memberAId] = createdUserIds;

    // Three separate sessions simulating three separate devices
    const adminSession = anonClient();
    const memberASession = anonClient();
    const memberBSession = anonClient();

    assert.equal((await adminSession.auth.signInWithPassword({ email: adminEmail, password: tempPass })).error, null);
    assert.equal((await memberASession.auth.signInWithPassword({ email: memberAEmail, password: tempPass })).error, null);
    assert.equal((await memberBSession.auth.signInWithPassword({ email: memberBEmail, password: tempPass })).error, null);

    console.log('2) Member A submits a daily report and uploads a private PNG...');
    const { data: insertedReport, error: insertErr } = await memberASession
      .from('daily_reports')
      .insert({
        member_id: memberAId,
        report_date: testDate,
        status: 'submitted',
        counts: { videosEdited: 2, reelsCreated: 3 },
        working_hours: 7.5,
        work_description: 'RLS verification test report submitted from device A.',
      })
      .select('id, report_code, status')
      .single();
    if (insertErr || !insertedReport) throw new Error(`Member A insert failed: ${insertErr?.message}`);

    createdPngPath = `${memberAId}/${insertedReport.report_code || insertedReport.id}.png`;
    const { error: uploadErr } = await memberASession.storage
      .from('reports')
      .upload(createdPngPath, TINY_PNG, { contentType: 'image/png', upsert: true });
    if (uploadErr) throw new Error(`Member A PNG upload failed: ${uploadErr.message}`);

    await memberASession
      .from('daily_reports')
      .update({ png_path: createdPngPath, png_generated_at: new Date().toISOString() })
      .eq('id', insertedReport.id);

    console.log('3) Verifying Admin on separate session sees the report and PNG...');
    const { data: adminSeen, error: adminReadErr } = await adminSession
      .from('daily_reports')
      .select('id, member_id, status, png_path')
      .eq('id', insertedReport.id)
      .single();
    assert.equal(adminReadErr, null, 'Admin should read Member A report');
    assert.equal(adminSeen?.id, insertedReport.id);

    const { data: adminPng, error: adminPngErr } = await adminSession.storage
      .from('reports')
      .download(createdPngPath);
    assert.equal(adminPngErr, null, 'Admin should download Member A PNG');
    assert.ok((adminPng?.size ?? 0) > 0, 'Downloaded PNG should be non-empty');

    console.log('4) Verifying Member B cannot read Member A data (RLS isolation)...');
    const { data: bReports } = await memberBSession
      .from('daily_reports')
      .select('id')
      .eq('id', insertedReport.id);
    assert.equal(bReports?.length ?? 0, 0, 'Member B MUST see 0 rows for Member A report');

    const { data: bRevs } = await memberBSession
      .from('report_revisions')
      .select('id')
      .eq('report_id', insertedReport.id);
    assert.equal(bRevs?.length ?? 0, 0, 'Member B MUST see 0 revisions for Member A report');

    const { data: bProfiles } = await memberBSession
      .from('profiles')
      .select('id')
      .eq('id', memberAId);
    assert.equal(bProfiles?.length ?? 0, 0, 'Member B MUST see 0 rows for Member A profile');

    const { data: bPng, error: bPngErr } = await memberBSession.storage
      .from('reports')
      .download(createdPngPath);
    assert.ok(bPngErr !== null || bPng === null, 'Member B MUST be denied downloading Member A PNG');

    console.log('5) Verifying privilege escalation & integrity guards...');
    // Self-promotion attempt must be reverted by guard_profile trigger
    await memberASession.from('profiles').update({ role: 'admin' }).eq('id', memberAId);
    const { data: aProfileAfter } = await adminService.from('profiles').select('role').eq('id', memberAId).single();
    assert.equal(aProfileAfter?.role, 'member', 'Member A MUST NOT self-promote to admin');

    // Member feedback tamper attempt must be reverted by guard_report trigger
    await memberASession.from('daily_reports').update({ feedback: 'fake approval' }).eq('id', insertedReport.id);
    const { data: repAfterFeedback } = await adminService
      .from('daily_reports')
      .select('feedback')
      .eq('id', insertedReport.id)
      .single();
    assert.equal(repAfterFeedback?.feedback, null, 'Member A MUST NOT modify feedback');

    // Duplicate date insert must fail unique constraint
    const { error: dupErr } = await memberASession.from('daily_reports').insert({
      member_id: memberAId,
      report_date: testDate,
      status: 'draft',
      counts: {},
    });
    assert.ok(dupErr !== null, 'Duplicate member+date report MUST be rejected');

    // Admin approves report; Member A must NOT be able to edit it afterwards
    const { error: approveErr } = await adminSession
      .from('daily_reports')
      .update({ status: 'approved', feedback: 'Verified by live RLS test.', reviewed_by: adminId })
      .eq('id', insertedReport.id);
    assert.equal(approveErr, null, 'Admin approval should succeed');

    await memberASession
      .from('daily_reports')
      .update({ work_description: 'Attempted post-approval edit' })
      .eq('id', insertedReport.id);
    const { data: repAfterApprovedEdit } = await adminService
      .from('daily_reports')
      .select('work_description, status')
      .eq('id', insertedReport.id)
      .single();
    assert.equal(repAfterApprovedEdit?.status, 'approved');
    assert.equal(
      repAfterApprovedEdit?.work_description,
      'RLS verification test report submitted from device A.',
      'Member A MUST NOT edit an approved report'
    );

    console.log('6) Verifying admin-only settings, announcements, brand bucket, and append-only audit log...');
    // Member A MUST NOT update workspace_settings
    const { data: beforeSettings } = await adminService
      .from('workspace_settings')
      .select('organization_name')
      .eq('id', 1)
      .single();
    const originalOrgName = beforeSettings?.organization_name || 'INSPIRE FACEBOOK';

    const { error: memberSetErr } = await memberASession
      .from('workspace_settings')
      .update({ organization_name: 'HACKED ORG' })
      .eq('id', 1);
    const { data: afterMemberSet } = await adminService
      .from('workspace_settings')
      .select('organization_name')
      .eq('id', 1)
      .single();
    assert.ok(
      memberSetErr !== null || afterMemberSet?.organization_name === originalOrgName,
      'Member A MUST NOT update workspace_settings'
    );

    // Member A MUST NOT create announcements or read audit_logs
    const { error: memberAnnErr } = await memberASession.from('announcements').insert({
      title: 'Unauthorized Notice',
      message: 'Should be blocked by RLS.',
      priority: 'normal',
      target_audience: 'all',
    });
    assert.ok(memberAnnErr !== null, 'Member A MUST NOT insert announcements');

    const { data: memberAudits } = await memberASession.from('audit_logs').select('id').limit(10);
    assert.equal(memberAudits?.length ?? 0, 0, 'Member A MUST see 0 audit_logs rows');

    // Member A MUST NOT upload to brand bucket
    const { error: memberBrandErr } = await memberASession.storage
      .from('brand')
      .upload(`unauthorized-${runId}.png`, TINY_PNG, { contentType: 'image/png' });
    assert.ok(memberBrandErr !== null, 'Member A MUST NOT upload to brand bucket');

    // Admin updates workspace_settings & publishes announcement -> audit_logs trigger records both
    const { error: adminSetErr } = await adminSession
      .from('workspace_settings')
      .update({ organization_name: `${originalOrgName}` })
      .eq('id', 1);
    assert.equal(adminSetErr, null, 'Admin should update workspace_settings');

    const { data: ann, error: adminAnnErr } = await adminSession
      .from('announcements')
      .insert({
        title: `RLS Verify Notice ${runId}`,
        message: 'Testing announcement notification & audit triggers.',
        priority: 'important',
        target_audience: 'all',
        created_by: adminId,
      })
      .select('id')
      .single();
    assert.equal(adminAnnErr, null, 'Admin should publish announcements');
    createdAnnouncementId = ann?.id ?? null;

    // Member A receives auto-notification for the announcement
    const { data: memberNotifs } = await memberASession
      .from('notifications')
      .select('id, title, category')
      .eq('category', 'announcement')
      .ilike('title', `%${runId}%`);
    assert.ok((memberNotifs?.length ?? 0) >= 1, 'Targeted member should receive announcement notification');

    // Admin can upload to brand bucket
    createdBrandPath = `verify-logo-${runId}.png`;
    const { error: adminBrandErr } = await adminSession.storage
      .from('brand')
      .upload(createdBrandPath, TINY_PNG, { contentType: 'image/png', upsert: true });
    assert.equal(adminBrandErr, null, 'Admin should upload to brand bucket');

    // Audit log is readable by admin and append-only (no delete/update)
    const { data: adminAudits } = await adminSession
      .from('audit_logs')
      .select('id, entity_type, action')
      .eq('entity_type', 'announcement')
      .order('created_at', { ascending: false })
      .limit(5);
    assert.ok((adminAudits?.length ?? 0) >= 1, 'Audit trigger should record announcement creation');

    const sampleAuditId = adminAudits![0].id;
    await adminSession.from('audit_logs').delete().eq('id', sampleAuditId);
    const { data: stillExists } = await adminService
      .from('audit_logs')
      .select('id')
      .eq('id', sampleAuditId)
      .single();
    assert.equal(stillExists?.id, sampleAuditId, 'audit_logs MUST be append-only (no delete allowed)');

    console.log('ALL SUPABASE RLS, ADMIN ENFORCEMENT, CROSS-DEVICE, AND PRIVATE STORAGE CHECKS PASSED.');
  } finally {
    console.log('Cleaning up temporary verification users and objects...');
    if (createdPngPath) {
      await adminService.storage.from('reports').remove([createdPngPath]).catch(() => undefined);
    }
    if (createdBrandPath) {
      await adminService.storage.from('brand').remove([createdBrandPath]).catch(() => undefined);
    }
    if (createdAnnouncementId) {
      try {
        await adminService.from('announcements').delete().eq('id', createdAnnouncementId);
      } catch {
        // Ignore cleanup failure
      }
    }
    for (const id of createdUserIds) {
      await adminService.auth.admin.deleteUser(id).catch(() => undefined);
    }
  }
}

main().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
