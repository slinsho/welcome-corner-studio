import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3.25.76';

const GMAIL_URL = 'https://connector-gateway.lovable.dev/google_mail/gmail/v1';
const GMAIL_BATCH_URL = 'https://connector-gateway.lovable.dev/google_mail/batch/gmail/v1';
const MAX_BATCH_SIZE = 50;

const EventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('battle_created'), battleId: z.string().uuid() }),
  z.object({ type: z.literal('follow_created'), followingUserIds: z.array(z.string().uuid()).min(1).max(100) }),
  z.object({ type: z.literal('verification_approved'), verificationId: z.string().uuid() }),
]);

type OutgoingMessage = { to: string; subject: string; body: string };
type SendResult = { sent: number; failed: number; details: string[] };

class ProviderError extends Error {
  constructor(readonly status: number, readonly details: string) {
    super(`Gmail request failed [${status}]: ${details}`);
  }
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function requiredEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing server setting: ${name}`);
  return value;
}

function safeHeader(value: string) {
  const clean = value.replace(/[\r\n\x00-\x1f\x7f]/g, ' ').trim();
  if (/^[\x00-\x7f]*$/.test(clean)) return clean;
  const bytes = new TextEncoder().encode(clean);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function base64Url(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function rawEmail(message: OutgoingMessage) {
  const rfc2822 = [
    `To: ${message.to}`,
    `Subject: ${safeHeader(message.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    message.body,
  ].join('\r\n');
  return base64Url(rfc2822);
}

function gmailHeaders() {
  return {
    Authorization: `Bearer ${requiredEnv('LOVABLE_API_KEY')}`,
    'X-Connection-Api-Key': requiredEnv('GOOGLE_MAIL_API_KEY'),
  };
}

async function sendOne(message: OutgoingMessage): Promise<SendResult> {
  const response = await fetch(`${GMAIL_URL}/users/me/messages/send`, {
    method: 'POST',
    headers: { ...gmailHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: rawEmail(message) }),
  });
  if (!response.ok) {
    const details = await response.text();
    console.error(`Gmail request failed [${response.status}]: ${details}`);
    throw new ProviderError(response.status, details);
  }
  return { sent: 1, failed: 0, details: [] };
}

function responseBoundary(contentType: string) {
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  return (match?.[1] || match?.[2] || '').trim();
}

async function sendBatch(messages: OutgoingMessage[]): Promise<SendResult> {
  let sent = 0;
  let failed = 0;
  const details: string[] = [];

  for (let offset = 0; offset < messages.length; offset += MAX_BATCH_SIZE) {
    const group = messages.slice(offset, offset + MAX_BATCH_SIZE);
    const boundary = `batch_${crypto.randomUUID().replaceAll('-', '')}`;
    const parts = group.map((message) => [
      `--${boundary}`,
      'Content-Type: application/http',
      'Content-Transfer-Encoding: binary',
      '',
      'POST /gmail/v1/users/me/messages/send HTTP/1.1',
      'Content-Type: application/json',
      '',
      JSON.stringify({ raw: rawEmail(message) }),
    ].join('\r\n'));
    const requestBody = `${parts.join('\r\n')}\r\n--${boundary}--\r\n`;
    const response = await fetch(GMAIL_BATCH_URL, {
      method: 'POST',
      headers: { ...gmailHeaders(), 'Content-Type': `multipart/mixed; boundary=${boundary}` },
      body: requestBody,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`Gmail batch request failed [${response.status}]: ${errorBody}`);
      throw new ProviderError(response.status, errorBody);
    }

    const contentType = response.headers.get('content-type') || '';
    const replyBoundary = responseBoundary(contentType);
    const replyBody = await response.text();
    if (!replyBoundary || !contentType.toLowerCase().includes('multipart/mixed')) {
      throw new ProviderError(response.status, `Unexpected batch response (${contentType}): ${replyBody}`);
    }

    const replies = replyBody.split(`--${replyBoundary}`).filter((part) => /HTTP\/\d(?:\.\d)?\s+\d{3}/i.test(part));
    if (replies.length !== group.length) {
      throw new ProviderError(response.status, `Expected ${group.length} message results, received ${replies.length}.`);
    }
    for (const part of replies) {
      const statusMatch = part.match(/HTTP\/\d(?:\.\d)?\s+(\d{3})/i);
      const status = Number(statusMatch?.[1] || 500);
      if (status >= 200 && status < 300) {
        sent += 1;
      } else {
        failed += 1;
        const detail = part.slice(statusMatch?.index || 0).trim();
        details.push(`[${status}] ${detail}`);
        console.error(`Gmail batch message failed [${status}]: ${detail}`);
      }
    }
  }
  return { sent, failed, details };
}

async function sendMessages(messages: OutgoingMessage[]): Promise<SendResult> {
  if (messages.length === 0) return { sent: 0, failed: 0, details: [] };
  if (messages.length === 1) return sendOne(messages[0]);
  return sendBatch(messages);
}

function validEmail(value?: string | null): value is string {
  return !!value && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(value);
}

async function isAdmin(adminClient: ReturnType<typeof createClient>, userId: string) {
  const { data, error } = await adminClient
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .eq('role', 'admin')
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

async function claimEmailEvent(adminClient: ReturnType<typeof createClient>, eventKey: string) {
  const { error } = await adminClient.from('email_event_deliveries').insert({ event_key: eventKey });
  if (error?.code === '23505') return false;
  if (error) throw error;
  return true;
}

async function allConfirmedUserEmails(adminClient: ReturnType<typeof createClient>) {
  const emails: string[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const users = data.users || [];
    emails.push(...users
      .filter((entry) => !!entry.email_confirmed_at && validEmail(entry.email))
      .map((entry) => entry.email as string));
    if (users.length < 1000) break;
  }
  return [...new Set(emails)];
}

async function processBattleCreated(adminClient: ReturnType<typeof createClient>, callerId: string, battleId: string) {
  if (!(await isAdmin(adminClient, callerId))) return json({ error: 'Admin access required.' }, 403);
  const { data: battle, error: battleError } = await adminClient
    .from('battles')
    .select('id, created_by, song_a_id, song_b_id')
    .eq('id', battleId)
    .maybeSingle();
  if (battleError) throw battleError;
  if (!battle || battle.created_by !== callerId) return json({ error: 'Battle not found for this administrator.' }, 403);

  const { data: songs, error: songsError } = await adminClient
    .from('songs')
    .select('id, title, artist')
    .in('id', [battle.song_a_id, battle.song_b_id]);
  if (songsError) throw songsError;
  const songMap = new Map((songs || []).map((song) => [song.id, song]));
  const songA = songMap.get(battle.song_a_id);
  const songB = songMap.get(battle.song_b_id);
  if (!songA || !songB) return json({ error: 'Battle songs could not be found.' }, 404);

  const recipients = await allConfirmedUserEmails(adminClient);
  const claimed = await claimEmailEvent(adminClient, `battle:${battleId}`);
  if (!claimed) return json({ success: true, duplicate: true, audience: 0, sent: 0, failed: 0 });
  const messages = recipients.map((to) => ({
    to,
    subject: `New song battle: ${songA.title} vs ${songB.title}`,
    body: `A new song battle is live on Xenco.\n\n${songA.title} by ${songA.artist || 'Unknown artist'} faces ${songB.title} by ${songB.artist || 'Unknown artist'}.\n\nJoin the battle: https://muzicc.lovable.app/battles`,
  }));
  return json({ success: true, audience: recipients.length, ...(await sendMessages(messages)) });
}

async function processFollowCreated(adminClient: ReturnType<typeof createClient>, callerId: string, followingUserIds: string[]) {
  const uniqueIds = [...new Set(followingUserIds)].filter((id) => id !== callerId);
  if (uniqueIds.length === 0) return json({ error: 'A user cannot follow their own account.' }, 400);
  const { data: follows, error: followsError } = await adminClient
    .from('follows')
    .select('id, following_id')
    .eq('follower_id', callerId)
    .in('following_id', uniqueIds);
  if (followsError) throw followsError;
  const confirmedIds = [...new Set((follows || []).map((follow) => follow.following_id))];
  if (confirmedIds.length === 0) return json({ error: 'No matching follows were found.' }, 403);

  const { data: followerProfile, error: followerProfileError } = await adminClient
    .from('profiles')
    .select('artist_name, full_name, username')
    .eq('id', callerId)
    .maybeSingle();
  if (followerProfileError) throw followerProfileError;
  const followerName = followerProfile?.artist_name || followerProfile?.full_name || followerProfile?.username || 'A Xenco listener';
  const users = await Promise.all(confirmedIds.map(async (id) => {
    const { data, error } = await adminClient.auth.admin.getUserById(id);
    if (error) throw error;
    return { id, email: data.user?.email };
  }));
  const userById = new Map(users.map((entry) => [entry.id, entry]));
  const messages: OutgoingMessage[] = [];
  for (const follow of follows || []) {
    const recipient = userById.get(follow.following_id);
    if (!recipient || !validEmail(recipient.email)) continue;
    const claimed = await claimEmailEvent(adminClient, `follow:${follow.id}`);
    if (!claimed) continue;
    messages.push({
      to: recipient.email,
      subject: 'You have a new follower on Xenco',
      body: `${followerName} started following your account on Xenco.\n\nView your profile: https://muzicc.lovable.app/profile/${recipient.id}`,
    });
  }
  const result = await sendMessages(messages);
  return json({ success: true, audience: confirmedIds.length, skipped: confirmedIds.length - messages.length, ...result });
}

async function processVerificationApproved(adminClient: ReturnType<typeof createClient>, callerId: string, verificationId: string) {
  if (!(await isAdmin(adminClient, callerId))) return json({ error: 'Admin access required.' }, 403);
  const { data: verification, error } = await adminClient
    .from('creator_verifications')
    .select('id, user_id, status, reviewed_by')
    .eq('id', verificationId)
    .maybeSingle();
  if (error) throw error;
  if (!verification || verification.status !== 'approved' || verification.reviewed_by !== callerId) {
    return json({ error: 'Approved verification not found for this administrator.' }, 403);
  }
  const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(verification.user_id);
  if (userError) throw userError;
  const recipientEmail = userData.user?.email;
  if (!validEmail(recipientEmail)) return json({ success: true, audience: 0, skipped: 1, sent: 0, failed: 0 });
  const claimed = await claimEmailEvent(adminClient, `verification:${verificationId}`);
  if (!claimed) return json({ success: true, duplicate: true, audience: 0, sent: 0, failed: 0 });

  const result = await sendMessages([{
    to: recipientEmail,
    subject: 'Your creator account is verified',
    body: 'Your creator account has been approved and verified by the Xenco team. Your verified status is now active.\n\nOpen your creator studio: https://muzicc.lovable.app/creator',
  }]);
  return json({ success: true, audience: 1, ...result });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  try {
    const authorization = req.headers.get('Authorization') || '';
    if (!authorization.startsWith('Bearer ')) return json({ error: 'Unauthorized.' }, 401);
    const token = authorization.slice('Bearer '.length);
    const supabaseUrl = requiredEnv('SUPABASE_URL');
    const anonKey = requiredEnv('SUPABASE_ANON_KEY');
    const serviceKey = requiredEnv('SUPABASE_SERVICE_ROLE_KEY');
    const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: 'Unauthorized.' }, 401);

    let payload: unknown;
    try {
      payload = await req.json();
    } catch {
      return json({ error: 'Invalid JSON body.' }, 400);
    }
    const parsed = EventSchema.safeParse(payload);
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

    const adminClient = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const event = parsed.data;
    if (event.type === 'battle_created') return await processBattleCreated(adminClient, authData.user.id, event.battleId);
    if (event.type === 'follow_created') return await processFollowCreated(adminClient, authData.user.id, event.followingUserIds);
    return await processVerificationApproved(adminClient, authData.user.id, event.verificationId);
  } catch (error) {
    if (error instanceof ProviderError) return json({ error: 'Gmail delivery failed.', status: error.status, details: error.details }, error.status);
    const message = error instanceof Error ? error.message : 'Unexpected email delivery error.';
    console.error('Email event notification failed:', message);
    return json({ error: message }, 500);
  }
});