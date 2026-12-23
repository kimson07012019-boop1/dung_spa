const OWNER = "admin@gmail.com";
const encoder = new TextEncoder();
const ttl = 12 * 60 * 60;
const cookie = (value, age = ttl) =>
  "__Host-spa=" +
  value +
  "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
  age;
const normalized = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const emailValid = (value) =>
  value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const passValid = (value) =>
  typeof value === "string" &&
  value.length >= 8 &&
  value.length <= 128 &&
  !!value.trim();

export function accountTables(db) {
  return [
    db.prepare(
      "CREATE TABLE IF NOT EXISTS spa_accounts(email TEXT PRIMARY KEY, verifier TEXT, temporary INTEGER NOT NULL DEFAULT 0, disabled INTEGER NOT NULL DEFAULT 0, generation INTEGER NOT NULL DEFAULT 1)",
    ),
    db
      .prepare("INSERT OR IGNORE INTO spa_accounts(email) VALUES(?)")
      .bind(OWNER),
    db.prepare(
      "CREATE TABLE IF NOT EXISTS spa_sessions(token TEXT PRIMARY KEY, email TEXT NOT NULL, generation INTEGER NOT NULL, expires INTEGER NOT NULL)",
    ),
    db.prepare(
      "CREATE TABLE IF NOT EXISTS admin_limits(ip TEXT PRIMARY KEY, until INTEGER, attempts INTEGER)",
    ),
  ];
}

// Web Crypto in Workers supports up to 100,000 PBKDF2 iterations per invocation.
async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: encoder.encode(salt), hash: "SHA-256", iterations },
    key,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
async function verifier(password) {
  const salt = crypto.randomUUID(),
    iterations = 100000;
  return [
    "pbkdf2-sha256",
    iterations,
    salt,
    await derive(password, salt, iterations),
  ].join("$");
}
function equal(a, b) {
  return crypto.subtle.timingSafeEqual(encoder.encode(a), encoder.encode(b));
}
async function matches(account, password, bootstrap, hash) {
  // Only a never-changed owner password can fall back to the Worker secret.
  if (account?.email === OWNER && !account.verifier) {
    return !!bootstrap && equal(await hash(password), await hash(bootstrap));
  }
  const [, iterations, salt, expected] = (
    account?.verifier || "pbkdf2-sha256$100000$missing$"
  ).split("$");
  const actual = await derive(password, salt, Number(iterations));
  return !!expected && equal(actual, expected);
}
async function allowed(db, id, now) {
  const row = await db
    .prepare(
      "INSERT INTO admin_limits VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET attempts=CASE WHEN until<? THEN 1 ELSE attempts+1 END, until=CASE WHEN until<? THEN excluded.until ELSE until END RETURNING attempts",
    )
    .bind(id, now + 600000, now, now)
    .first();
  return row.attempts <= 10;
}
function identity(account) {
  return {
    email: account.email,
    admin: account.email === OWNER,
    temporary: !!account.temporary,
  };
}

export async function authorize(
  req,
  { DB, ADMIN_PASSWORD },
  hash,
  body,
  reply,
  error,
) {
  const path = new URL(req.url).pathname.slice("/api/admin/".length);
  const now = Date.now();
  const fail = () => error("Vui lòng đăng nhập lại.", 401);
  const busy = () => error("Thử lại sau 10 phút.", 429);
  const key = req.headers
    .get("Cookie")
    ?.match(/(?:^|;\s*)__Host-spa=([a-f0-9-]+)/)?.[1];
  const token = await hash(key || "");
  const email = normalized(body.email);
  const badPassword = () => error("Mật khẩu phải có từ 8 đến 128 ký tự.");
  async function session(account, limit) {
    const raw = crypto.randomUUID();
    const [, , insert] = await DB.batch([
      DB.prepare("DELETE FROM admin_limits WHERE ip=? OR until<?").bind(
        limit,
        now,
      ),
      DB.prepare(
        "DELETE FROM spa_sessions WHERE expires<? OR (email=? AND generation<?)",
      ).bind(now, account.email, account.generation),
      DB.prepare(
        "INSERT INTO spa_sessions SELECT ?,email,generation,? FROM spa_accounts WHERE email=? AND generation=? AND disabled=0",
      ).bind(
        await hash(raw),
        now + ttl * 1000,
        account.email,
        account.generation,
      ),
    ]);
    return insert.meta.changes
      ? reply({ user: identity(account) }, 200, cookie(raw))
      : fail();
  }
  if (path === "login") {
    const limit = await hash(req.headers.get("CF-Connecting-IP") || "local");
    if (!(await allowed(DB, limit, now))) return busy();
    const invalid = () => error("Email hoặc mật khẩu không đúng.", 401);
    if (
      !emailValid(email) ||
      typeof body.password !== "string" ||
      body.password.length > 512
    )
      return invalid();
    const account = await DB.prepare("SELECT * FROM spa_accounts WHERE email=?")
      .bind(email)
      .first();
    if (
      !(await matches(account, body.password, ADMIN_PASSWORD, hash)) ||
      account.disabled
    )
      return invalid();
    return session(account, limit);
  }
  if (path === "logout") {
    await DB.prepare("DELETE FROM spa_sessions WHERE token=?")
      .bind(token)
      .run();
    return reply({}, 200, cookie("", 0));
  }
  if (!key) return fail();
  const me = await DB.prepare(
    "SELECT a.* FROM spa_sessions s JOIN spa_accounts a ON a.email=s.email AND a.generation=s.generation WHERE s.token=? AND s.expires>? AND a.disabled=0",
  )
    .bind(token, now)
    .first();
  if (!me) return fail();
  if (path === "password") {
    if (!passValid(body.password)) return badPassword();
    const limit = await hash("change:" + me.email);
    if (!(await allowed(DB, limit, now))) return busy();
    if (
      typeof body.current !== "string" ||
      body.current.length > 512 ||
      !(await matches(me, body.current, ADMIN_PASSWORD, hash))
    )
      return error("Mật khẩu hiện tại không đúng.");
    if (body.current === body.password)
      return error("Hãy chọn mật khẩu khác mật khẩu hiện tại.");
    const changed = await DB.prepare(
      "UPDATE spa_accounts SET verifier=?,temporary=0,generation=generation+1 WHERE email=? AND generation=? AND disabled=0 RETURNING email,generation,temporary",
    )
      .bind(await verifier(body.password), me.email, me.generation)
      .first();
    return changed ? session(changed, limit) : fail();
  }
  const user = identity(me);
  if (me.temporary) {
    if (path === "read") return reply({ user });
    return error("Hãy đổi mật khẩu tạm trước khi tiếp tục.", 403);
  }
  if (path === "read" || path === "save") return user;
  if (!user.admin)
    return error("Chỉ quản trị viên được quản lý tài khoản.", 403);
  if (path === "accounts") {
    const { results } = await DB.prepare(
      "SELECT email,temporary,disabled FROM spa_accounts WHERE email<>? ORDER BY email",
    )
      .bind(OWNER)
      .all();
    return reply({ accounts: results });
  }
  if (!emailValid(email)) return error("Nhập địa chỉ email hợp lệ.");
  if (email === OWNER)
    return error("Hãy dùng Đổi mật khẩu cho tài khoản quản trị.");
  if (path === "create" || path === "reset") {
    if (!passValid(body.password)) return badPassword();
    const value = await verifier(body.password);
    if (path === "create") {
      const r = await DB.prepare(
        "INSERT OR IGNORE INTO spa_accounts(email,verifier,temporary) VALUES(?,?,1)",
      )
        .bind(email, value)
        .run();
      return r.meta.changes ? reply({}) : error("Email đã có tài khoản.", 409);
    }
    const r = await DB.prepare(
      "UPDATE spa_accounts SET verifier=?, temporary=1,generation=generation+1 WHERE email=?",
    )
      .bind(value, email)
      .run();
    return r.meta.changes ? reply({}) : error("Không tìm thấy tài khoản.", 404);
  }
  if (path === "disable" && typeof body.disabled === "boolean") {
    const r = await DB.prepare(
      "UPDATE spa_accounts SET disabled=?,generation=generation+1 WHERE email=?",
    )
      .bind(Number(body.disabled), email)
      .run();
    return r.meta.changes ? reply({}) : error("Không tìm thấy tài khoản.", 404);
  }
  return error("Yêu cầu không hợp lệ.", 404);
}
