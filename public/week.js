// Local noon keeps day boundaries stable when navigating across month/year changes.
function shiftDay(day, offset) {
  const date = new Date(day + "T12:00");
  date.setDate(date.getDate() + offset);
  return toLocalDateStr(date);
}
function dateLabel(day) {
  return day.slice(5).split("-").reverse().join("/");
}
by("time-picker").onclose = () => {
  const picker = by("picker-grid");
  picker.replaceChildren();
  picker.onclick = null;
};
function chooseTime(inputId) {
  const input = by(inputId);
  const next = inputId === "next-apt-time";
  const current = next
    ? appointments.find((a) => a.id === by("next-apt-id").value)
    : null;
  const date =
    input.value.slice(0, 10) ||
    (current ? shiftDay(current.time.slice(0, 10), 7) : selectedDateStr);
  const days = scheduleByDay();
  weeklyBoard(by("picker-grid"), date, days, new Set(), "", input);
  openModal("time-picker");
}
let fullDay = false;
function weeklyBoard(root, selected, days, used, modes, input = null) {
  const today = currentDay();
  let extended = input ? false : fullDay;
  const labels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const states = { done: "Đã xong", planned: "Đã hẹn", past: "Quá giờ" };
  const pad = (n) => String(n).padStart(2, "0");
  const shift = (count) => select(shiftDay(selected, count));
  function select(day) {
    if (input) {
      selected = day;
      draw();
    } else {
      selectedDateStr = day;
      calDate = new Date(day + "T12:00");
      renderCalendar();
    }
  }
  function click(event) {
    const btn = event.target.closest("button");
    if (!btn) return;
    const { jump, date, slot, visit, range } = btn.dataset;
    if (jump) {
      if (jump === "today") select(currentDay());
      else shift(+jump);
      by(root.id)
        .querySelector('[data-jump="' + jump + '"]')
        ?.focus({ preventScroll: true });
    } else if (date) {
      const scroll = root.querySelector(".week-scroll").scrollTop;
      select(date);
      by(root.id).querySelector(".week-scroll").scrollTop = scroll;
      by(root.id)
        .querySelector('[data-date="' + date + '"]')
        ?.focus({ preventScroll: true });
    } else if (slot) {
      if (input) {
        input.value = slot;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        closeModal("time-picker");
        input.focus();
      } else {
        selectedDateStr = slot.slice(0, 10);
        calDate = new Date(selectedDateStr + "T12:00");
        bookDay(selectedDateStr, slot.slice(11));
      }
    } else if (visit && !input) openAppointment(visit);
    else if (range) {
      extended = !extended;
      if (!input) fullDay = extended;
      draw();
      root.querySelector("[data-range]").focus({ preventScroll: true });
    }
  }
  function draw() {
    const start = shiftDay(
      selected,
      -((new Date(selected + "T12:00").getDay() + 6) % 7),
    );
    const dates = labels.map((_, i) => shiftDay(start, i));
    const end = dates[6];
    const title =
      dateLabel(start) +
      (start.slice(0, 4) !== end.slice(0, 4) ? "/" + start.slice(0, 4) : "") +
      " – " +
      dateLabel(end) +
      "/" +
      end.slice(0, 4);
    const slots = new Map();
    let first = extended ? 0 : 7,
      last = extended ? 24 : 22;
    for (const day of dates) {
      for (const a of days.get(day) || []) {
        const [h, m] = a.hour.split(":").map(Number);
        first = Math.min(first, h);
        last = Math.max(last, h + 1);
        const slot = day + "T" + pad(h) + (m < 30 ? ":00" : ":30");
        if (!slots.has(slot)) slots.set(slot, []);
        slots.get(slot).push(a);
      }
    }
    const heads = dates
      .map((day, i) => {
        const count = days.get(day)?.length || 0;
        return `<button data-date="${day}" aria-pressed="${selected === day}" ${today === day ? 'aria-current="date"' : ""} aria-label="${dateLabel(day)}, ${count} lịch hẹn${used.has(day) ? ", có dùng mỹ phẩm" : ""}"><span>${labels[i]}</span><b>${Number(day.slice(-2))}</b><small>${count || ""}${used.has(day) ? '<i class="mc-drop"></i>' : ""}</small></button>`;
      })
      .join("");
    let rows = "";
    for (let n = first * 2; n < last * 2; n++) {
      const hour = pad(Math.floor(n / 2)) + (n % 2 ? ":30" : ":00");
      rows += '<div class="week-line"><time>' + hour + "</time>";
      for (const day of dates) {
        const slot = day + "T" + hour;
        const entries = slots.get(slot) || [];
        const events = entries
          .map((a) => {
            const title = escapeText(
              a.hour +
                " · " +
                a.name +
                " · " +
                a.service +
                " · " +
                states[a.state],
            );
            return `<button class="week-event mc-${a.state}" data-visit="${escapeText(a.id)}" ${input ? "disabled" : ""} title="${title}" aria-label="${title}"><strong>${a.hour}</strong><span>${escapeText(a.name)}</span><small>${escapeText(a.service)}</small></button>`;
          })
          .join("");
        const add = `<button class="free-time" data-slot="${slot}" aria-label="Đặt lịch lúc ${hour} ngày ${dateLabel(day)}"><span>+ ${hour}</span></button>`;
        rows +=
          '<div class="week-cell' +
          (day === selected ? " chosen" : "") +
          '">' +
          (events || add) +
          "</div>";
      }
      rows += "</div>";
    }
    const legend = Object.entries(states)
      .map(
        ([state, text]) =>
          '<span class="mc-state mc-' + state + '">' + text + "</span>",
      )
      .join("");
    root.innerHTML = `<div class="card week-card">
      <div class="week-bar">
        <div class="week-nav">
          <button data-jump="-7" aria-label="Tuần trước">${icon("prev")}</button>
          <h2 aria-live="polite">${title}</h2>
          <button data-jump="7" aria-label="Tuần sau">${icon("next")}</button>
        </div>
        <button class="jump-today" data-jump="today">Hôm nay</button>${modes}
      </div>
      <div class="week-note"><span>Chọn ngày và ô giờ trống để đặt lịch</span><button data-range="hours" aria-pressed="${extended}">${extended ? "Thu gọn" : "Xem 24 giờ"}</button></div>
      <div class="week-head"><div>${icon("clock")}</div>${heads}</div>
      <div class="week-scroll">${rows}</div>
      <div class="mc-legend">${legend}${used.size ? '<span class="mc-stock"><i class="mc-drop"></i>Mỹ phẩm</span>' : ""}</div>
    </div>`;
    const scroller = root.querySelector(".week-scroll");
    // Open near an existing appointment rather than above a long empty morning.
    const target = input?.value.startsWith(selected)
      ? input.value.slice(11, 16)
      : days.get(selected)?.[0]?.hour;
    if (target && !extended)
      requestAnimationFrame(() => {
        if (!scroller.isConnected) return;
        const hhmm =
          target.slice(0, 3) + (Number(target.slice(3)) < 30 ? "00" : "30");
        const cell =
          scroller.querySelector(
            '[data-slot="' + selected + "T" + hhmm + '"]',
          ) || scroller.querySelector(".chosen .week-event");
        if (cell)
          scroller.scrollTop +=
            cell.getBoundingClientRect().top -
            scroller.getBoundingClientRect().top -
            95;
      });
  }
  root.onclick = click;
  draw();
}
