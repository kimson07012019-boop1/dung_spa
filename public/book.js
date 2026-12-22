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
      by("desk").hidden = true;
      by("gate").hidden = false;
      clearInterval(timer);
    }
    throw Error(result.error);
  }
  return result;
}
function restore(data) {
  appointments = data.appointments;
  services = data.services;
  spaName = data.spaName;
  bankInfo = data.bankInfo;
}
function metrics() {
  const active = appointments.filter((a) => a.usedSessions < a.totalSessions);
  const today = toLocalDateStr(new Date());
  by("brand").textContent = spaName;
  by("today").textContent = new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  by("metrics").innerHTML = [
    ["Lịch hôm nay", active.filter((a) => a.time.startsWith(today)).length],
    ["Gói đang dùng", active.length],
    ["Đã hoàn thành", appointments.length - active.length],
    [
      "Còn phải thu",
      formatMoney(appointments.reduce((v, a) => v + a.price - a.deposit, 0)),
    ],
  ]
    .map(
      ([name, value]) =>
        "<div>" + name + "<strong>" + value + "</strong></div>",
    )
    .join("");
}
async function saveAll() {
  by("desk").inert = true;
  by("sync").textContent = "Đang lưu…";
  try {
    const data = { appointments, services, spaName, bankInfo };
    const result = await request("save", { data, rev: version });
    snapshot = structuredClone(data);
    version = result.rev;
    metrics();
    checkUrgentReminders();
    populateMonthFilters();
    by("sync").textContent = "✓ Đã lưu";
    return true;
  } catch (err) {
    restore(structuredClone(snapshot));
    by("sync").textContent = "↻ Tải lại";
    alert(err.message || "Chưa lưu được. Kiểm tra mạng và tải lại trang.");
    return false;
  } finally {
    by("desk").inert = false;
  }
}
async function start() {
  try {
    const { rev, data } = await request("read");
    version = rev;
    snapshot = data || {
      appointments: [],
      services: DEFAULT_SERVICES,
      bankInfo: "",
      spaName: "Dung Spa",
    };
    restore(structuredClone(snapshot));
    by("gate").hidden = true;
    by("desk").hidden = false;
    renderQuickServices();
    switchTab("list");
    checkUrgentReminders();
    clearInterval(timer);
    timer = setInterval(() => {
      metrics();
      checkUrgentReminders();
    }, 60000);
  } catch (err) {
    if (err.message !== "Vui lòng đăng nhập lại.")
      by("error").textContent = err.message;
  }
}
by("signin").onsubmit = async (e) => {
  e.preventDefault();
  by("login").disabled = true;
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
    alert("Chưa đăng xuất được. Vui lòng thử lại.");
  }
}
