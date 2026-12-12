import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

const username = "admin";
const salt = Buffer.from("98e78a1eb1c2c477d3f304c3c04ebe67", "hex");
const passwordHash = Buffer.from(
  "5c9fcbea0194e58631c558ae1673be3e54db5cef696c5f26805cb3c85ff1a656",
  "hex",
);
const sessionKey = randomBytes(32);
const sessionSeconds = 86400;
const cookieName = "sideboard_session";
let pendingChecks = 0;
let attempts = 0;
let resetAt = 0;

const signature = (value: string) =>
  createHmac("sha256", sessionKey).update(value).digest("hex");

export function sessionExpiry(req: IncomingMessage) {
  const cookie = req.headers.cookie?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(cookieName + "="));
  const match = /^(\d{13}\.[a-f0-9]{32})\.([a-f0-9]{64})$/.exec(
    cookie?.slice(cookieName.length + 1) ?? "",
  );
  if (!match) return 0;
  const expires = Number(match[1].split(".")[0]);
  if (expires <= Date.now()) return 0;
  return timingSafeEqual(Buffer.from(match[2], "hex"), Buffer.from(signature(match[1]), "hex"))
    ? expires
    : 0;
}

export function redirect(res: ServerResponse, location: string, status = 303) {
  res.writeHead(status, { Location: location, "Cache-Control": "no-store" });
  res.end();
}

function destination(value: string | null) {
  if (!value || !/^\/(?!\/)/.test(value) || /[\\\x00-\x20\x7f]/.test(value))
    return "/";
  // Canonicalize dot segments before checking the final redirect target.
  const url = new URL(value, "http://localhost");
  return url.pathname.startsWith("//") || url.pathname === "/login"
    ? "/"
    : url.pathname + url.search;
}

export function showLogin(res: ServerResponse, next: string | null, status = 200) {
  const action = "/login?next=" + encodeURIComponent(destination(next));
  const feedback = status === 401
    ? "Incorrect username or password."
    : status === 429
      ? "Too many sign-in attempts. Try again in a minute."
      : "";
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    ...(status === 429 && { "Retry-After": "60" }),
  });
  res.end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sign in | Sideboard</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
      background: #f7f6f2; color: #20241f; font: 16px system-ui, sans-serif; }
    main { width: min(100%, 400px); padding: 32px; background: white;
      border: 1px solid #dadfd6; border-radius: 16px; }
    h1 { margin: 0 0 24px; font-size: 28px; }
    form, label { display: grid; gap: 8px; }
    form { gap: 16px; }
    input, button { min-height: 44px; border-radius: 8px; padding: 8px 12px; font: inherit; }
    input { width: 100%; border: 1px solid #778175; }
    button { border: 0; background: #23563d; color: white; font-weight: 700; cursor: pointer; }
    [role="alert"] { color: #a12720; }
  </style>
</head>
<body>
  <main>
    <h1>Sign in to Sideboard</h1>
    ${feedback ? `<p role="alert">${feedback}</p>` : ""}
    <form method="post" action="${action}">
      <label>Username<input name="username" autocomplete="username" maxlength="64" required></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" maxlength="256" required></label>
      <button type="submit">Sign in</button>
    </form>
  </main>
</body>
</html>`);
}

export async function signIn(res: ServerResponse, form: URLSearchParams, next: string | null, secure: boolean) {
  if (Date.now() >= resetAt) {
    resetAt = Date.now() + 60000;
    attempts = 0;
  }
  if (attempts >= 30 || pendingChecks >= 2) return showLogin(res, next, 429);
  attempts++;
  const password = form.get("password") ?? "";
  if (form.get("username") !== username || !password || password.length > 256)
    return showLogin(res, next, 401);

  pendingChecks++;
  let candidate: Buffer;
  try {
    candidate = await new Promise<Buffer>((resolve, reject) => {
      scrypt(password, salt, passwordHash.length, {
        N: 2 ** 15, r: 8, p: 3, maxmem: 40 * 1024 * 1024,
      }, (error, key) => error ? reject(error) : resolve(key));
    });
  } finally {
    pendingChecks--;
  }
  if (!timingSafeEqual(candidate, passwordHash)) return showLogin(res, next, 401);

  const session = (Date.now() + sessionSeconds * 1000) + "." + randomBytes(16).toString("hex");
  res.setHeader("Set-Cookie", cookieName + "=" + session + "." + signature(session) +
    "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + sessionSeconds + (secure ? "; Secure" : ""));
  redirect(res, destination(next));
}
