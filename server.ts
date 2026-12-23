import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function getServerSupabaseConfig(): { url: string; serviceRoleKey: string } | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

function createAdminClient(): SupabaseClient | null {
  const cfg = getServerSupabaseConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function requireActiveAdmin(
  req: Request,
  res: Response,
  adminClient: SupabaseClient
): Promise<{ id: string; fullName: string; email: string } | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return null;
  }
  const accessToken = authHeader.slice('Bearer '.length).trim();
  if (!accessToken) {
    res.status(401).json({ error: 'Invalid access token.' });
    return null;
  }

  const { data: userData, error: userError } = await adminClient.auth.getUser(accessToken);
  if (userError || !userData?.user) {
    res.status(401).json({ error: 'Session is invalid or expired. Sign in again.' });
    return null;
  }

  const { data: callerProfile, error: profileError } = await adminClient
    .from('profiles')
    .select('id, full_name, email, role, status')
    .eq('id', userData.user.id)
    .single();

  if (profileError || !callerProfile) {
    res.status(403).json({ error: 'Caller profile not found.' });
    return null;
  }

  if (callerProfile.status !== 'active' || callerProfile.role !== 'admin') {
    res.status(403).json({ error: 'Only active administrators can perform this action.' });
    return null;
  }

  return {
    id: callerProfile.id,
    fullName: callerProfile.full_name || callerProfile.email,
    email: callerProfile.email,
  };
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function safeRedirectBase(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Minimal security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req, res) => {
    const cfg = getServerSupabaseConfig();
    res.json({
      ok: true,
      supabaseServerConfigured: Boolean(cfg),
    });
  });

  // Admin-only invite endpoint (equivalent to supabase/functions/invite-member)
  app.post('/api/admin/invite-member', async (req, res) => {
    const adminClient = createAdminClient();
    if (!adminClient) {
      res.status(503).json({
        error:
          'Server invite service is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment.',
      });
      return;
    }

    try {
      const caller = await requireActiveAdmin(req, res, adminClient);
      if (!caller) return;

      const email = cleanText(req.body?.email, 254).toLowerCase();
      const fullName = cleanText(req.body?.fullName, 120);
      const title = cleanText(req.body?.title, 120) || 'Content Team Member';
      const phone = cleanText(req.body?.phone, 40);
      const role = req.body?.role === 'admin' ? 'admin' : 'member';

      if (!fullName) {
        res.status(400).json({ error: 'Full name is required.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }

      const redirectTo = `${safeRedirectBase(req)}/#type=invite`;

      const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
        email,
        {
          data: { full_name: fullName, role, title },
          redirectTo,
        }
      );

      if (inviteError || !inviteData?.user) {
        res.status(400).json({ error: inviteError?.message || 'Could not send invite email.' });
        return;
      }

      const invitedUserId = inviteData.user.id;

      const { data: profile, error: upsertError } = await adminClient
        .from('profiles')
        .upsert(
          {
            id: invitedUserId,
            email,
            full_name: fullName,
            role,
            status: 'active',
            title,
            phone,
            must_set_password: true,
          },
          { onConflict: 'id' }
        )
        .select('id, member_no, full_name, email, role, status, title, phone, profile_photo_path, must_set_password, created_at')
        .single();

      if (upsertError || !profile) {
        res.status(500).json({ error: 'Invite sent, but failed to save team profile.' });
        return;
      }

      await adminClient.from('audit_logs').insert({
        actor_id: caller.id,
        actor_name: caller.fullName,
        action: 'Invited team member',
        entity_type: 'member',
        entity_id: invitedUserId,
        details: `${fullName} (${email}) invited as ${role}.`,
      });

      res.status(201).json({ ok: true, profile });
    } catch {
      res.status(500).json({ error: 'Unexpected error while inviting member.' });
    }
  });

  // Admin-only member activation/deactivation
  app.post('/api/admin/member-status', async (req, res) => {
    const adminClient = createAdminClient();
    if (!adminClient) {
      res.status(503).json({
        error:
          'Server admin service is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment.',
      });
      return;
    }

    try {
      const caller = await requireActiveAdmin(req, res, adminClient);
      if (!caller) return;

      const memberId = cleanText(req.body?.memberId, 64);
      const status = req.body?.status === 'inactive' ? 'inactive' : req.body?.status === 'active' ? 'active' : null;

      if (!isValidUuid(memberId) || !status) {
        res.status(400).json({ error: 'Valid memberId and status ("active" or "inactive") are required.' });
        return;
      }

      if (memberId === caller.id && status === 'inactive') {
        res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
        return;
      }

      const { data: updated, error: updateError } = await adminClient
        .from('profiles')
        .update({ status })
        .eq('id', memberId)
        .select('id, full_name, status')
        .single();

      if (updateError || !updated) {
        res.status(404).json({ error: 'Team member not found.' });
        return;
      }

      // Ban/unban in Supabase Auth so deactivated members cannot refresh sessions
      await adminClient.auth.admin.updateUserById(memberId, {
        ban_duration: status === 'inactive' ? '876000h' : 'none',
      });

      await adminClient.from('audit_logs').insert({
        actor_id: caller.id,
        actor_name: caller.fullName,
        action: status === 'active' ? 'Activated member' : 'Deactivated member',
        entity_type: 'member',
        entity_id: memberId,
        details: `${updated.full_name} set to ${status}.`,
      });

      res.json({ ok: true, profile: updated });
    } catch {
      res.status(500).json({ error: 'Unexpected error while updating member status.' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get(/.*/, (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(500).send('Application build missing. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
