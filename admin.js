function valid(data) {
  const text = (v) => typeof v === "string" && v.length <= 2000;
  const money = (v) => Number.isSafeInteger(v) && v >= 0 && v <= 999999999999;
  const count = (v) => Number.isInteger(v) && v >= 1 && v <= 10000;
  const item = (a) => a && text(a.name) && a.name.trim() && money(a.price);
  if (
    !data ||
    !text(data.spaName) ||
    !text(data.bankInfo) ||
    !Array.isArray(data.services) ||
    !data.services.every((s) => item(s) && count(s.sessions)) ||
    !Array.isArray(data.appointments)
  )
    return false;
  const ids = new Set();
  return data.appointments.every((a) => {
    if (!item(a) || !text(a.id) || !/^[-\w]+$/.test(a.id) || ids.has(a.id))
      return false;
    ids.add(a.id);
    return (
      text(a.service) &&
      text(a.phone) &&
      text(a.address) &&
      text(a.time) &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(a.time) &&
      Number.isFinite(Date.parse(a.time)) &&
      (!a.saleMonth ||
        (/^\d{4}-\d\d$/.test(a.saleMonth) && text(a.saleMonth))) &&
      count(a.totalSessions) &&
      Number.isInteger(a.usedSessions) &&
      a.usedSessions >= 0 &&
      a.usedSessions <= a.totalSessions &&
      money(a.deposit) &&
      a.deposit <= a.price &&
      Array.isArray(a.history) &&
      a.history.every(text)
    );
  });
}
let schema;
export async function admin(req, { DB, ADMIN_PASSWORD }, hash) {
  const reply = (v, status = 200, cookie) =>
    Response.json(v, {
      status,
      headers: {
        "Cache-Control": "private, no-store",
        ...(cookie ? { "Set-Cookie": cookie } : {}),
      },
    });
  const error = (error, status = 400) => reply({ error }, status);
  const url = new URL(req.url);
  if (
    req.method !== "POST" ||
    req.headers.get("Content-Type") !== "application/json" ||
    req.headers.get("Origin") !== url.origin
  )
    return error("Yêu cầu không hợp lệ", 403);
  if (+req.headers.get("Content-Length") > 950000)
    return error("Dữ liệu quá lớn");
  const b = await req.json().catch(() => null);
  if (!b || !ADMIN_PASSWORD) return error("Chưa cấu hình đăng nhập", 503);
  schema ??= DB.batch([
    DB.prepare(
      "CREATE TABLE IF NOT EXISTS admin_sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL)",
    ),
    DB.prepare(
      "CREATE TABLE IF NOT EXISTS admin_limits (ip TEXT PRIMARY KEY, until INTEGER, attempts INTEGER)",
    ),
    DB.prepare(
      "CREATE TABLE IF NOT EXISTS spa_book (id INTEGER PRIMARY KEY, rev INTEGER, data TEXT)",
    ),
    DB.prepare("INSERT OR IGNORE INTO spa_book VALUES(1,0,NULL)"),
  ]).catch((e) => {
    schema = null;
    throw e;
  });
  await schema;
  const now = Date.now(),
    cookie = (v, t) =>
      "__Host-spa=" +
      v +
      "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
      t;
  const digest = (s) => hash(ADMIN_PASSWORD + "|" + s);
  if (url.pathname === "/api/admin/login") {
    const ip = await hash(req.headers.get("CF-Connecting-IP") || "local");
    const r = await DB.prepare(
      "INSERT INTO admin_limits VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET attempts=CASE WHEN until<? THEN 1 ELSE attempts+1 END, until=CASE WHEN until<? THEN excluded.until ELSE until END RETURNING attempts",
    )
      .bind(ip, now + 600000, now, now)
      .first();
    if (r.attempts > 10) return error("Thử lại sau 10 phút.", 429);
    if (
      typeof b.password !== "string" ||
      typeof b.email !== "string" ||
      b.email.trim().toLowerCase() !== "admin@gmail.com" ||
      (await hash(b.password)) !== (await hash(ADMIN_PASSWORD))
    )
      return error("Email hoặc mật khẩu không đúng.", 401);
    const key = crypto.randomUUID();
    await DB.batch([
      DB.prepare("DELETE FROM admin_limits WHERE ip=? OR until<?").bind(
        ip,
        now,
      ),
      DB.prepare("DELETE FROM admin_sessions WHERE expires<?").bind(now),
      DB.prepare("INSERT INTO admin_sessions VALUES(?,?)").bind(
        await digest(key),
        now + 43200000,
      ),
    ]);
    return reply({}, 200, cookie(key, 43200));
  }
  const key = req.headers
    .get("Cookie")
    ?.match(/(?:^|;\s*)__Host-spa=([a-f0-9-]+)/)?.[1];
  const token = await digest(key || "");
  if (url.pathname === "/api/admin/logout") {
    await DB.prepare("DELETE FROM admin_sessions WHERE token=?")
      .bind(token)
      .run();
    return reply({}, 200, cookie("", 0));
  }
  if (
    !key ||
    !(await DB.prepare(
      "SELECT 1 FROM admin_sessions WHERE token=? AND expires>?",
    )
      .bind(token, now)
      .first())
  )
    return error("Vui lòng đăng nhập lại.", 401);
  if (url.pathname === "/api/admin/read") {
    const row = await DB.prepare(
      "SELECT rev,data FROM spa_book WHERE id=1",
    ).first();
    return reply({ rev: row.rev, data: JSON.parse(row.data) });
  }
  if (
    url.pathname !== "/api/admin/save" ||
    !valid(b.data) ||
    !Number.isSafeInteger(b.rev)
  )
    return error("Kiểm tra thông tin gói, ngày hẹn, số buổi và tiền đã trả.");
  const data = JSON.stringify(b.data);
  if (new TextEncoder().encode(data).length > 900000)
    return error("Đã vượt 900 KB. Hãy sao lưu trước khi tiếp tục.");
  const r = await DB.prepare(
    "UPDATE spa_book SET data=?, rev=rev+1 WHERE id=1 AND rev=?",
  )
    .bind(data, b.rev)
    .run();
  return r.meta.changes
    ? reply({ rev: b.rev + 1 })
    : error(
        "Thiết bị khác vừa lưu thay đổi. Hãy tải lại trang trước khi sửa.",
        409,
      );
}
