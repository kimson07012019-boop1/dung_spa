import { accountTables, authorize } from "./accounts.js";
const DEFAULT_SERVICES = [
  { name: "Gội đầu dưỡng sinh lẻ", sessions: 1, price: 150000 },
  {
    name: "Combo 10 buổi Gội đầu dưỡng sinh",
    sessions: 10,
    price: 1200000,
  },
  {
    name: "Liệu trình Chăm sóc da mặt (5 buổi)",
    sessions: 5,
    price: 1500000,
  },
  {
    name: "Liệu trình Điều trị mụn chuyên sâu (8 buổi)",
    sessions: 8,
    price: 2800000,
  },
  {
    name: "Liệu trình Triệt lông (10 buổi)",
    sessions: 10,
    price: 2000000,
  },
  { name: "Massage body thư giãn lẻ", sessions: 1, price: 300000 },
];

// Stock is stored in thousandths of a unit. Replay the movements on every
// save (including restores) so the displayed balance always matches the log.
function validInventory(items) {
  if (!Array.isArray(items)) return false;
  const ids = new Set();
  const units = new Set(["ml", "g", "cái", "lượt"]);
  const amount = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 999999999999;
  return items.every((p) => {
    if (
      !p ||
      typeof p.id !== "string" ||
      !/^[-\w]{1,80}$/.test(p.id) ||
      ids.has(p.id) ||
      typeof p.name !== "string" ||
      !p.name.trim() ||
      p.name.length > 120 ||
      !units.has(p.unit) ||
      !amount(p.quantity) ||
      !amount(p.dose) ||
      !p.dose ||
      (p.unit === "lượt" && p.dose !== 1000) ||
      !Number.isInteger(p.threshold) ||
      p.threshold < 0 ||
      p.threshold > 999999 ||
      !Array.isArray(p.history)
    )
      return false;
    ids.add(p.id);
    const step = p.unit === "g" || p.unit === "ml" ? 1 : 1000;
    if (p.dose % step !== 0) return false;
    let balance = 0;
    for (const h of p.history) {
      if (
        !h ||
        typeof h.date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(h.date) ||
        !Number.isFinite(Date.parse(h.date)) ||
        new Date(h.date).toISOString().slice(0, 10) !== h.date ||
        !Number.isSafeInteger(h.delta) ||
        !h.delta ||
        h.delta % step !== 0 ||
        (h.uses !== undefined &&
          (!Number.isSafeInteger(h.uses) ||
            h.uses < 1 ||
            h.delta >= 0 ||
            (-h.delta / step) % h.uses !== 0 ||
            (p.unit === "lượt" && h.uses !== -h.delta / step))) ||
        typeof h.note !== "string" ||
        h.note.length > 500
      )
        return false;
      balance += h.delta;
      if (!amount(balance)) return false;
    }
    return balance === p.quantity;
  });
}
function validDuration(entry) {
  if (entry.duration === undefined) return true;
  const [hour, minute] = entry.time.slice(11, 16).split(":").map(Number);
  return (
    Number.isInteger(entry.duration) &&
    entry.duration > 0 &&
    hour * 60 + minute + entry.duration <= 1440
  );
}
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
      validDuration(a) &&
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
      (a.visits === undefined ||
        (Array.isArray(a.visits) &&
          a.visits.length <= 10000 &&
          a.visits.every(
            (v) =>
              v &&
              count(v.session) &&
              typeof v.time === "string" &&
              validDuration(v) &&
              /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(v.time) &&
              Number.isFinite(Date.parse(v.time)) &&
              new Date(v.time + "Z").toISOString().slice(0, 16) === v.time,
          ))) &&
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
  if (!b) return error("Yêu cầu không hợp lệ.");
  schema ??= DB.batch([
    ...accountTables(DB),
    DB.prepare(
      "CREATE TABLE IF NOT EXISTS spa_book (id INTEGER PRIMARY KEY, rev INTEGER, data TEXT)",
    ),
    DB.prepare("INSERT OR IGNORE INTO spa_book VALUES(1,0,NULL)"),
  ]).catch((e) => {
    schema = null;
    throw e;
  });
  await schema;
  const user = await authorize(
    req,
    { DB, ADMIN_PASSWORD },
    hash,
    b,
    reply,
    error,
  );
  if (user instanceof Response) return user;
  async function read() {
    const row = await DB.prepare(
      "SELECT rev,data FROM spa_book WHERE id=1",
    ).first();
    const data = JSON.parse(row.data) || {
      appointments: [],
      inventory: [],
      services: DEFAULT_SERVICES,
      bankInfo: "",
      spaName: "LaHi Skinlab",
    };
    if (!data.spaName?.trim() || data.spaName.trim() === "Dung Spa")
      data.spaName = "LaHi Skinlab";
    return { rev: row.rev, data };
  }
  if (url.pathname === "/api/admin/read")
    return reply({ user, ...(await read()) });
  if (
    url.pathname !== "/api/admin/save" ||
    !valid(b.data) ||
    !Number.isSafeInteger(b.rev)
  )
    return error("Kiểm tra thông tin gói, ngày hẹn, số buổi và tiền đã trả.");
  if (!user.admin) {
    const { data, rev } = await read();
    if (rev !== b.rev)
      return error("Dữ liệu vừa thay đổi. Hãy đồng bộ lại.", 409);
    if (
      b.data.spaName !== data.spaName ||
      b.data.bankInfo !== data.bankInfo ||
      JSON.stringify(data.services) !== JSON.stringify(b.data.services)
    )
      return error(
        "Chỉ quản trị viên được thay đổi dịch vụ và thông tin spa.",
        403,
      );
  }
  const hasStockField = Object.hasOwn(b.data, "inventory");
  if (hasStockField && !validInventory(b.data.inventory))
    return error("Kiểm tra đơn vị, định mức và lịch sử tồn kho mỹ phẩm.");
  const data = JSON.stringify(b.data);
  if (new TextEncoder().encode(data).length > 900000)
    return error("Đã vượt 900 KB. Hãy sao lưu trước khi tiếp tục.");
  const r = await DB.prepare(
    // A tab opened with an older version of the app must not erase inventory.
    "UPDATE spa_book SET data=?, rev=rev+1 WHERE id=1 AND rev=? AND (?=1 OR COALESCE(json_array_length(data, '$.inventory'),0)=0)",
  )
    .bind(data, b.rev, hasStockField ? 1 : 0)
    .run();
  return r.meta.changes
    ? reply({ rev: b.rev + 1 })
    : error(
        "Thiết bị khác vừa lưu thay đổi. Hãy tải lại trang trước khi sửa.",
        409,
      );
}
