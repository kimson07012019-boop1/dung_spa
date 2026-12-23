let appointments = [],
  services = [],
  spaName = APP_NAME,
  bankInfo = "";
let calDate = new Date();
let selectedDateStr = toLocalDateStr(new Date());
let activeMsgAptId = null;

function toLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatMoney(num) {
  return Number(num || 0).toLocaleString("vi-VN") + " đ";
}

function formatDateTime(dtStr, duration) {
  if (!dtStr) return "Chưa chốt ngày";
  const d = new Date(dtStr);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const yy = d.getFullYear();
  return `${hh}:${mm}${duration ? "–" + clockText(minutesOf(dtStr) + duration) : ""} - ${dd}/${mo}/${yy}`;
}

function formatTimeOnly(dtStr) {
  const d = new Date(dtStr);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

let inventory = [],
  currentTab = "cal",
  previousTab = "cal";
const glyph = {
  info: "M12 2a10 10 0 1 0 .01 0M12 11v6m0-10v.5",
  ...studioIcons,
  lock: "M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2M12 14v3",
  home: "M2 11 11 3q1-1 2 0l9 8M4 10v10q0 1 1 1h5v-7h4v7h5q1 0 1-1V10",
  arrow: "M3 12h17m-6-6 6 6-6 6",
  calendarPlus:
    "M6 4h12q3 0 3 3v11q0 3-3 3H6q-3 0-3-3V7q0-3 3-3M7 2v4m10-4v4M3 9h18m-9 3v6m-3-3h6",
  coins: "M20 6c0 5-16 5-16 0s16-5 16 0v12c0 5-16 5-16 0V6m0 6c0 5 16 5 16 0",
  heart: "M12 21 3.7 12.4C-2 6.3 7-1.5 12 5.8c5-7.3 14 .5 8.3 6.6Z",

  calendar:
    "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3M7 2v4m10-4v4M3 9h18M7 13h1m4 0h1m4 0h.1M7 17h1m4 0h1",
  users:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8m7 0a4 4 0 0 1 0 8m1 3q5 .6 5 6",
  bottle:
    "M8 8h8a2 2 0 0 1 2 2v11H6V10a2 2 0 0 1 2-2M10 8V5h4v3M12 5V2H8m4 0h6l2 2M6 12h12M6 18h12",
  chart: "M3 3v17h18M8 15v-4m5 4V5m5 10V8",
  settings:
    "M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  plus: "M5 12h14M12 5v14",
  bell: "M5 10a7 7 0 0 1 14 0v3l2 4H3l2-4Zm5 10q2 3 4 0",
  refresh: "M3 11a9 9 0 0 1 15-5l3 3m0-6v6h-6m6 4a9 9 0 0 1-15 5l-3-3m0 6v-6h6",
  logout: "M11 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6m-1-9h11m-5-5 5 5-5 5",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  search: "M10 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14m5 12 6 6",
  download: "M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5",
  prev: "M15 6l-6 6 6 6",
  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 6v6l4 2",
  next: "M9 6l6 6-6 6",
  close: "M6 6l12 12M6 18L18 6",
  edit: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4",
  trash: "M4 6h16M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7",
};
function icon(key) {
  return (
    '<svg class="line-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    glyph[key] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("[data-i]")
  .forEach((i) => (i.outerHTML = icon(i.dataset.i)));
document.querySelectorAll(".close-btn").forEach((b) => {
  b.innerHTML = icon("close");
  b.setAttribute("aria-label", "Đóng");
});
function openModal(id) {
  by(id).showModal();
}
function closeModal(id) {
  by(id).close();
}
function switchTab(tab) {
  if (tab === "add" && currentTab !== "add") previousTab = currentTab;
  currentTab = tab;
  by("heading").textContent = {
    home: "Chào bạn 👋",
    list: "Khách & liệu trình",
    cal: "Lịch hẹn",
    stock: "Kho mỹ phẩm",
    rev: "Doanh thu",
    set: "Cài đặt",
    add: "Đặt lịch mới",
  }[tab];
  document.title =
    (tab === "home" ? "Tổng quan" : by("heading").textContent) +
    " · " +
    APP_NAME;
  by("desk").classList.toggle("at-home", tab === "home");
  by("suggestions").hidden = true;
  if (tab === "home") {
    by("quick-query").value = "";
    renderHome();
  }
  by("nav-add").hidden = !["list", "cal"].includes(tab);
  by("cancel-add").hidden = tab !== "add";
  by("new-stock").hidden = tab !== "stock";
  by("desk").classList.toggle("booking-mode", tab === "add");
  document
    .querySelectorAll(".tab-content")
    .forEach((e) => e.classList.toggle("active", e.id === "tab-" + tab));
  document.querySelectorAll(".sidebar nav button").forEach((e) => {
    const active = e.id === "nav-" + (tab === "add" ? previousTab : tab);
    e.classList.toggle("active", active);
    if (active) e.setAttribute("aria-current", "page");
    else e.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
  if (tab === "cal") renderCalendar();
  if (tab === "stock") renderStock();
  if (tab === "list") {
    populateMonthFilters();
    renderAppointments();
  }
  if (tab === "rev") {
    populateMonthFilters();
    renderRevenue();
  }
  if (tab === "set") {
    renderServiceSettings();
    loadAccounts();
    by("bank-info").value = bankInfo;
    by("spa-name").value = spaName;
  }
}
function waiting(a) {
  return (
    a.usedSessions < a.totalSessions &&
    a.visits?.at(-1)?.time === a.time.slice(0, 16)
  );
}
function pending(a) {
  return a.usedSessions < a.totalSessions && !waiting(a);
}
function dailyStockHTML(date) {
  const used = inventory
    .map((p) => ({
      product: p,
      amount: p.history
        .filter((h) => h.date === date && h.uses)
        .reduce((n, h) => n + h.uses, 0),
    }))
    .filter((x) => x.amount);
  if (!used.length) return "";
  return (
    '<div class="card usage"><h2>' +
    icon("bottle") +
    "Mỹ phẩm đã dùng</h2>" +
    used
      .map(
        ({ product: p, amount }) =>
          "<button onclick=\"switchTab('stock')\"><span>" +
          escapeText(p.name) +
          "<small>Hiện còn " +
          stockUses(p) +
          " lượt</small></span><b>" +
          amount.toLocaleString("vi-VN") +
          " lượt" +
          "</b></button>",
      )
      .join("") +
    "</div>"
  );
}
function checkUrgentReminders() {
  const now = Date.now();
  const upcoming = appointments
    .filter(
      (a) =>
        pending(a) &&
        Date.parse(a.time) > now &&
        Date.parse(a.time) - now <= 8 * 3600000,
    )
    .sort((a, b) => a.time.localeCompare(b.time));
  by("reminders").querySelector("span").hidden = !upcoming.length;
  by("urgent-banner").innerHTML =
    upcoming
      .map(
        (a) =>
          `<button class="entry-row" onclick="closeModal('urgent');openAppointment('${a.id}')"><b>${formatTimeOnly(a.time)}</b><span>${escapeText(a.name)}<small>${escapeText(a.service)} · Buổi ${a.usedSessions + 1}/${a.totalSessions}</small></span>${icon("next")}</button>`,
      )
      .join("") || '<p class="hint">Không có lịch hẹn trong 8 giờ tới.</p>';
}
function populateMonthFilters() {
  const months = new Set();
  const curM = toLocalDateStr(new Date()).slice(0, 7);
  months.add(curM);
  appointments.forEach((a) => {
    if (a.time) {
      months.add(a.time.slice(0, 7));
      for (const v of a.visits || []) months.add(v.time.slice(0, 7));
      months.add(a.saleMonth || a.time.slice(0, 7));
    }
  });
  const sorted = Array.from(months).sort().reverse();

  const fMonth = document.getElementById("filter-month");
  const prevF = fMonth.value;
  fMonth.innerHTML =
    '<option value="all">Tất cả các tháng</option>' +
    sorted
      .map(
        (m) =>
          `<option value="${m}">Tháng ${m.split("-")[1]}/${m.split("-")[0]}</option>`,
      )
      .join("");
  if (prevF && sorted.includes(prevF)) fMonth.value = prevF;
  else fMonth.value = "all";

  const rMonth = document.getElementById("rev-month-select");
  const prevR = rMonth.value;
  const salesMonths = sorted.filter(
    (m) =>
      m === curM ||
      appointments.some((a) => (a.saleMonth || a.time.slice(0, 7)) === m),
  );
  rMonth.innerHTML = salesMonths
    .map(
      (m) =>
        `<option value="${m}">Tháng ${m.split("-")[1]}/${m.split("-")[0]}</option>`,
    )
    .join("");
  rMonth.value = salesMonths.includes(prevR) ? prevR : curM;
}

function currentDay() {
  return toLocalDateStr(new Date());
}
function bookDay(date, slot, duration = 60) {
  resetForm();
  const d = new Date();
  const hour =
    date === currentDay() ? Math.max(9, Math.min(23, d.getHours() + 1)) : 9;
  by("inp-time").value =
    date + "T" + (slot || String(hour).padStart(2, "0") + ":00");
  switchTab("add");
  syncEnd(by("inp-time"), duration);
}
function checkTimeConflict() {
  const time = by("inp-time").value;
  const close = appointments.filter(
    (a) =>
      a.id !== by("edit-id").value &&
      pending(a) &&
      overlaps(a, time, readDuration(by("inp-time"))),
  );
  const box = by("conflict-warning");
  box.hidden = !close.length;
  box.textContent = close.length
    ? "Trùng thời gian với " +
      close
        .map(
          (a) => a.name + " (" + formatDateTime(a.time, slotDuration(a)) + ")",
        )
        .join(", ")
    : "";
}
function resetForm() {
  by("booking").reset();
  by("edit-id").value = "";
  by("conflict-warning").hidden = true;
  resetBasket();
  renderQuickServices();
  const customers = new Map(appointments.map((a) => [a.name, a.phone]));
  by("people").innerHTML = Array.from(
    customers,
    ([name, phone]) =>
      `<option value="${escapeText(name)}">${escapeText(phone)}</option>`,
  ).join("");
  calcRemain();
}
by("inp-name").onchange = () => {
  const match = appointments.filter((a) => a.name === by("inp-name").value);
  if (!by("inp-phone").value && new Set(match.map((a) => a.phone)).size === 1)
    by("inp-phone").value = match[0].phone;
};
function editAppointment(id) {
  const a = appointments.find((v) => v.id === id);
  closeModal("profile");
  resetForm();
  switchTab("add");
  by("heading").textContent = "Chỉnh sửa lịch hẹn";
  by("edit-id").value = a.id;
  for (const key of ["name", "phone", "time", "deposit"])
    by("inp-" + key).value = a[key];
  const venue = Array.from(by("venue").options).find(
    (o) => a.address === o.value || a.address.startsWith(o.value + " · "),
  );
  if (venue) by("venue").value = venue.value;
  by("inp-address").value = venue
    ? a.address.slice(venue.value.length + 3)
    : a.address === "Tại Spa"
      ? ""
      : a.address;
  resetBasket(a);
  syncEnd(by("inp-time"), a.duration || 60);
}
async function saveAppointment() {
  const time = by("inp-time").value,
    name = by("inp-name").value.trim(),
    phone = by("inp-phone").value.trim();
  const address = [by("venue").value, by("inp-address").value.trim()]
    .filter(Boolean)
    .join(" · ");
  const duration = readDuration(by("inp-time"));
  if (!duration) return appNotice("Chọn giờ kết thúc sau giờ bắt đầu.");
  let paid = +by("inp-deposit").value;
  if (!name || !phone || !basket.length)
    return appNotice("Nhập tên, số điện thoại và chọn dịch vụ.");
  if (paid > basketTotal()) return appNotice("Tiền đã thu vượt tổng giá trị.");
  const existing = appointments.find((a) => a.id === by("edit-id").value);
  const rows = [];
  for (const item of basket) {
    const { price, sessions: totalSessions, used: usedSessions } = item;
    const service = item.name.trim();
    if (
      !service ||
      price < 1 ||
      totalSessions < 1 ||
      usedSessions > totalSessions
    )
      return appNotice("Kiểm tra tên, giá và số buổi của từng dịch vụ.");
    if (existing?.visits?.some((v) => v.session > usedSessions))
      return appNotice("Số buổi không thể nhỏ hơn lịch sử đã xác nhận.");
    const deposit = Math.min(price, paid);
    paid -= deposit;
    rows.push({
      duration,
      name,
      phone,
      time,
      address,
      price,
      totalSessions,
      usedSessions,
      service,
      deposit,
    });
  }
  if (existing) {
    existing.saleMonth ||= existing.time.slice(0, 7);
    Object.assign(existing, rows[0]);
  } else
    for (const data of rows)
      appointments.push({
        ...data,
        id: crypto.randomUUID(),
        saleMonth: time.slice(0, 7),
        history: [],
        visits: [],
      });
  if (!(await saveAll())) return;
  selectedDateStr = time.slice(0, 10);
  calDate = new Date(selectedDateStr + "T12:00");
  by("filter-status").value = "all";
  by("filter-month").value = "all";
  by("search-box").value = "";
  switchTab(
    previousTab === "home"
      ? "cal"
      : previousTab === "rev"
        ? "list"
        : previousTab,
  );
}
function renderAppointments() {
  const query = by("search-box").value.toLowerCase().trim();
  const month = by("filter-month").value,
    filter = by("filter-status").value;
  const returning = filter === "repeat" ? returnStats().repeat : null;
  const rows = appointments
    .filter(
      (a) =>
        [a.name, a.phone, a.service].join(" ").toLowerCase().includes(query) &&
        (month === "all" ||
          a.time.startsWith(month) ||
          a.visits?.some((v) => v.time.startsWith(month))) &&
        {
          all: true,
          unpaid: a.deposit < a.price,
          repeat: returning?.has(phoneKey(a.phone)),
          active_course: a.usedSessions < a.totalSessions,
          finished: a.usedSessions >= a.totalSessions,
          waiting: waiting(a),
        }[filter],
    )
    .sort(
      (a, b) =>
        Number(pending(b)) - Number(pending(a)) ||
        a.time.localeCompare(b.time, "vi"),
    );
  by("apt-list-container").innerHTML = rows.length
    ? `<div class="cols record-head"><span>Khách hàng</span><span>Liệu trình</span><span>Lịch hẹn</span><span>Thanh toán</span></div>` +
      rows
        .map((a) => {
          const due = a.price - a.deposit;
          return `<button class="apt-item cols" onclick="openAppointment('${a.id}')">
 <span class="customer">${face(a.phone)}<span><b>${escapeText(a.name)}</b><small>${escapeText(a.phone)}</small></span></span>
 <span class="course"><b>${escapeText(a.service)}</b><small><progress value="${a.usedSessions}" max="${a.totalSessions}"></progress> ${a.usedSessions}/${a.totalSessions} buổi</small></span>
 <span class="slot">${pending(a) ? formatDateTime(a.time, slotDuration(a)) : waiting(a) ? "Chờ đặt lịch" : "Đã hoàn thành"}</span>
 <span class="payment ${due ? "outstanding" : ""}">${due ? "Nợ " + formatMoney(due) : "Đã thu đủ"}</span>${icon("next")}</button>`;
        })
        .join("")
    : `<div class="empty-state">${icon("users")}<h3>${appointments.length ? "Không có hồ sơ phù hợp" : "Chưa có liệu trình"}</h3><button class="link" onclick="${appointments.length ? "clearSearch()" : "bookDay(currentDay())"}">${appointments.length ? "Bỏ bộ lọc" : "Đặt lịch cho khách đầu tiên"}</button></div>`;
}
function clearSearch() {
  by("search-box").value = "";
  by("filter-status").value = "all";
  by("filter-month").value = "all";
  renderAppointments();
}
function openAppointment(id) {
  const a = appointments.find((x) => x.id === id);
  if (!a) return;
  const due = a.price - a.deposit,
    done = a.usedSessions >= a.totalSessions;
  by("profile").innerHTML =
    `<div class="modal-head"><h2>${escapeText(a.name)}</h2><button class="close-btn" aria-label="Đóng" onclick="closeModal('profile')">${icon("close")}</button></div>
 <a href="tel:${escapeText(a.phone)}">${escapeText(a.phone)}</a><div class="service-info">
 <b>${escapeText(a.service)}</b>
 <div class="apart"><span>Đã làm ${a.usedSessions}/${a.totalSessions} buổi</span><b>${done ? "Hoàn thành" : "Còn " + (a.totalSessions - a.usedSessions) + " buổi"}</b></div>
 <progress value="${a.usedSessions}" max="${a.totalSessions}"></progress></div>
 <p class="time-info">${icon("calendar")}${pending(a) ? "Lịch hẹn · " + formatDateTime(a.time, slotDuration(a)) : done ? "Đã hoàn thành" : "Chưa đặt buổi tiếp theo"}</p>
 <p class="hint">${escapeText(a.address)}</p>
 <div class="amounts"><span>Giá gói<b>${formatMoney(a.price)}</b></span><span>Đã thu<b>${formatMoney(a.deposit)}</b></span><span>Còn nợ<b>${formatMoney(due)}</b></span></div>
 ${a.history.length ? `<details><summary>Lịch sử thực hiện (${a.history.length})</summary>${a.history.map((h) => "<p>" + escapeText(h) + "</p>").join("")}</details>` : ""}
 <div class="apt-actions">
 ${done ? "" : waiting(a) ? `<button class="btn btn-primary full" onclick="nextVisit('${id}')">Đặt buổi ${a.usedSessions + 1}</button>` : `<button class="btn btn-primary full btn-session" onclick="completeOneSession('${id}')">Hoàn thành buổi ${a.usedSessions + 1}</button>`}
 <button class="btn" onclick="openMsgModal('${id}')">Tin nhắn</button>
 ${due ? `<button class="btn" onclick="markPaidFull('${id}')">Thu đủ tiền</button>` : ""}
 <button class="btn" onclick="editAppointment('${id}')">Sửa</button>
 <button class="btn btn-del" aria-label="Xóa hồ sơ" onclick="deleteAppointment('${id}')">${icon("trash")}</button>
 </div>`;
  if (!by("profile").open) openModal("profile");
}
function updateViews() {
  renderAppointments();
  if (currentTab === "rev") renderRevenue();
  if (currentTab === "cal") renderCalendar();
  if (currentTab === "home") renderHome();
}
function nextVisit(id) {
  closeModal("profile");
  const a = appointments.find((x) => x.id === id);
  by("next-apt-id").value = id;
  by("next-apt-time").value = "";
  syncEnd(by("next-apt-time"), a.duration || 60);
  by("next-apt-desc").textContent =
    a.name +
    " · Buổi " +
    (a.usedSessions + 1) +
    "/" +
    a.totalSessions +
    " · " +
    a.service;
  openModal("modal-next-apt");
}
async function completeOneSession(id) {
  const a = appointments.find((x) => x.id === id);
  if (!a || !pending(a)) return;
  const session = a.usedSessions + 1;
  if (
    !(await appConfirm(
      "Hoàn thành buổi " + session + "/" + a.totalSessions + "?",
      a.name + " · " + a.service,
      "Hoàn thành",
      "lotus",
    ))
  )
    return;
  const updates = await chooseStockUsage();
  if (!updates) return;
  try {
    applyStockUsage(
      updates,
      (a.name + " · Buổi " + session + " · " + a.service).slice(0, 420),
      a.time.slice(0, 10),
    );
  } catch (e) {
    return appNotice(e.message);
  }
  a.usedSessions = session;
  a.visits ??= [];
  a.visits.push({
    duration: slotDuration(a),
    time: a.time.slice(0, 16),
    session,
  });
  const products = updates.map(
    (u) => inventory.find((p) => p.id === u.id).name + " × " + u.uses,
  );
  a.history.push(
    (
      "Buổi " +
      session +
      " · " +
      formatDateTime(a.time, slotDuration(a)) +
      (products.length ? " · " + products.join(", ") : "")
    ).slice(0, 2000),
  );
  if (!(await saveAll())) return;
  closeModal("profile");
  updateViews();
  if (session < a.totalSessions) nextVisit(id);
  else notify("Đã hoàn thành liệu trình");
}
async function saveNextAppointmentTime() {
  const a = appointments.find((x) => x.id === by("next-apt-id").value),
    time = by("next-apt-time").value;
  if (!a || !time || time <= a.time.slice(0, 16))
    return appNotice("Chọn giờ hẹn sau buổi vừa hoàn thành.");
  const duration = readDuration(by("next-apt-time"));
  if (!duration) return appNotice("Chọn giờ kết thúc sau giờ bắt đầu.");
  if (
    appointments.some(
      (x) => x.id !== a.id && pending(x) && overlaps(x, time, duration),
    ) &&
    !(await appConfirm(
      "Trùng giờ hẹn",
      "Buổi này trùng thời gian với một lịch khác. Bạn vẫn muốn đặt lịch?",
      "Vẫn đặt lịch",
      "clock",
    ))
  )
    return;
  a.saleMonth ||= a.time.slice(0, 7);
  a.time = time;
  a.duration = duration;
  if (!(await saveAll())) return;
  closeModal("modal-next-apt");
  selectedDateStr = time.slice(0, 10);
  calDate = new Date(selectedDateStr + "T12:00");
  updateViews();
}
async function markPaidFull(id) {
  const a = appointments.find((x) => x.id === id);
  if (
    !a ||
    !(await appConfirm(
      "Xác nhận thu đủ tiền",
      "Bạn đã nhận thêm " +
        formatMoney(a.price - a.deposit) +
        " từ " +
        a.name +
        " cho gói " +
        a.service +
        "?",
      "Đã nhận tiền",
      "coins",
    ))
  )
    return;
  a.deposit = a.price;
  if (!(await saveAll())) return;
  updateViews();
  openAppointment(id);
}
async function deleteAppointment(id) {
  const a = appointments.find((x) => x.id === id);
  if (
    !a ||
    !(await appConfirm(
      "Xóa hồ sơ liệu trình?",
      a.name +
        " · " +
        a.service +
        "\n\nLịch hẹn và doanh thu của gói này sẽ bị xóa. Mỹ phẩm đã dùng sẽ không được hoàn kho.",
      "Xóa hồ sơ",
      "trash",
      true,
    ))
  )
    return;
  appointments = appointments.filter((x) => x.id !== id);
  if (!(await saveAll())) return;
  closeModal("profile");
  updateViews();
}
function renderRevenue() {
  const selected = by("rev-month-select").value;
  const groups = new Map([
    [currentDay().slice(0, 7), { total: 0, paid: 0, items: [] }],
  ]);
  for (const a of appointments) {
    const key = a.saleMonth || a.time.slice(0, 7);
    if (!groups.has(key)) groups.set(key, { total: 0, paid: 0, items: [] });
    const group = groups.get(key);
    group.total += a.price;
    group.paid += a.deposit;
    group.items.push(a);
  }
  const { total = 0, paid = 0, items = [] } = groups.get(selected) || {};
  by("sales-metrics").innerHTML =
    `<div>Giá trị ${items.length} gói<strong id="stat-total">${formatMoney(total)}</strong></div><div>Đã thu<strong id="stat-paid">${formatMoney(paid)}</strong></div><div>Còn nợ<strong id="stat-unpaid">${formatMoney(total - paid)}</strong></div>`;
  const max = Math.max(1, ...Array.from(groups.values(), (g) => g.total));
  by("yearly-breakdown").innerHTML = [...groups.keys()]
    .sort()
    .reverse()
    .map((k) => {
      const v = groups.get(k);
      return `<button class="sale-row" aria-pressed="${k === selected}" data-month="${k}"><span>${k.split("-").reverse().join("/")}</span><span class="bars"><span style="width:${(100 * v.paid) / max}%"></span><span style="width:${(100 * (v.total - v.paid)) / max}%"></span></span><b>${formatMoney(v.total)}</b></button>`;
    })
    .join("");
  by("debt-list").innerHTML =
    items
      .filter((a) => a.deposit < a.price)
      .map(
        (a) =>
          `<button class="entry-row" onclick="openAppointment('${a.id}')"><span>${escapeText(a.name)}<small>${escapeText(a.service)}</small></span><b>${formatMoney(a.price - a.deposit)}</b>${icon("next")}</button>`,
      )
      .join("") || '<p class="hint">Không có khoản nợ trong tháng này.</p>';
}
by("yearly-breakdown").onclick = (e) => {
  const item = e.target.closest("[data-month]");
  if (item) {
    by("rev-month-select").value = item.dataset.month;
    renderRevenue();
  }
};
function openMsgModal(id) {
  activeMsgAptId = id;
  by("mtab-confirm").disabled = !pending(appointments.find((a) => a.id === id));
  switchMsgTemplate("course");
  openModal("modal-msg");
}

function switchMsgTemplate(type) {
  const a = appointments.find((x) => x.id === activeMsgAptId);
  if (!a) return;

  document
    .getElementById("mtab-course")
    .classList.toggle("active", type === "course");
  document
    .getElementById("mtab-confirm")
    .classList.toggle("active", type === "confirm");

  const totalS = Number(a.totalSessions || 1);
  const usedS = Number(a.usedSessions || 0);
  const remainS = Math.max(0, totalS - usedS);
  const remainMoney = Math.max(0, a.price - a.deposit);

  let msg = "";
  if (type === "course") {
    msg = `Chào ${a.name}, ${spaName} gửi bạn cập nhật tiến độ liệu trình chăm sóc của mình nhé:
`;
    msg += `Dịch vụ: ${a.service}
`;
    msg += `✅ Đã thực hiện: ${usedS}/${totalS} buổi
`;
    msg += `✨ Số buổi còn lại: ${remainS} buổi
`;
    if (pending(a)) {
      msg += `⏰ Lịch hẹn buổi tiếp theo: ${formatDateTime(a.time, slotDuration(a))}
`;
    }
    if (remainMoney > 0) {
      msg += `💰 Tiền gói còn lại: ${formatMoney(remainMoney)}
`;
    }
    msg += `Cảm ơn ${a.name} đã luôn tin tưởng và đồng hành cùng ${spaName}!`;
  } else {
    const nextSessionNum = Math.min(totalS, usedS + 1);
    msg = `Chào ${a.name}, ${spaName} xin nhắc lịch hẹn chăm sóc của bạn:
`;
    msg += `⏰ Thời gian: ${formatDateTime(a.time, slotDuration(a))}
`;
    msg += `Dịch vụ: ${a.service} (Buổi thứ ${nextSessionNum}/${totalS})
`;
    msg += `📍 Địa điểm: ${a.address}
`;
    if (remainMoney > 0) {
      msg += `💰 Số tiền gói còn lại: ${formatMoney(remainMoney)}
`;
      if (bankInfo)
        msg += `🏦 STK chuyển khoản: ${bankInfo}
`;
    }
    msg += `Bạn xác nhận giúp Spa để bên mình chuẩn bị phòng và kỹ thuật viên chu đáo nhất nhé!`;
  }

  document.getElementById("msg-preview").value = msg;
}

async function copyMessage() {
  try {
    await navigator.clipboard.writeText(by("msg-preview").value);
    closeModal("modal-msg");
    notify("Đã sao chép tin nhắn");
  } catch {
    by("msg-preview").select();
    appNotice("Hãy chọn Sao chép để lưu nội dung.");
  }
}
let serviceIndex = -1;
function renderServiceSettings() {
  by("service-settings-list").innerHTML =
    services
      .map(
        (s, i) =>
          `<div class="entry-row"><span>${escapeText(s.name)}<small>${s.sessions} buổi · ${formatMoney(s.price)}</small></span><button class="icon-btn" aria-label="Sửa dịch vụ" onclick="editService(${i})">${icon("edit")}</button><button class="icon-btn" aria-label="Xóa dịch vụ" onclick="removeService(${i})">${icon("trash")}</button></div>`,
      )
      .join("") || "<p>Chưa có gói dịch vụ.</p>";
}
function editService(i = -1) {
  serviceIndex = i;
  by("service-title").textContent =
    i < 0 ? "Thêm gói dịch vụ" : "Sửa gói dịch vụ";
  const s = services[i];
  for (const field of ["name", "sessions", "price"])
    by("new-srv-" + field).value =
      s?.[field] ?? (field === "sessions" ? 1 : "");
  openModal("srv");
}
async function saveService() {
  const entry = {
    name: by("new-srv-name").value.trim(),
    sessions: +by("new-srv-sessions").value,
    price: +by("new-srv-price").value,
  };
  if (!entry.name) return appNotice("Nhập tên gói dịch vụ.");
  services[serviceIndex < 0 ? services.length : serviceIndex] = entry;
  if (await saveAll()) {
    closeModal("srv");
    renderServiceSettings();
  }
}
async function removeService(i) {
  if (
    !(await appConfirm(
      "Xóa gói dịch vụ?",
      "Gói “" +
        services[i].name +
        "” sẽ bị gỡ khỏi danh sách chọn nhanh. Các lịch đã đặt vẫn được giữ nguyên.",
      "Xóa gói",
      "trash",
      true,
    ))
  )
    return;
  services.splice(i, 1);
  if (await saveAll()) renderServiceSettings();
}
async function saveSpaInfo() {
  spaName = by("spa-name").value.trim() || APP_NAME;
  bankInfo = by("bank-info").value.trim();
  await saveAll();
}
async function exportData(download) {
  const json = JSON.stringify(bookData());
  if (download) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    a.download = "LaHi-Skinlab-" + currentDay() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  } else {
    try {
      await navigator.clipboard.writeText(json);
      notify("Đã sao chép bản sao lưu");
    } catch {
      appNotice("Không thể sao chép. Vui lòng chọn Tải bản sao.");
    }
  }
}
async function loadBackup(input) {
  if (!input.files.length) return;
  if (input.files[0].size > 950000) {
    input.value = "";
    by("import-text").value = "";
    return appNotice("Tệp vượt giới hạn dung lượng.");
  }
  by("import-text").value = await input.files[0].text();
}
async function importData() {
  let imported;
  try {
    const parsed = JSON.parse(by("import-text").value);
    if (!Array.isArray(parsed.appointments) || !Array.isArray(parsed.services))
      throw Error();
    imported = {
      appointments: parsed.appointments.map((a) => ({
        ...a,
        history: a.history || [],
        saleMonth: a.saleMonth || String(a.time).slice(0, 7),
      })),
      services: parsed.services,
      spaName: parsed.spaName || APP_NAME,
      bankInfo: parsed.bankInfo || "",
      inventory: parsed.inventory === undefined ? inventory : parsed.inventory,
    };
    if (
      !(await appConfirm(
        "Khôi phục dữ liệu?",
        parsed.inventory === undefined
          ? "Bản cũ không có kho mỹ phẩm. Giữ kho hiện tại và thay thế lịch, dịch vụ cùng thông tin spa?"
          : "Thay toàn bộ dữ liệu gồm cả kho mỹ phẩm bằng bản sao lưu?",
        "Khôi phục",
        "refresh",
        true,
      ))
    )
      return;
  } catch {
    appNotice("Bản sao lưu không hợp lệ.");
    return;
  }
  restore(imported);
  if (!(await saveAll())) return;
  closeModal("modal-import");
  by("import-text").value = by("restore-file").value = "";
  switchTab("cal");
}
start();
