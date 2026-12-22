import { admin } from "./admin.js";
const id = () => crypto.randomUUID();
async function hash(key) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
function valid(x) {
  if (!x || ![1, 2, 3, 4].includes(x.k) || !x.name?.trim?.()) return false;
  if (
    !Object.entries(x).every(
      ([k, v]) =>
        k === "k" ||
        ([
          "name",
          "date",
          "time",
          "phone",
          "service",
          "status",
          "price",
          "note",
        ].includes(k) &&
          typeof v === "string" &&
          v.length <= 500),
    )
  )
    return false;
  if (x.k !== 2 && !/^\d{1,12}$/.test(x.price ?? "")) return false;
  if ([1, 4].includes(x.k) && !/^\d{4}-\d\d-\d\d$/.test(x.date)) return false;
  if (x.k === 1)
    return (
      !!x.service?.trim() &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(x.time) &&
      ["Đã đặt", "Đã thu", "Đã hủy"].includes(x.status)
    );
  return x.k === 4 ? ["Thu", "Chi"].includes(x.status) : !x.status;
}
let ready;
async function handle(req, { DB }) {
  const reply = (data, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
  const fail = (error, status = 400) => reply({ error }, status);
  const url = new URL(req.url),
    action = url.pathname.slice(5);
  if (
    req.method !== "POST" ||
    req.headers.get("Content-Type") !== "application/json" ||
    (req.headers.has("Origin") && req.headers.get("Origin") !== url.origin)
  )
    return fail("Yêu cầu không hợp lệ", 403);
  if (+req.headers.get("content-length") > 950000)
    return fail("Dữ liệu quá lớn");
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Thiếu dữ liệu");
  const sql = (s, ...args) =>
    args.length ? DB.prepare(s).bind(...args) : DB.prepare(s);
  ready ??= DB.batch([
    sql(
      "CREATE TABLE IF NOT EXISTS members (token TEXT PRIMARY KEY, tenant TEXT NOT NULL, name TEXT NOT NULL, branch TEXT, uid TEXT UNIQUE NOT NULL)",
    ),
    sql("CREATE INDEX IF NOT EXISTS by_org ON members(tenant)"),
    sql(
      "CREATE TABLE IF NOT EXISTS sites (id TEXT PRIMARY KEY, tenant TEXT NOT NULL, name TEXT NOT NULL, rev INTEGER DEFAULT 0, data TEXT DEFAULT '[]')",
    ),
    sql("CREATE INDEX IF NOT EXISTS site_org ON sites(tenant)"),
  ]).catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
  const name =
    typeof body.name === "string" ? body.name.trim().slice(0, 70) : "";
  const member = async (key, tenant, branch) =>
    sql(
      "INSERT INTO members VALUES(?,?,?,?,?)",
      await hash(key),
      tenant,
      name,
      branch,
      id(),
    );
  const site = (tenant, label) =>
    sql("INSERT INTO sites(id,tenant,name) VALUES(?,?,?)", id(), tenant, label);
  if (action === "register" && name) {
    const tenant = id(),
      key = id();
    await DB.batch([
      await member(key, tenant, null),
      site(tenant, "Cơ sở chính"),
    ]);
    return reply({ key });
  }
  const token = await hash(req.headers.get("Authorization") || "");
  const user = await sql(
    "SELECT tenant,name,branch FROM members WHERE token=?",
    token,
  ).first();
  if (!user) return fail("Mã đăng nhập sai hoặc đã bị thu hồi", 401);
  const { tenant, branch } = user,
    owner = !branch;
  if (action === "account") {
    const sites = await sql(
      "SELECT id,name FROM sites WHERE tenant=? AND (? IS NULL OR id=?) ORDER BY rowid",
      tenant,
      branch,
      branch,
    ).all();
    const staff = owner
      ? (
          await sql(
            "SELECT uid,name,branch FROM members WHERE tenant=? AND branch IS NOT NULL",
            tenant,
          ).all()
        ).results
      : [];
    return reply({ owner, name: user.name, sites: sites.results, staff });
  }
  if (owner && action === "branch" && name) {
    await site(tenant, name).run();
    return reply({});
  }
  if (owner && action === "remove" && typeof body.uid === "string") {
    await sql(
      "DELETE FROM members WHERE tenant=? AND uid=? AND branch IS NOT NULL",
      tenant,
      body.uid,
    ).run();
    return reply({});
  }
  const sid = body.site;
  if (typeof sid !== "string" || (!owner && sid !== branch))
    return fail("Không có quyền", 403);
  const row = await sql(
    "SELECT data,rev FROM sites WHERE tenant=? AND id=?",
    tenant,
    sid,
  ).first();
  if (!row) return fail("Không có quyền", 403);
  if (owner && action === "invite" && name) {
    const key = id();
    await (await member(key, tenant, sid)).run();
    return reply({ key });
  }
  const all = JSON.parse(row.data),
    visible = owner ? all : all.filter((x) => x.k !== 4);
  if (action === "read") return reply({ data: visible, rev: row.rev });
  if (action !== "save") return fail("Không có quyền", 403);
  const next = body.data;
  if (!Array.isArray(next) || !next.every(valid))
    return fail(
      "Kiểm tra tên, ngày, giá và độ dài từng trường (tối đa 500 ký tự).",
    );
  if (!owner) {
    if (
      next.length < visible.length ||
      next.some(
        (x, i) =>
          x.k === 4 ||
          (visible[i] && x.k !== visible[i].k) ||
          (x.k === 3 && JSON.stringify(x) !== JSON.stringify(visible[i])),
      )
    )
      return fail(
        "Nhân viên chỉ được thêm hoặc sửa lịch hẹn và khách hàng",
        403,
      );
    next.push(...all.filter((x) => x.k === 4));
  }
  const data = JSON.stringify(next);
  if (new TextEncoder().encode(data).length > 900000)
    return fail("Chi nhánh đã đạt giới hạn 900 KB. Hãy sao lưu.");
  const result = await sql(
    "UPDATE sites SET data=?,rev=rev+1 WHERE tenant=? AND id=? AND rev=? AND EXISTS(SELECT 1 FROM members WHERE token=?)",
    data,
    tenant,
    sid,
    body.rev ?? -1,
    token,
  ).run();
  return result.meta.changes
    ? reply({ rev: row.rev + 1 })
    : fail(
        "Dữ liệu đã thay đổi. Đóng biểu mẫu và đồng bộ lại trước khi sửa.",
        409,
      );
}
export default {
  async fetch(req, env) {
    try {
      if (new URL(req.url).pathname.startsWith("/api/admin/"))
        return await admin(req, env, hash);
      return await handle(req, env);
    } catch {
      return Response.json(
        { error: "Không thể truy cập D1. Thử lại sau." },
        { status: 500 },
      );
    }
  },
};
