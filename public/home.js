// Share the calendar's completed visits, including those with a follow-up booked.
function showToday() {
  calendarMode = "week";
  calDate = new Date();
  selectedDateStr = currentDay();
  switchTab("cal");
}
function showClients(status = "all", query = "") {
  by("filter-month").value = "all";
  by("filter-status").value = status;
  by("search-box").value = query;
  switchTab("list");
}

function phoneKey(phone) {
  return (
    phone.replace(/[^0-9]/g, "").replace(/^84(?=\d{9}$)/, "0") || phone.trim()
  );
}
function face(phone) {
  const key = phoneKey(phone);
  let n = 0;
  for (const ch of key) n = (n * 31 + ch.charCodeAt(0)) % 3;
  return '<span aria-hidden="true" class="face face-' + (n + 1) + '"></span>';
}
function returnStats() {
  const counts = new Map();
  for (const a of appointments) {
    const key = phoneKey(a.phone);
    if (a.usedSessions)
      counts.set(key, (counts.get(key) || 0) + a.usedSessions);
  }
  const repeat = new Set(
    [...counts.keys()].filter((key) => counts.get(key) > 1),
  );
  return { repeat, total: counts.size };
}
function homeRow(a, content) {
  return (
    '<button type="button" class="home-item" data-profile="' +
    escapeText(a.id) +
    '">' +
    content +
    "</button>"
  );
}
function refreshToday() {
  // Preserve chart focus and scroll position while updating time-sensitive badges.
  if (by("today-list").dataset.day !== currentDay()) return renderHome();
  const now = formatTimeOnly(new Date());
  for (const row of by("today-list").querySelectorAll(".home-item")) {
    const badge = row.querySelector(".planned");
    if (badge && row.querySelector("time").textContent < now) {
      badge.className = "tag past";
      badge.textContent = "Quá giờ";
    }
  }
}
function renderHome() {
  const today = currentDay();
  const days = scheduleByDay();
  const entries = days.get(today) || [];
  const open = appointments.filter(
    (a) => a.usedSessions < a.totalSessions,
  ).length;
  const paid = appointments.reduce(
    (total, a) =>
      (a.saleMonth || a.time.slice(0, 7)) === today.slice(0, 7)
        ? total + a.deposit
        : total,
    0,
  );
  const { total, repeat } = returnStats();
  by("greeting").textContent = entries.length
    ? "Hôm nay có " + entries.length + " lịch hẹn. Chúc bạn một ngày vui vẻ!"
    : "Hôm nay chưa có lịch hẹn. Chúc bạn một ngày vui vẻ!";
  const stats = [
    [
      "sky",
      "calendar",
      "Lịch hẹn hôm nay",
      entries.length,
      "showToday()",
      "Xem lịch hẹn hôm nay",
    ],
    [
      "lilac",
      "users",
      "Gói còn buổi",
      open,
      "showClients('active_course')",
      "Các liệu trình chưa hoàn thành",
    ],
    [
      "apricot",
      "coins",
      "Đã thu tháng này",
      formatMoney(paid),
      "openThisMonth()",
      "Tiền đã thu cho các gói có lịch đầu tiên trong tháng này",
    ],
    [
      "rose",
      "heart",
      "Khách quay lại",
      total ? Math.round((100 * repeat.size) / total) + "%" : "—",
      "showClients('repeat')",
      repeat.size + " trong " + total + " khách đã làm từ hai buổi trở lên",
    ],
  ];
  by("overview").innerHTML = stats
    .map(
      ([tone, glyph, label, value, action, tip]) =>
        '<button class="card ' +
        tone +
        '" title="' +
        tip +
        '" onclick="' +
        action +
        '"><span>' +
        icon(glyph) +
        '</span><div><span class="metric-label">' +
        label +
        "</span><strong>" +
        value +
        "</strong></div></button>",
    )
    .join("");
  const statuses = { planned: "Sắp đến", done: "Đã xong", past: "Quá giờ" };
  by("today-list").dataset.day = today;
  by("today-list").innerHTML = entries.length
    ? entries
        .map((a) =>
          homeRow(
            a,
            "<time>" +
              a.hour +
              "</time>" +
              face(a.phone) +
              "<b>" +
              escapeText(a.name) +
              '</b><span class="home-service">' +
              escapeText(a.service) +
              '</span><span class="tag ' +
              a.state +
              '">' +
              statuses[a.state] +
              "</span>",
          ),
        )
        .join("")
    : '<div class="no-data">' +
      icon("calendar") +
      'Chưa có lịch hẹn hôm nay<button class="link" onclick="bookDay(currentDay())">+ Đặt lịch đầu tiên</button></div>';

  const recent = new Map();
  for (const date of [...days.keys()].sort().reverse()) {
    if (date > today) continue;
    for (const a of days.get(date).slice().reverse()) {
      if (a.state !== "done") continue;
      const key = phoneKey(a.phone);
      if (!recent.has(key)) recent.set(key, { ...a, date });
      if (recent.size === 4) break;
    }
    if (recent.size === 4) break;
  }
  by("recent").innerHTML = recent.size
    ? [...recent.values()]
        .map((a) => {
          const when =
            a.date === today
              ? "Hôm nay"
              : a.date.slice(5).split("-").reverse().join("/");
          return homeRow(
            a,
            face(a.phone) +
              "<span><b>" +
              escapeText(a.name) +
              "</b><small>" +
              when +
              " · " +
              a.hour +
              '</small></span><span class="tag ' +
              (a.session === a.total ? "done" : "active") +
              '">' +
              (a.session === a.total ? "Hoàn thành" : "Còn buổi") +
              "</span>",
          );
        })
        .join("")
    : '<div class="no-data"><div class="friends" aria-hidden="true"><span class="face face-1"></span><span class="face face-2"></span><span class="face face-3"></span></div>Chưa có buổi nào hoàn thành</div>';
  renderEarnings();
}
function openThisMonth() {
  switchTab("rev");
  by("rev-month-select").value = currentDay().slice(0, 7);
  renderRevenue();
}

// Receipts belong to a course's original booking month, not its latest visit.
function renderEarnings() {
  const length = Number(by("period").value);
  const now = new Date();
  const months = Array.from({ length }, (_, i) =>
    toLocalDateStr(
      new Date(now.getFullYear(), now.getMonth() - length + i + 1, 1),
    ).slice(0, 7),
  );
  const amounts = new Map();
  for (const a of appointments) {
    const key = a.saleMonth || a.time.slice(0, 7);
    amounts.set(key, (amounts.get(key) || 0) + a.deposit);
  }
  const values = months.map((m) => amounts.get(m) || 0);
  const peak = Math.max(...values, 1);
  const points = values.map((v, i) => [
    (100 * i) / (length - 1),
    91 - (72 * v) / peak,
  ]);
  const path = points
    .map(([x, y], i) => {
      if (!i) return "M" + x + " " + y;
      const [prevX, prevY] = points[i - 1],
        mid = (prevX + x) / 2;
      return "C" + mid + " " + prevY + " " + mid + " " + y + " " + x + " " + y;
    })
    .join(" ");
  const labels = months.map((m) => m.slice(-2) + "/" + m.slice(2, 4));
  const graph =
    '<svg class="curve" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="earnings-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8985ff" stop-opacity=".34"/><stop offset="1" stop-color="#8985ff" stop-opacity=".025"/></linearGradient></defs><path fill="url(#earnings-fill)" d="' +
    path +
    'L100 100H0Z"/><path fill="none" vector-effect="non-scaling-stroke" stroke-width="3" stroke="#8a85fc" d="' +
    path +
    '"/></svg>';
  const markers = points
    .map(
      ([x, y], i) =>
        '<button aria-label="Tháng ' +
        labels[i] +
        ", " +
        formatMoney(values[i]) +
        '" style="left:' +
        x +
        "%;top:" +
        y +
        '%" aria-pressed="' +
        (i === length - 1) +
        '"><span>' +
        formatMoney(values[i]) +
        "</span></button>",
    )
    .join("");
  const axis = labels
    .map((m, i) => '<span style="left:' + points[i][0] + '%">' + m + "</span>")
    .join("");
  by("earnings-info").innerHTML =
    "<strong>" +
    formatMoney(values.reduce((sum, v) => sum + v, 0)) +
    '</strong><small>Đã thu theo tháng hẹn đầu tiên của gói</small><div class="plot">' +
    graph +
    markers +
    '<div class="axis">' +
    axis +
    "</div></div>";
  const dots = by("earnings-info").querySelectorAll("button");
  dots.forEach((dot) => {
    const show = () =>
      dots.forEach((d) => d.setAttribute("aria-pressed", d === dot));
    dot.onclick = dot.onfocus = show;
    dot.onpointerenter = (event) => {
      if (event.pointerType === "mouse") show();
    };
  });
}

const searchForm = by("home-search"),
  results = by("suggestions"),
  field = by("quick-query");
searchForm.onsubmit = (event) => {
  event.preventDefault();
  showClients("all", field.value);
};
function suggest() {
  const q = field.value.trim().toLocaleLowerCase("vi");
  results.hidden = !q;
  if (!q) return;
  const rows = appointments
    .filter((a) =>
      [a.name, a.phone, a.service]
        .join(" ")
        .toLocaleLowerCase("vi")
        .includes(q),
    )
    .slice(0, 5);
  results.innerHTML =
    rows
      .map((a) =>
        homeRow(
          a,
          face(a.phone) +
            "<span><b>" +
            escapeText(a.name) +
            "</b><small>" +
            escapeText(a.service) +
            " · " +
            escapeText(a.phone) +
            "</small></span>",
        ),
      )
      .join("") +
    (rows.length
      ? '<button type="submit" class="link">Xem tất cả kết quả</button>'
      : "<p>Không tìm thấy hồ sơ phù hợp.</p>");
}
field.oninput = field.onfocus = suggest;
searchForm.onkeydown = (e) => {
  if (e.key === "Escape") results.hidden = true;
};
document.addEventListener("focusin", (event) => {
  if (!searchForm.contains(event.target)) results.hidden = true;
});
document.addEventListener("pointerdown", (event) => {
  if (!searchForm.contains(event.target)) results.hidden = true;
});
by("desk").addEventListener("click", (event) => {
  const row = event.target.closest("[data-profile]");
  if (!row) return;
  results.hidden = true;
  openAppointment(row.dataset.profile);
});
