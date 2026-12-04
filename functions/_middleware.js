/**
 * Shared-password gate for the SHARD project page.
 *
 * Runs on Cloudflare's edge BEFORE any static file is served, so every asset —
 * HTML, CSS, posters, and the experiment videos — is withheld until the visitor
 * authenticates. This is the whole point: a client-side gate would still leave
 * static/media/videos/*.mp4 fetchable by direct URL.
 *
 * Required Pages environment variables (Settings -> Environment variables):
 *   SITE_PASSWORD  the shared password you give collaborators
 *   GATE_SECRET    any long random string; signs the session cookie
 *
 * Remove this file (and robots.txt, and the noindex meta in index.html) to
 * make the site public.
 */

const COOKIE = "__shard_gate";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days
const LOGIN_PATH = "/__gate_login";

const enc = new TextEncoder();

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Length-independent comparison, so a reply's timing reveals nothing. */
function safeEqual(a, b) {
  const ab = enc.encode(a), bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < Math.max(ab.length, bb.length); i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

async function issueToken(secret) {
  const expiry = String(Date.now() + MAX_AGE * 1000);
  return `${expiry}.${await hmac(secret, expiry)}`;
}

async function tokenValid(secret, token) {
  if (!token) return false;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return false;
  const expiry = token.slice(0, dot);
  if (!/^\d+$/.test(expiry) || Number(expiry) < Date.now()) return false;
  return safeEqual(token.slice(dot + 1), await hmac(secret, expiry));
}

function readCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

function gatePage(message) {
  return new Response(
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>SHARD &mdash; private preview</title>
<style>
  :root { color-scheme: dark; }
  body { font-family: system-ui, -apple-system, sans-serif; display: flex;
         min-height: 100vh; align-items: center; justify-content: center;
         margin: 0; background: #16191d; color: #e6e9ec; }
  main { max-width: 360px; width: 90%; }
  h1 { font-size: 1.6rem; letter-spacing: 0.04em; margin: 0 0 0.4rem; }
  p { color: #8a929b; line-height: 1.5; margin: 0 0 1.25rem; font-size: 0.95rem; }
  input, button { width: 100%; padding: 11px; box-sizing: border-box;
                  border-radius: 6px; font-size: 1rem; }
  input { border: 1px solid #39414a; background: #0f1216; color: #e6e9ec; }
  button { margin-top: 10px; border: 0; background: #c0392b; color: #fff;
           font-weight: 600; cursor: pointer; }
  button:hover { background: #d0452f; }
  .err { color: #e8826f; font-size: 0.88rem; margin-top: 0.85rem; }
</style></head><body><main>
<h1>SHARD</h1>
<p>Private preview. Enter the password to continue.</p>
<form method="POST" action="${LOGIN_PATH}">
  <input type="password" name="password" placeholder="Password"
         autocomplete="current-password" autofocus required>
  <button type="submit">Enter</button>
</form>
${message ? `<p class="err">${message}</p>` : ""}
</main></body></html>`,
    { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }
  );
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const { SITE_PASSWORD, GATE_SECRET } = env;

  // Fail closed: without both secrets configured, serve nothing.
  if (!SITE_PASSWORD || !GATE_SECRET) {
    return new Response("Gate not configured: set SITE_PASSWORD and GATE_SECRET.", {
      status: 503, headers: { "cache-control": "no-store" },
    });
  }

  const url = new URL(request.url);

  if (url.pathname === LOGIN_PATH) {
    if (request.method !== "POST") return Response.redirect(url.origin + "/", 302);
    const form = await request.formData();
    if (!safeEqual(String(form.get("password") ?? ""), SITE_PASSWORD)) {
      return gatePage("Incorrect password.");
    }
    const token = await issueToken(GATE_SECRET);
    return new Response(null, {
      status: 302,
      headers: {
        location: "/",
        "cache-control": "no-store",
        "set-cookie": `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  if (await tokenValid(GATE_SECRET, readCookie(request, COOKIE))) {
    return next();
  }
  return gatePage(null);
}
