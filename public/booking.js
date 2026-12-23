const studioIcons = {
  person: "M5 21v-2a7 5 0 0 1 14 0v2M12 3a4 4 0 1 0 .01 0",
  phone: "M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4Q15 24 6 14 1 7 4 3Z",
  pin: "M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 4-8 12ZM12 7a3 3 0 1 0 .01 0",
  bag: "M4 7h16l1 12q0 2-2 2H5q-2 0-2-2L4 7M8 10V6a4 4 0 1 1 8 0v4",
  lotus:
    "M12 19Q4 12 12 3q8 9 0 16ZM8 10 3 8q0 10 9 11 9-1 9-11l-5 2M4 14l-3 1q3 7 11 4 8 3 11-4l-3-1",
  facial:
    "M5 14C1 0 23 0 19 14M5 13Q12 2 19 13C18 24 6 24 5 13ZM8 13h1m6 0h1m-5 4h2",
  drop: "M12 2Q7 8 7 10a5 5 0 1 0 10 0q0-2-5-8ZM3 17q9 9 18 0M4 13q-6 1 0 5m16-5q6 1 0 5",
  wand: "M3 18 14 7l3 3L6 21zM11 10l3 3M18 2v4m-2-2h4M5 6v4M3 8h4m11 7v6m-3-3h6",
  stones:
    "M6 21c-6 0-5-6 0-6h12c5 0 6 6 0 6ZM8 15c-5 0-6-6 0-6h7c5 0 5 6 0 6ZM12 9c-7 0-6-6 0-6s6 6 0 6",
  hair: "M2 17q3 3 8-4c7-11 16 1 9 4-4 2-6-1-6-1q-9 9-11 1ZM6 5v5M4 7h4m9-5v4m-2-2h4",
};
let basket = [],
  category = 0;
function badge(name) {
  const choice = [
    [/combo/i, "lotus"],
    [/gội/i, "hair"],
    [/mụn/i, "drop"],
    [/triệt/i, "wand"],
    [/massage/i, "stones"],
    [/da|mặt/i, "facial"],
  ].find(([r]) => r.test(name));
  const k = choice?.[1] || "lotus";
  return '<span class="tile ' + k + '">' + icon(k) + "</span>";
}
function renderQuickServices() {
  [...by("categories").children].forEach((b, i) => {
    b.setAttribute("aria-pressed", category === i);
    b.onclick = () => {
      category = i;
      renderQuickServices();
    };
  });
  by("quick-services").innerHTML =
    services
      .map((s, i) => {
        if (category && category !== (s.sessions === 1 ? 1 : 2)) return "";
        const picked = basket.some((v) => v.idx === i);
        const title = s.name.replace(/^Liệu trình | lẻ$| \(\d+ buổi\)$/gi, "");
        return `<button type="button" aria-pressed="${picked}" class="chip ${picked ? "picked" : ""}" onclick="selectQuickService(${i})">${badge(s.name)}<span><b>${escapeText(title || s.name)}</b><small>${s.sessions === 1 ? "Dịch vụ lẻ" : "Liệu trình"} · ${s.sessions} buổi</small><strong>${formatMoney(s.price)}</strong></span><i>${picked ? "✓" : "+"}</i></button>`;
      })
      .join("") || "<small>Chưa có dịch vụ trong nhóm này.</small>";
}
function resetBasket(a) {
  category = 0;
  basket = a
    ? [
        {
          idx: services.findIndex((s) => s.name === a.service),
          name: a.service,
          used: a.usedSessions,
          sessions: a.totalSessions,
          price: a.price,
        },
      ]
    : [];
  by("save-booking").querySelector("span").textContent = a
    ? "Lưu thay đổi"
    : "Xác nhận đặt lịch";
  renderBasket();
}
function selectQuickService(i) {
  const edit = !!by("edit-id").value;
  const item = {
    ...(services[i] || { name: "", sessions: 1, price: 0 }),
    idx: i,
    used: edit ? basket[0].used : 0,
  };
  if (edit) basket = [item];
  else if (i >= 0 && basket.some((v) => v.idx === i))
    basket = basket.filter((v) => v.idx !== i);
  else basket.push(item);
  renderBasket();
  if (i < 0) {
    const d = by("basket").lastElementChild.querySelector("details");
    d.open = true;
    d.querySelector("input").focus();
  }
}
function basketTotal() {
  return basket.reduce((sum, x) => sum + x.price, 0);
}
function calcRemain() {
  const total = basketTotal();
  by("amount").textContent = formatMoney(total);
  by("allocation").hidden = basket.length < 2;
  by("jump-summary").innerHTML =
    "<span>Đã chọn (" +
    basket.length +
    ")</span><span>" +
    formatMoney(total) +
    " ↓</span>";
  by("calc-remain-text").textContent = formatMoney(
    Math.max(0, total - Number(by("inp-deposit").value)),
  );
}
function renderBasket() {
  renderQuickServices();
  const edit = !!by("edit-id").value;
  by("custom").hidden = edit;
  by("chosen").textContent = "Đã chọn (" + basket.length + ")";
  by("basket").innerHTML =
    basket
      .map(
        (s, i) => `
 <div class="order">
 <details ${edit || !s.name || !s.price ? "open" : ""}><summary>${badge(s.name)}<span><b>${escapeText(s.name || "Dịch vụ khác")}</b><small>${s.sessions} buổi · Sửa</small></span><strong>${formatMoney(s.price)}</strong></summary>
 <label>Tên dịch vụ<input data-key="name" required maxlength="180" value="${escapeText(s.name)}"></label>
 <label>Giá gói (đ)<input data-key="price" required type="number" min="1" value="${s.price}"></label>
 <div class="pair even"><label>Số buổi<input data-key="sessions" required type="number" min="1" max="10000" value="${s.sessions}"></label><label>Đã thực hiện<input data-key="used" required type="number" min="0" max="10000" value="${s.used}"></label></div>
 </details>
 ${edit ? "" : '<button type="button" aria-label="Bỏ dịch vụ">' + icon("close") + "</button>"}
 </div>`,
      )
      .join("") || "<p>Chọn dịch vụ để xem tổng tiền.</p>";
  [...by("basket").querySelectorAll(".order")].forEach((row, i) => {
    const s = basket[i];
    if (!edit)
      row.querySelector("button").onclick = () => {
        basket.splice(i, 1);
        renderBasket();
      };
    row.oninput = (e) => {
      const k = e.target.dataset.key;
      s[k] = k === "name" ? e.target.value : +e.target.value;
      row.querySelector("b").textContent = s.name || "Dịch vụ khác";
      row.querySelector("small").textContent = s.sessions + " buổi · Sửa";
      row.querySelector("strong").textContent = formatMoney(s.price);
      calcRemain();
    };
  });
  calcRemain();
}
by("custom").onclick = () => selectQuickService(-1);

by("basket").addEventListener(
  "invalid",
  (e) => {
    e.target.closest("details").open = true;
  },
  true,
);
