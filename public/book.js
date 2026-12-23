const APP_NAME = "LaHi Skinlab";
// Keep a business name chosen by the owner when opening a legacy backup.
function businessName(name) {
  return typeof name !== "string" || !name.trim() || name.trim() === "Dung Spa"
    ? APP_NAME
    : name;
}
const by = (id) => document.getElementById(id);
const escapeText = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
let version, snapshot, timer;
async function request(path, body = {}) {
  const response = await fetch("/api/admin/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== "login") {
      if (!by("desk").hidden) location.reload();
      document.querySelectorAll("dialog[open]").forEach((d) => d.close());
      by("desk").hidden = true;
      by("gate").hidden = false;
      clearInterval(timer);
    }
    throw Error(result.error);
  }
  return result;
}
function restore(data) {
  inventory = data.inventory ?? [];
  appointments = data.appointments;
  services = data.services;
  spaName = businessName(data.spaName);
  bankInfo = data.bankInfo;
}

let toastTimer;
function notify(text) {
  const el = by("toast");
  clearTimeout(toastTimer);
  el.textContent = text;
  el.hidden = false;
  toastTimer = setTimeout(() => (el.hidden = true), 2400);
}
function metrics() {
  const active = appointments.filter((a) => a.usedSessions < a.totalSessions);
  by("brand").title = spaName;
  by("today").textContent = new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const low = inventory.filter(
    (p) => Math.floor(p.quantity / p.dose) <= p.threshold,
  ).length;
  by("low-count").hidden = !low;
  by("low-count").textContent = low;
  by("low-count").title = low + " mỹ phẩm sắp hết hoặc đã hết";
  by("metrics").innerHTML = [
    ["Đang sử dụng", active.length + " gói"],
    ["Đã hoàn thành", appointments.length - active.length + " gói"],
    [
      "Cần thu",
      formatMoney(appointments.reduce((v, a) => v + (a.price - a.deposit), 0)),
    ],
  ]
    .map(
      ([name, value]) =>
        "<div>" + name + "<strong>" + value + "</strong></div>",
    )
    .join("");
}
function bookData() {
  return { appointments, services, spaName, bankInfo, inventory };
}
let saving = false;
async function saveAll() {
  if (saving) return false;
  saving = true;
  by("desk").inert = true;
  const openDialogs = [...document.querySelectorAll("dialog[open]")];
  openDialogs.forEach((d) => (d.inert = true));
  try {
    const data = structuredClone(bookData());
    const result = await request("save", { data, rev: version });
    snapshot = data;
    version = result.rev;
  } catch (err) {
    restore(structuredClone(snapshot));
    await appNotice(
      err.message || "Chưa lưu được. Kiểm tra mạng rồi tải lại trang.",
    );
    return false;
  } finally {
    saving = false;
    by("desk").inert = false;
    openDialogs.forEach((d) => (d.inert = false));
  }
  metrics();
  checkUrgentReminders();
  populateMonthFilters();
  notify("Đã lưu thay đổi");
  return true;
}
async function start() {
  try {
    const { rev, data, user } = await request("read");
    by("gate").hidden = true;
    by("desk").hidden = false;
    applyUser(user);
    if (user.temporary) {
      showPassword();
      return;
    }
    version = rev;
    snapshot = data;
    restore(structuredClone(snapshot));
    renderQuickServices();
    switchTab("home");
    metrics();
    checkUrgentReminders();
    clearInterval(timer);
    timer = setInterval(() => {
      metrics();
      checkUrgentReminders();
      if (currentTab === "home") refreshToday();
    }, 60000);
  } catch (err) {
    if (err.message !== "Vui lòng đăng nhập lại.")
      by("error").textContent = err.message;
  }
}
by("signin").onsubmit = async (e) => {
  e.preventDefault();
  by("login").disabled = true;
  by("login").setAttribute("aria-busy", "true");
  by("error").textContent = "";
  try {
    await request("login", {
      email: by("email").value,
      password: by("key").value,
    });
    by("key").value = "";
    await start();
  } catch (err) {
    by("error").textContent = err.message;
  } finally {
    by("login").disabled = false;
    by("login").removeAttribute("aria-busy");
  }
};
by("eye").onclick = () => {
  const show = by("key").type === "password";
  by("key").type = show ? "text" : "password";
  by("eye").setAttribute("aria-pressed", show);
  by("eye").setAttribute("aria-label", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
};
async function logout() {
  try {
    await request("logout");
    location.reload();
  } catch (e) {
    await appNotice("Chưa đăng xuất được. Vui lòng thử lại.");
  }
}
