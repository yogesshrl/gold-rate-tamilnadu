// Supabase Edge Function: saves or removes a phone's Expo push token so it receives the daily
// gold rate notification. No account or personal details: only the token and the app language.
//
// POST { "token": "ExponentPushToken[...]", "lang": "ta" | "en" }        save or update
// POST { "token": "ExponentPushToken[...]", "enabled": false }           remove
//
// Deploy with JWT verification off (the app has no login). Paste into the dashboard editor.
import { createClient } from 'npm:@supabase/supabase-js@2';

const TOKEN_PATTERN = /^ExponentPushToken\[[A-Za-z0-9_-]{10,100}\]$/;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

/** The server key Supabase injects into every Edge Function. It never leaves the function. */
function serverKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS') ?? '';
  try {
    const keys = JSON.parse(raw);
    const first = typeof keys === 'string' ? keys : Object.values(keys)[0];
    if (typeof first === 'string' && first) return first;
  } catch {
    if (raw) return raw;
  }
  throw new Error('No server key available.');
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  let body: { token?: unknown; lang?: unknown; enabled?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Body must be JSON' }, 400);
  }
  const token = typeof body.token === 'string' ? body.token : '';
  if (!TOKEN_PATTERN.test(token)) return json({ error: 'Invalid token' }, 400);

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, serverKey());
  if (body.enabled === false) {
    const { error } = await supabase.from('gold_push_tokens').delete().eq('token', token);
    return error ? json({ error: error.message }, 500) : json({ status: 'removed' });
  }

  const lang = body.lang === 'en' ? 'en' : 'ta';
  const { error } = await supabase
    .from('gold_push_tokens')
    .upsert({ token, lang, updated_at: new Date().toISOString() }, { onConflict: 'token' });
  return error ? json({ error: error.message }, 500) : json({ status: 'saved' });
});
