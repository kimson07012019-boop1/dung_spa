// Quantities are integer thousandths. For example 0,125 ml is stored as 125.
// Divide only after scaling so fractional doses never lose a full use.
function stockUses(product) {
  return Math.floor(product.quantity / product.dose);
}

const stockUI = (() => {
  const units = ["ml", "g", "cái", "lượt"];
  const maxAmount = 999999999999;
  const number = (v) => v.toLocaleString("vi-VN");
  const format = (n, unit) => number(n / 1000) + " " + unit;
  const decimal = (n) => String(n / 1000).replace(".", ",");
  const whole = (unit) => unit === "cái" || unit === "lượt";
  const today = () =>
    new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(
      new Date(),
    );
  const state = (p) =>
    !stockUses(p) ? "out" : stockUses(p) <= p.threshold ? "low" : "ok";
  const status = { out: "Hết lượt", low: "Sắp hết", ok: "Còn dùng" };
  const icon = (path) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">' +
    path +
    "</svg>";
  const searchIcon = icon(
    '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
  );
  const plus = icon('<path d="M5 12h14M12 5v14"/>');
  const minus = icon('<path d="M5 12h14"/>');
  const productIcon = {
    ml: icon(
      '<path d="M9 4h9m-6 0v4m-4 2 2-2h4l2 2 1 2v8a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-8zM7 14h10"/>',
    ),
    g: icon(
      '<rect x="4" y="7" width="16" height="4" rx="1.4"/><path d="M5 11v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6m-10 4h6"/>',
    ),
    cái: icon(
      '<rect x="5" y="4" width="14" height="16" rx="3"/><path d="M9 4v16m3-11h4m-4 4h3"/>',
    ),
    lượt: icon('<path d="M13 3C10 4 3 9 4 16c5 2 13 0 16-12zM3 21l11-11"/>'),
  };
  const brand = (p) =>
    '<span class="stk-icon">' + productIcon[p.unit] + "</span>";
  const stamp = (p) =>
    '<span class="stk-state stk-' +
    state(p) +
    '">' +
    status[state(p)] +
    "</span>";
  const searchText = (v) =>
    v
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replaceAll("đ", "d");
  let query = "",
    filter = "all";

  function amount(text, unit) {
    const m = /^(\d+)(?:[,.](\d{1,3}))?$/.exec(text.trim());
    if (!m)
      throw Error("Nhập số không âm, tối đa 3 chữ số sau dấu phẩy. Ví dụ 2,5.");
    const n = +m[1] * 1000 + Number((m[2] || "").padEnd(3, "0"));
    if (n > maxAmount) throw Error("Số lượng vượt giới hạn.");
    if (whole(unit) && n % 1000)
      throw Error("Đơn vị " + unit + " cần số nguyên.");
    return n;
  }
  function integer(text, min, max) {
    if (!/^\d+$/.test(text.trim()) || +text < min || +text > max)
      throw Error(
        "Nhập số lượt nguyên từ " + number(min) + " đến " + number(max) + ".",
      );
    return +text;
  }
  function move(p, delta, date, note, uses) {
    if (
      !delta ||
      !Number.isSafeInteger(delta) ||
      p.quantity + delta < 0 ||
      p.quantity + delta > maxAmount
    )
      throw Error("Số lượng không phù hợp với tồn kho.");
    p.quantity += delta;
    const entry = { date, delta, note: note.slice(0, 500) };
    if (uses) entry.uses = uses;
    p.history.push(entry);
  }
  function render(reset = false) {
    if (reset) {
      filter = "all";
      query = "";
    }
    const root = by("tab-stock");
    root.innerHTML =
      '<div class="stk-bar"><div class="stk-filters">' +
      [
        ["all", "Tất cả", inventory.length],
        ["low", "Sắp hết", inventory.filter((p) => state(p) === "low").length],
        ["out", "Hết lượt", inventory.filter((p) => state(p) === "out").length],
      ]
        .map(
          ([id, name, n]) =>
            '<button type="button" data-filter="' +
            id +
            '" aria-pressed="' +
            (filter === id) +
            '">' +
            name +
            " <span>" +
            n +
            "</span></button>",
        )
        .join("") +
      '</div><div class="stk-find">' +
      searchIcon +
      '<input type="search" id="stock-search" aria-label="Tìm mỹ phẩm" placeholder="Tìm mỹ phẩm" value="' +
      escapeText(query) +
      '"></div></div><div id="stock-list"></div>';
    by("stock-search").oninput = (e) => {
      query = e.target.value;
      list();
    };
    root.querySelectorAll("[data-filter]").forEach(
      (btn) =>
        (btn.onclick = () => {
          filter = btn.dataset.filter;
          root
            .querySelectorAll("[data-filter]")
            .forEach((b) => b.setAttribute("aria-pressed", b === btn));
          list();
        }),
    );
    list();
  }
  function list() {
    const q = searchText(query.trim());
    const products = inventory.filter(
      (p) =>
        (filter === "all" || filter === state(p)) &&
        searchText(p.name).includes(q),
    );
    const container = by("stock-list");
    if (!products.length) {
      container.innerHTML = inventory.length
        ? '<div class="stk-empty">Không tìm thấy sản phẩm phù hợp.<button type="button" class="stk-btn">Bỏ lọc</button></div>'
        : '<div class="stk-empty">' +
          brand({ unit: "ml" }) +
          '<strong>Thêm mỹ phẩm đầu tiên</strong><span>Nhập lượng tồn và định mức mỗi lần dùng để xem số lượt còn lại.</span><button type="button" class="stk-btn stk-primary">' +
          plus +
          "Thêm mỹ phẩm</button></div>";
      container.querySelector("button").onclick = inventory.length
        ? () => render(true)
        : () => edit();
      return;
    }
    container.innerHTML =
      '<div class="stk-head"><span>Mỹ phẩm</span><span>Còn lại</span><span>Trạng thái</span><span>Thao tác</span></div>' +
      products
        .map(
          (p) =>
            '<div class="stk-row">' +
            '<button class="stk-detail" type="button">' +
            brand(p) +
            "<span><strong>" +
            escapeText(p.name) +
            "</strong><small>Tồn " +
            format(p.quantity, p.unit) +
            (p.unit !== "lượt"
              ? " · " + format(p.dose, p.unit) + "/lượt"
              : "") +
            "</small></span></button>" +
            '<strong class="stk-uses">' +
            number(stockUses(p)) +
            " lượt</strong>" +
            stamp(p) +
            '<div class="stk-actions"><button type="button" class="stk-btn stk-in">Nhập kho</button><button type="button" class="stk-btn stk-use" ' +
            (stockUses(p) ? "" : "disabled") +
            '>Sử dụng</button><button class="stk-more" type="button" aria-label="Chi tiết và lịch sử ' +
            escapeText(p.name) +
            '">' +
            icon('<path d="m9 5 7 7-7 7"/>') +
            "</button></div></div>",
        )
        .join("");
    container.querySelectorAll(".stk-row").forEach((el, i) => {
      const p = products[i];
      el.querySelector(".stk-detail").onclick = el.querySelector(
        ".stk-more",
      ).onclick = () => details(p);
      el.querySelector(".stk-in").onclick = () => adjust(p, "in");
      el.querySelector(".stk-use").onclick = () => adjust(p, "use");
    });
  }

  // One native dialog at a time. Keep it inside the signed-in workspace.
  function dialog(title, body, submitLabel, action, onCancel = () => {}) {
    const previous = by("stock-dialog");
    previous?.close();
    previous?.remove();
    const d = document.createElement("dialog");
    d.id = "stock-dialog";
    d.setAttribute("aria-labelledby", "stock-title");
    d.innerHTML =
      '<form><div class="stk-title"><h2 id="stock-title">' +
      escapeText(title) +
      '</h2><button type="button" data-close aria-label="Đóng">' +
      icon('<path d="m6 6 12 12M6 18 18 6"/>') +
      "</button></div>" +
      body +
      '<div id="stock-error" role="alert"></div>' +
      (action
        ? '<div class="stk-controls"><button type="button" data-close class="stk-btn">Hủy</button><button type="submit" class="stk-btn stk-primary">' +
          submitLabel +
          "</button></div>"
        : "") +
      "</form>";
    by("desk").append(d);
    let busy = false;
    d.oncancel = (e) => {
      if (busy) e.preventDefault();
    };
    d.onclose = () => {
      d.remove();
      onCancel();
    };
    d.querySelectorAll("[data-close]").forEach(
      (btn) => (btn.onclick = () => d.close()),
    );
    d.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      if (!action || busy) return;
      busy = true;
      d.querySelector("form").inert = true;
      try {
        const done = await action();
        if (done !== false || by("desk").hidden) d.close();
      } catch (err) {
        d.querySelector("#stock-error").textContent = err.message;
      } finally {
        busy = false;
        d.querySelector("form").inert = false;
      }
    };
    d.showModal();
    return d;
  }
  async function persist(next, reset = false) {
    inventory = next;
    const ok = await saveAll();
    render(ok && reset);
    return ok;
  }
  function field(id, title, value, mode = "decimal") {
    return (
      "<label>" +
      title +
      '<input id="stock-' +
      id +
      '" type="text" inputmode="' +
      mode +
      '" value="' +
      escapeText(value) +
      '" maxlength="' +
      (mode === "text" ? 120 : 20) +
      '" required></label>'
    );
  }
  function edit(p) {
    const unit = p?.unit || "ml";
    const d = dialog(
      p ? "Sửa mỹ phẩm" : "Thêm mỹ phẩm",
      field("name", "Tên mỹ phẩm", p?.name || "", "text") +
        '<div class="stk-pair"><label>Đơn vị<select id="stock-unit" ' +
        (p ? "disabled" : "") +
        ">" +
        units
          .map(
            (u) =>
              "<option " +
              (u === unit ? "selected" : "") +
              ">" +
              u +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        field(
          "quantity",
          p ? "Tồn hiện tại" : "Tồn ban đầu",
          p ? decimal(p.quantity) : "",
        ) +
        "</div>" +
        '<div class="stk-pair">' +
        field("dose", "Định mức mỗi lượt", p ? decimal(p.dose) : "1") +
        field("threshold", "Báo sắp hết (lượt)", p?.threshold ?? 5, "numeric") +
        '</div><div class="stk-summary" id="stock-estimate" aria-live="polite"></div>',
      p ? "Lưu thay đổi" : "Thêm mỹ phẩm",
      async () => {
        const name = by("stock-name").value.trim(),
          unit = by("stock-unit").value;
        if (!name) throw Error("Nhập tên mỹ phẩm.");
        const quantity = amount(by("stock-quantity").value, unit),
          dose = amount(by("stock-dose").value, unit);
        if (!dose) throw Error("Định mức phải lớn hơn 0.");
        const threshold = integer(by("stock-threshold").value, 0, 999999);
        const next = {
          id: p?.id || crypto.randomUUID(),
          name,
          unit,
          dose,
          threshold,
          quantity: 0,
          history: [],
        };
        if (p) {
          next.quantity = p.quantity;
          next.history = p.history;
        } else if (quantity) move(next, quantity, today(), "Tồn ban đầu");
        return persist(
          p
            ? inventory.map((row) => (row.id === p.id ? next : row))
            : [next, ...inventory],
          !p,
        );
      },
    );
    by("stock-quantity").readOnly = !!p;
    function estimate() {
      const u = by("stock-unit").value;
      by("stock-dose").readOnly = u === "lượt";
      if (u === "lượt") by("stock-dose").value = "1";
      let summary = "Ví dụ 100 ml, mỗi lượt dùng 2,5 ml, còn 40 lượt.";
      try {
        const quantity = amount(by("stock-quantity").value, u),
          dose = amount(by("stock-dose").value, u);
        if (dose)
          summary =
            "Còn " + number(stockUses({ quantity, dose })) + " lượt sử dụng.";
      } catch {}
      by("stock-estimate").textContent = summary;
    }
    d.oninput = estimate;
    estimate();
  }
  function details(p) {
    dialog(
      p.name,
      '<div class="stk-summary"><strong>' +
        number(stockUses(p)) +
        " lượt</strong> · Tồn " +
        format(p.quantity, p.unit) +
        "<br>Mỗi lượt " +
        format(p.dose, p.unit) +
        " · Báo khi còn " +
        number(p.threshold) +
        " lượt</div>" +
        '<div class="stk-controls"><button type="button" class="stk-btn" id="stock-edit">Sửa thông tin</button><button type="button" class="stk-btn" id="stock-count">Kiểm kê</button></div>' +
        '<h3>Lịch sử kho</h3><div class="stk-log">' +
        ([...p.history]
          .reverse()
          .map(
            (h) =>
              "<div><span>" +
              escapeText(h.note) +
              "<small>" +
              escapeText(h.date.split("-").reverse().join("/")) +
              '</small></span><strong class="' +
              (h.delta > 0 ? "stk-increase" : "") +
              '">' +
              (h.delta > 0 ? "+" : "") +
              format(h.delta, p.unit) +
              "</strong></div>",
          )
          .join("") || "Chưa có biến động.") +
        "</div>" +
        '<button type="button" class="stk-btn stk-danger" id="stock-delete">Xóa mỹ phẩm</button>',
    );
    by("stock-edit").onclick = () => edit(p);
    by("stock-count").onclick = () => adjust(p, "count");
    by("stock-delete").onclick = async (event) => {
      const detail = event.currentTarget.closest("dialog");
      if (
        !(await appConfirm(
          "Xóa mỹ phẩm?",
          "Toàn bộ lịch sử và số lượng tồn của “" + p.name + "” sẽ bị xóa.",
          "Xóa mỹ phẩm",
          "trash",
          true,
        ))
      )
        return;
      if (await persist(inventory.filter((v) => v.id !== p.id))) detail.close();
    };
  }
  function adjust(p, mode) {
    const use = mode === "use",
      count = mode === "count";
    const label = use ? "Sử dụng" : count ? "Kiểm kê" : "Nhập kho";
    const d = dialog(
      label,
      '<div class="stk-summary"><strong>' +
        escapeText(p.name) +
        "</strong><br>Tồn " +
        format(p.quantity, p.unit) +
        " · " +
        number(stockUses(p)) +
        " lượt</div>" +
        (use
          ? field("uses", "Số lượt sử dụng", 1, "numeric")
          : field(
              "amount",
              (count ? "Tồn thực tế" : "Số lượng nhập") + " (" + p.unit + ")",
              "",
            )) +
        '<label>Ngày ghi nhận<input id="stock-date" type="date" required value="' +
        today() +
        '" max="' +
        today() +
        '"></label><label>Ghi chú<input type="text" id="stock-note" maxlength="200" placeholder="Không bắt buộc"></label><small id="stock-result" aria-live="polite"></small>',
      use ? "Trừ kho" : count ? "Cập nhật" : "Nhập kho",
      async () => {
        const change = delta(),
          updated = structuredClone(p);
        const note = by("stock-note").value.trim();
        move(
          updated,
          change,
          by("stock-date").value,
          label +
            (use ? " " + number(-change / p.dose) + " lượt" : "") +
            (note ? " · " + note : ""),
          use ? -change / p.dose : undefined,
        );
        return persist(inventory.map((v) => (v.id === p.id ? updated : v)));
      },
    );
    function delta() {
      if (use)
        return -integer(by("stock-uses").value, 1, stockUses(p)) * p.dose;
      const value = amount(by("stock-amount").value, p.unit);
      if (count && value === p.quantity) throw Error("Tồn kho chưa thay đổi.");
      if (!count && !value) throw Error("Số lượng nhập phải lớn hơn 0.");
      return count ? value - p.quantity : value;
    }
    function preview() {
      try {
        const quantity = p.quantity + delta();
        by("stock-result").textContent =
          "Sau khi lưu còn " +
          format(quantity, p.unit) +
          " · " +
          number(stockUses({ quantity, dose: p.dose })) +
          " lượt.";
      } catch {
        by("stock-result").textContent = "";
      }
    }
    d.oninput = preview;
    preview();
  }
  function choose() {
    if (!inventory.some(stockUses)) return Promise.resolve([]);
    return new Promise((resolve) => {
      const products = inventory.filter(stockUses);
      const d = dialog(
        "Mỹ phẩm đã dùng",
        '<div class="stk-hint">Chọn số lượt cần trừ cho buổi này.</div><div class="stk-picker">' +
          products
            .map(
              (p) =>
                '<div class="stk-pick"><span><strong>' +
                escapeText(p.name) +
                "</strong><small>Còn " +
                number(stockUses(p)) +
                " lượt · " +
                format(p.dose, p.unit) +
                '/lượt</small></span><div class="stk-step"><button type="button" class="stk-minus" aria-label="Giảm ' +
                escapeText(p.name) +
                '" disabled>' +
                minus +
                '</button><output>0</output><button type="button" class="stk-plus" aria-label="Tăng ' +
                escapeText(p.name) +
                '">' +
                plus +
                "</button></div></div>",
            )
            .join("") +
          "</div>",
        "Không trừ kho",
        () => {
          d.close();
          resolve(
            products.flatMap((p, i) =>
              uses[i] ? [{ id: p.id, uses: uses[i] }] : [],
            ),
          );
        },
        () => resolve(null),
      );
      const uses = products.map(() => 0);
      d.querySelectorAll(".stk-pick").forEach((row, i) => {
        const sub = row.querySelector(".stk-minus"),
          add = row.querySelector(".stk-plus");
        function bump(n) {
          uses[i] += n;
          row.querySelector("output").textContent = uses[i];
          sub.disabled = uses[i] === 0;
          add.disabled = uses[i] === stockUses(products[i]);
          d.querySelector("button[type=submit]").textContent = uses.some(
            Boolean,
          )
            ? "Xác nhận trừ kho"
            : "Không trừ kho";
        }
        sub.onclick = () => bump(-1);
        add.onclick = () => bump(1);
      });
    });
  }
  function apply(updates, note = "", date = today()) {
    const byProduct = new Map();
    for (const { id, uses } of updates) {
      const p = inventory.find((v) => v.id === id);
      if (
        !p ||
        byProduct.has(id) ||
        !Number.isSafeInteger(uses) ||
        uses < 1 ||
        uses > stockUses(p)
      )
        throw Error("Không đủ mỹ phẩm hoặc số lượt không hợp lệ.");
      const updated = structuredClone(p);
      move(
        updated,
        -uses * p.dose,
        date,
        "Dùng " + uses + " lượt" + (note ? " · " + note : ""),
        uses,
      );
      byProduct.set(id, updated);
    }
    inventory = inventory.map((p) => byProduct.get(p.id) || p);
  }
  return { render, edit, choose, apply };
})();
function renderStock() {
  stockUI.render();
}
function addProduct() {
  stockUI.edit();
}
function chooseStockUsage() {
  return stockUI.choose();
}
function applyStockUsage(updates, note, date) {
  stockUI.apply(updates, note, date);
}
