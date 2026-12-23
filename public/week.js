function minutesOf(value) {
  const [h, m] = value.split("T").at(-1).slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}
function clockText(mins) {
  return [Math.floor(mins / 60), mins % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
function slotDuration(a) {
  return a.duration || Math.min(60, 1440 - minutesOf(a.time.slice(0, 16)));
}
function overlaps(a, start, duration) {
  if (!duration || a.time.slice(0, 10) !== start.slice(0, 10)) return false;
  const x = minutesOf(a.time.slice(0, 16)),
    y = minutesOf(start);
  return x < y + duration && y < x + slotDuration(a);
}
function readDuration(input) {
  const end = by(input.id + "-end").value;
  if (!input.value || !end) return 0;
  return Math.max(0, (minutesOf(end) || 1440) - minutesOf(input.value));
}
function syncEnd(input, duration = +input.dataset.duration || 60) {
  input.dataset.duration = duration;
  by(input.id + "-end").value = input.value
    ? clockText(Math.min(1440, minutesOf(input.value) + duration) % 1440)
    : "";
  endChanged(input, false);
}
function endChanged(input, manual = true) {
  const d = readDuration(input);
  const field = by(input.id + "-end");
  if (manual && d) input.dataset.duration = d;
  const error =
    input.value && field.value && !d
      ? "Giờ kết thúc phải sau giờ bắt đầu."
      : "";
  field.setCustomValidity(error);
  by(input.id + "-length").textContent = d
    ? d + " phút" + (field.value === "00:00" ? " · Nửa đêm" : "")
    : error;
  if (input.id === "inp-time") checkTimeConflict();
}
// Each connected group of overlapping appointments shares the available width.
function eventLanes(entries) {
  const groups = [];
  for (const a of entries) {
    const start = minutesOf(a.hour),
      end = start + a.duration;
    let group = groups.at(-1);
    if (!group || group.until <= start) {
      group = { until: end, ends: [], items: [] };
      groups.push(group);
    }
    let lane = group.ends.findIndex((n) => n <= start);
    if (lane < 0) lane = group.ends.length;
    group.ends[lane] = end;
    group.until = Math.max(group.until, end);
    group.items.push({ a, start, lane });
  }
  return groups.flatMap((g) =>
    g.items.map((item) => ({ ...item, count: g.ends.length })),
  );
}
function timeGrid(dates, days, selected, first, last, input, states) {
  const offsets = Array.from(
    { length: (last - first) / 15 },
    (_, i) => first + i * 15,
  );
  const ruler = offsets
    .map((n) => `<time>${n % 30 ? "" : clockText(n)}</time>`)
    .join("");
  return (
    '<div class="ruler">' +
    ruler +
    "</div>" +
    dates
      .map((day) => {
        const cells = offsets
          .map((n) => {
            const hour = clockText(n);
            return `<button type="button" class="free-time" data-slot="${day}T${hour}" aria-label="Đặt lịch lúc ${hour} ngày ${dateLabel(day)}"><span>＋ ${hour}</span></button>`;
          })
          .join("");
        const events = eventLanes(days.get(day) || [])
          .map(({ a, start, lane, count }) => {
            const when = a.hour + "–" + clockText(start + a.duration);
            const title = escapeText(
              [when, a.name, a.service, states[a.state]].join(" · "),
            );
            return `<button type="button" class="week-event mc-${a.state} ${a.duration < 30 ? "tiny" : ""}" data-visit="${escapeText(a.id)}" style="--offset:${(start - first) / 15};--length:${a.duration / 15};left:${(100 * lane) / count}%;width:calc(${100 / count}% - 4px)" ${input ? "disabled" : ""} title="${title}" aria-label="${title}"><strong>${escapeText(a.name)}</strong><span>${when}</span><small>${escapeText(a.service)}</small></button>`;
          })
          .join("");
        return `<div class="week-cell ${day === selected ? "chosen" : ""}" data-day-column="${day}">${cells}${events}</div>`;
      })
      .join("")
  );
}
function updateTimeMarkers() {
  const now = new Date(),
    minute = now.getHours() * 60 + now.getMinutes();
  document.querySelectorAll(".week-scroll").forEach((grid) => {
    const column = grid.querySelector(
      '[data-day-column="' + currentDay() + '"]',
    );
    grid.querySelector(".now-line")?.remove();
    if (!column) return;
    const index = minute - minutesOf(column.firstElementChild.dataset.slot);
    if (index < 0 || index >= column.querySelectorAll(".free-time").length * 15)
      return;
    const marker = document.createElement("div");
    marker.className = "now-line";
    marker.style.setProperty("--offset", index / 15);
    column.append(marker);
  });
}
setInterval(updateTimeMarkers, 60000);
// Mouse drags immediately. A short hold distinguishes touch selection from scrolling.
function dragSlots(grid, first, last, choose) {
  let drag,
    hold,
    frame,
    ignoreClick = false;
  function stop() {
    clearTimeout(hold);
    cancelAnimationFrame(frame);
    drag?.preview?.remove();
    grid.classList.remove("selecting");
    drag = null;
  }
  function paint() {
    const d = drag,
      box = d.column.getBoundingClientRect();
    const offset = Math.round((d.y - box.top - d.offset) / d.step);
    const cursor = Math.max(first, Math.min(last, first + offset * 15));
    d.from = Math.min(d.anchor, cursor);
    d.to = Math.max(d.anchor, cursor);
    if (d.from === d.to) d.to += 15;
    d.preview.style.setProperty("--offset", (d.from - first) / 15);
    d.preview.style.setProperty("--length", (d.to - d.from) / 15);
    d.preview.textContent = clockText(d.from) + "–" + clockText(d.to);
  }
  function tick() {
    if (!drag || !grid.isConnected) return stop();
    const bounds = grid.getBoundingClientRect();
    const speed =
      drag.y < bounds.top + 24 ? -6 : drag.y > bounds.bottom - 24 ? 6 : 0;
    if (speed) {
      grid.scrollTop += speed;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }
  function activate() {
    if (!drag || drag.preview) return;
    grid.classList.add("selecting");
    drag.preview = document.createElement("div");
    drag.preview.className = "time-preview";
    drag.column.append(drag.preview);
    paint();
    tick();
  }
  function begin(target, y, touch) {
    const btn = target.closest("[data-slot]");
    if (!btn || drag) return;
    const rect = btn.getBoundingClientRect();
    drag = {
      column: btn.parentElement,
      anchor: minutesOf(btn.dataset.slot),
      step: rect.height,
      offset: y - rect.top,
      y,
      start: y,
      touch,
    };
    if (touch) hold = setTimeout(activate, 300);
  }
  function move(y) {
    if (!drag) return;
    drag.y = y;
    if (!drag.preview && Math.abs(drag.start - y) > 6) {
      if (drag.touch) return stop();
      activate();
    }
    if (drag?.preview) paint();
  }
  function finish() {
    const d = drag;
    stop();
    if (!d?.preview) return;
    ignoreClick = true;
    setTimeout(() => (ignoreClick = false), 400);
    choose(d.column.dataset.dayColumn + "T" + clockText(d.from), d.to - d.from);
  }
  grid.addEventListener(
    "click",
    (e) => {
      if (ignoreClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  grid.onpointerdown = (e) => {
    if (e.pointerType === "touch" || e.button !== 0 || !e.isPrimary) return;
    ignoreClick = false;
    begin(e.target, e.clientY, false);
    if (drag) e.target.closest("[data-slot]").setPointerCapture(e.pointerId);
  };
  grid.onpointermove = (e) => {
    if (drag && !drag.touch) move(e.clientY);
  };
  grid.onpointerup = (e) => {
    if (drag && !drag.touch) {
      move(e.clientY);
      finish();
    }
  };
  grid.onpointercancel = () => {
    if (drag && !drag.touch) stop();
  };
  grid.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return stop();
      ignoreClick = false;
      begin(e.target, e.touches[0].clientY, true);
    },
    { passive: true },
  );
  grid.addEventListener(
    "touchmove",
    (e) => {
      if (!drag?.touch) return;
      if (drag.preview) e.preventDefault();
      move(e.touches[0].clientY);
    },
    { passive: false },
  );
  grid.addEventListener(
    "touchend",
    (e) => {
      if (!drag?.touch) return;
      if (drag.preview) {
        e.preventDefault();
        move(e.changedTouches[0].clientY);
      }
      finish();
    },
    { passive: false },
  );
  grid.ontouchcancel = stop;
  grid.oncontextmenu = (e) => {
    if (drag) e.preventDefault();
  };
  grid.onkeydown = (e) => {
    if (e.key === "Escape" && drag) {
      ignoreClick = true;
      e.preventDefault();
      stop();
    }
  };
}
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
  function choose(slot, duration) {
    if (input) {
      input.value = slot;
      syncEnd(input, duration);
      closeModal("time-picker");
      input.focus();
    } else {
      selectedDateStr = slot.slice(0, 10);
      calDate = new Date(selectedDateStr + "T12:00");
      bookDay(selectedDateStr, slot.slice(11), duration);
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
      choose(slot);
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
    let first = extended ? 0 : 420,
      last = extended ? 1440 : 1320;
    for (const day of dates)
      for (const a of days.get(day) || []) {
        const n = minutesOf(a.hour);
        first = Math.min(first, Math.floor(n / 60) * 60);
        last = Math.max(last, Math.ceil((n + a.duration) / 60) * 60);
      }
    if (input?.value.startsWith(selected))
      first = Math.min(first, Math.floor(minutesOf(input.value) / 60) * 60);
    const heads = dates
      .map((day, i) => {
        const count = days.get(day)?.length || 0;
        return `<button data-date="${day}" aria-pressed="${selected === day}" ${today === day ? 'aria-current="date"' : ""} aria-label="${dateLabel(day)}, ${count} lịch hẹn${used.has(day) ? ", có dùng mỹ phẩm" : ""}"><span>${labels[i]}</span><b>${Number(day.slice(-2))}</b><small>${count || ""}${used.has(day) ? '<i class="mc-drop"></i>' : ""}</small></button>`;
      })
      .join("");
    const rows = timeGrid(dates, days, selected, first, last, input, states);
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
      <div class="week-note"><span><span class="mouse-tip">Kéo để chọn khoảng giờ</span><span class="touch-tip">Nhấn giữ rồi kéo để chọn giờ</span> · 15 phút</span><button data-range="hours" aria-pressed="${extended}">${extended ? "Thu gọn" : "Xem 24 giờ"}</button></div>
      <div class="week-head"><div>${icon("clock")}</div>${heads}</div>
      <div class="week-scroll">${rows}</div>
      <div class="mc-legend">${legend}${used.size ? '<span class="mc-stock"><i class="mc-drop"></i>Mỹ phẩm</span>' : ""}</div>
    </div>`;
    const scroller = root.querySelector(".week-scroll");
    dragSlots(scroller, first, last, choose);
    updateTimeMarkers();
    root
      .querySelector(".week-head")
      .style.setProperty(
        "--gutter",
        scroller.offsetWidth - scroller.clientWidth + "px",
      );
    // Open near an existing appointment rather than above a long empty morning.
    const target = input?.value.startsWith(selected)
      ? input.value.slice(11, 16)
      : days.get(selected)?.[0]?.hour;
    if (target && !extended)
      requestAnimationFrame(() => {
        if (!scroller.isConnected) return;
        const hhmm = clockText(Math.floor(minutesOf(target) / 15) * 15);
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
