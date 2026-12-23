function scheduleByDay() {
  const days = new Map();
  const now = Date.now();
  for (const a of appointments) {
    function add(time, session, done, duration = slotDuration(a)) {
      const day = time.slice(0, 10);
      if (!days.has(day)) days.set(day, []);
      days.get(day).push({
        id: a.id,
        phone: a.phone,
        name: a.name,
        service: a.service,
        session,
        total: a.totalSessions,
        duration,
        hour: time.slice(11, 16),
        state: done ? "done" : Date.parse(time) < now ? "past" : "planned",
      });
    }
    const visits = a.visits || [];
    for (const visit of visits)
      add(visit.time, visit.session, true, slotDuration(visit));
    if (a.time && a.time.slice(0, 16) !== visits.at(-1)?.time.slice(0, 16)) {
      add(
        a.time,
        Math.min(a.totalSessions, a.usedSessions + 1),
        a.usedSessions >= a.totalSessions,
      );
    }
  }
  for (const entries of days.values())
    entries.sort((a, b) => a.hour.localeCompare(b.hour));
  return days;
}

let calendarMode = "week";
// Month view and schedule share the same session list, including past visits.
const renderCalendar = (() => {
  const week = [
    "Thứ hai",
    "Thứ ba",
    "Thứ tư",
    "Thứ năm",
    "Thứ sáu",
    "Thứ bảy",
    "Chủ nhật",
  ];
  const status = { planned: "Đã hẹn", past: "Quá giờ", done: "Đã xong" };
  const glyph = (d) =>
    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const next = glyph("m9 6 6 6-6 6");
  const prev = glyph("m15 6-6 6 6 6");
  const plus = glyph("M5 12h14M12 5v14");

  function dayCell(date, month, days, today, used) {
    const key = toLocalDateStr(date);
    const entries = days.get(key) || [];
    const selected = key === selectedDateStr;
    const snippets = entries
      .slice(0, 2)
      .map(
        (entry) => `
      <span class="mc-event mc-${entry.state}"><time>${entry.hour}</time> ${escapeText(entry.name)}</span>
    `,
      )
      .join("");
    const count = entries.length;
    const showUsage = used.has(key);
    return `<button type="button" data-day="${key}" class="mc-day${date.getMonth() !== month ? " mc-out" : ""}"
        aria-label="${date.toLocaleDateString("vi-VN", { dateStyle: "full" })}, ${count} lịch hẹn${showUsage ? ", có dùng mỹ phẩm" : ""}"
        aria-pressed="${selected}" ${key === today ? 'aria-current="date"' : ""} tabindex="${selected ? 0 : -1}">
        <span class="mc-date">${date.getDate()}</span>
        ${showUsage ? '<i class="mc-drop" aria-hidden="true"></i>' : ""}
        ${snippets}
        ${count > 2 ? `<span class="mc-more">+${count - 2} lịch</span>` : ""}
        ${count ? `<span class="mc-count mc-${entries[0].state}">${count}</span>` : ""}
      </button>`;
  }

  function agenda(entries, date) {
    const heading = `${week[(date.getDay() + 6) % 7]}, ${toLocalDateStr(date).slice(5).split("-").reverse().join("/")}`;
    const items = entries
      .map(
        (entry) => `
      <button type="button" class="mc-visit mc-${entry.state}" data-id="${escapeText(entry.id)}">
        <time>${entry.hour}<small>${clockText(minutesOf(entry.hour) + entry.duration)}</small></time>
        <span class="mc-visit-info">
          <strong>${escapeText(entry.name)}</strong>
          <span>${escapeText(entry.service)}</span>
          <span class="mc-visit-note"><span class="mc-state">${status[entry.state]}</span>Buổi ${escapeText(entry.session)}/${escapeText(entry.total)}</span>
        </span>
        ${next}
      </button>`,
      )
      .join("");
    return `<section class="mc-panel mc-agenda" aria-label="Lịch trong ngày">
      <div class="mc-titlebar" aria-live="polite"><h2>${heading}</h2><span class="mc-total">${entries.length} lịch</span></div>
      ${
        items ||
        `<div class="mc-empty">
        <svg viewBox="0 0 112 86" width="104" height="80" fill="none" aria-hidden="true">
          <path d="M13 45C7 14 34 0 61 9c23 8 45 18 38 45-6 24-31 25-53 24S17 68 13 45Z" fill="#e9f2ff"/>
          <g stroke="#2874d9" stroke-width="2" stroke-linecap="round">
            <rect x="29" y="22" width="54" height="45" rx="8" fill="white"/>
            <path d="M29 35h54M42 17v10M70 17v10"/>
            <path d="M56 44v14m-7-7h14"/>
          </g>
          <path d="M82 65c-4-12 3-22 12-24 0 10-2 18-12 24Z" fill="#729cef"/>
          <path d="M82 67c5-9 12-11 21-10-4 6-9 10-21 10Z" fill="#9ec8ff"/>
          <path d="m18 21 2-6 2 6 6 2-6 2-2 6-2-6-6-2Z" fill="#e9b276"/>
        </svg>Chưa có lịch hẹn trong ngày</div>`
      }
      <button class="mc-book" type="button" data-action="book">${plus}Đặt lịch ngày này</button>
    </section>`;
  }

  function select(date, focus) {
    calDate = date;
    selectedDateStr = toLocalDateStr(date);
    render();
    const selector = focus
      ? `[data-action="${focus}"]`
      : '[data-day][aria-pressed="true"]';
    by("tab-cal").querySelector(selector)?.focus({ preventScroll: true });
  }

  function moveMonth(delta, focus) {
    const y = calDate.getFullYear(),
      m = calDate.getMonth() + delta;
    const max = new Date(y, m + 1, 0).getDate();
    const current = Number(selectedDateStr.slice(-2));
    select(new Date(y, m, Math.min(current, max), 12), focus);
  }

  function click(e) {
    const button = e.target.closest("button");
    if (button?.dataset.mode) {
      calendarMode = button.dataset.mode;
      render();
      panelModeFocus();
      return;
    }
    if (!button?.closest(".mc-panel")) return;
    if (!button) return;
    const { action, day, id } = button.dataset;
    if (id) return openAppointment(id);
    if (day) return select(new Date(day + "T12:00:00"));
    if (action === "book") return bookDay(selectedDateStr);
    if (action === "today") return select(new Date(), "today");
    if (action === "prev" || action === "next")
      moveMonth(action === "prev" ? -1 : 1, action);
  }

  function keydown(e) {
    if (!e.target.dataset.day) return;
    const date = new Date(selectedDateStr + "T12:00:00");
    const offset = { ArrowDown: 7, ArrowUp: -7, ArrowLeft: -1, ArrowRight: 1 }[
      e.key
    ];
    if (offset) {
      e.preventDefault();
      date.setDate(date.getDate() + offset);
      select(date);
    }
  }

  function panelModeFocus() {
    by("tab-cal")
      .querySelector('[data-mode="' + calendarMode + '"]')
      ?.focus({ preventScroll: true });
  }
  function render() {
    const panel = by("tab-cal");
    const year = calDate.getFullYear(),
      month = calDate.getMonth();
    const today = toLocalDateStr(new Date());
    const first = (new Date(year, month, 1).getDay() + 6) % 7;
    const length = new Date(year, month + 1, 0).getDate();
    const cells = Math.ceil((first + length) / 7) * 7;
    const days = scheduleByDay();
    const used = new Set();
    for (const product of inventory)
      for (const entry of product.history) if (entry.uses) used.add(entry.date);

    const modes =
      '<div class="cal-switch" role="group" aria-label="Kiểu lịch"><button data-mode="week" aria-pressed="' +
      (calendarMode === "week") +
      '">Tuần</button><button data-mode="month" aria-pressed="' +
      (calendarMode === "month") +
      '">Tháng</button></div>';
    const daily =
      agenda(
        days.get(selectedDateStr) || [],
        new Date(selectedDateStr + "T12:00:00"),
      ) + dailyStockHTML(selectedDateStr);
    panel.onclick = click;
    panel.onkeydown = keydown;
    if (calendarMode === "week") {
      panel.innerHTML =
        '<div id="week-board"></div><div class="week-details">' +
        daily +
        "</div>";
      weeklyBoard(by("week-board"), selectedDateStr, days, used, modes);
      return;
    }
    const grid = Array.from({ length: cells }, (_, i) =>
      dayCell(
        new Date(year, month, i - first + 1, 12),
        month,
        days,
        today,
        used,
      ),
    ).join("");
    const dow = week
      .map(
        (name, i) =>
          `<span title="${name}">${i === 6 ? "CN" : "T" + (i + 2)}</span>`,
      )
      .join("");
    const legend = Object.entries(status)
      .map(([key, label]) => `<span class="mc-state mc-${key}">${label}</span>`)
      .join("");
    panel.innerHTML = `<div class="month-mode">${modes}</div><div class="mc-layout">
      <section class="mc-panel mc-month" aria-label="Lịch theo tháng">
        <div class="mc-titlebar">
          <h2 id="cal-month-title" aria-live="polite">Tháng ${month + 1}, ${year}</h2>
          <div class="mc-tools">
            <button type="button" data-action="today">Hôm nay</button>
            <button type="button" data-action="prev" aria-label="Tháng trước">${prev}</button>
            <button type="button" data-action="next" aria-label="Tháng sau">${next}</button>
          </div>
        </div>
        <div class="mc-week">${dow}</div>
        <div class="mc-grid" id="cal-days-grid">${grid}</div>
        <div class="mc-legend">${legend}${used.size ? '<span class="mc-stock"><i class="mc-drop"></i>Mỹ phẩm</span>' : ""}</div>
      </section>
      <div class="mc-side">
        ${daily}
      </div>
    </div>`;
    panel.onclick = click;
    panel.onkeydown = keydown;
  }
  return render;
})();
