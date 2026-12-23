let signedIn;
function applyUser(user) {
  signedIn = user;
  by("desk").classList.toggle("limited", !user.admin);
  by("desk").classList.toggle("first-login", user.temporary);
  by("my-email").textContent = user.email;
  by("my-role").textContent = user.admin ? "Quản trị viên" : "Nhân viên";
  by("staff-panel").hidden = by("new-account").hidden = !user.admin;
  if (!user.admin) {
    const shortcut = by("service-shortcut");
    shortcut.innerHTML = icon("coins") + "Khoản cần thu";
    shortcut.onclick = () => showClients("unpaid");
  }
}
function showPassword() {
  const forced = signedIn.temporary;
  by("password-form").reset();
  by("password-error").textContent = "";
  by("password-user").value = signedIn.email;
  by("password-heading").textContent = forced
    ? "Đặt mật khẩu riêng"
    : "Đổi mật khẩu";
  by("current-label").textContent = forced
    ? "Mật khẩu tạm"
    : "Mật khẩu hiện tại";
  by("password-hint").textContent = forced
    ? "Xin chào " +
      signedIn.email +
      ". Hãy đổi mật khẩu tạm trước khi mở sổ spa."
    : "Các thiết bị khác sẽ phải đăng nhập lại sau khi bạn đổi mật khẩu.";
  by("close-password").hidden = forced;
  by("exit-password").hidden = !forced;
  openModal("password-dialog");
}
by("change-password").onclick = showPassword;
by("password-dialog").oncancel = (e) => {
  if (signedIn.temporary || by("password-form").inert) e.preventDefault();
};
by("password-dialog").onclose = () => by("password-form").reset();
by("password-form").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.currentTarget,
    err = by("password-error");
  const current = by("current-password").value,
    password = by("next-password").value;
  if (password !== by("confirm-password").value) {
    err.textContent = "Hai lần nhập mật khẩu mới chưa khớp.";
    return;
  }
  err.textContent = "";
  form.inert = true;
  try {
    const forced = signedIn.temporary;
    const { user } = await request("password", { current, password });
    applyUser(user);
    closeModal("password-dialog");
    if (forced) {
      location.reload();
      return;
    }
    notify("Đã đổi mật khẩu");
  } catch (error) {
    err.textContent = error.message;
  } finally {
    form.inert = false;
  }
};

async function loadAccounts() {
  if (!signedIn.admin) return;
  const list = by("staff-list");
  list.textContent = "Đang tải…";
  try {
    const { accounts } = await request("accounts");
    list.replaceChildren();
    if (!accounts.length) list.textContent = "Chưa có tài khoản nhân viên.";
    for (const account of accounts) {
      const row = document.createElement("div");
      row.className = "staff-row";
      const { disabled, temporary, email } = account;
      const state = disabled
        ? "Đã khóa"
        : temporary
          ? "Chờ đổi mật khẩu"
          : "Đang hoạt động";
      row.innerHTML =
        "<div><strong>" +
        escapeText(email) +
        "</strong><small>" +
        state +
        '</small></div><div class="team-actions"><button class="link reset-staff">Đặt lại mật khẩu</button><button class="link toggle-staff">' +
        (disabled ? "Mở khóa" : "Khóa") +
        "</button></div>";
      row.querySelector(".reset-staff").onclick = () => editAccount(email);
      row.querySelector(".toggle-staff").onclick = async () => {
        if (
          !(await appConfirm(
            disabled ? "Mở khóa tài khoản?" : "Khóa tài khoản?",
            email +
              (disabled
                ? " sẽ có thể đăng nhập lại."
                : " sẽ bị đăng xuất trên mọi thiết bị và không thể đăng nhập cho đến khi được mở khóa."),
            disabled ? "Mở khóa" : "Khóa",
            "lock",
            !disabled,
          ))
        )
          return;
        row.inert = true;
        try {
          await request("disable", { email, disabled: !disabled });
          await loadAccounts();
        } catch (err) {
          row.inert = false;
          appNotice(err.message);
        }
      };
      list.append(row);
    }
  } catch (err) {
    list.textContent = err.message;
  }
}
function randomPassword() {
  by("copy-password").textContent = "Sao chép";
  const raw = crypto.getRandomValues(new Uint8Array(12));
  by("staff-password").value = btoa(String.fromCharCode(...raw))
    .replaceAll("/", "-")
    .replaceAll("+", "_");
}
by("random-password").onclick = randomPassword;
by("copy-password").onclick = async () => {
  try {
    await navigator.clipboard.writeText(by("staff-password").value);
    by("copy-password").textContent = "Đã sao chép";
  } catch {
    by("staff-password").select();
    by("account-error").textContent = "Hãy sao chép phần mật khẩu đã chọn.";
  }
};
by("staff-password").oninput = () =>
  (by("copy-password").textContent = "Sao chép");
by("new-account").onclick = () => editAccount();
function editAccount(email = "") {
  const reset = !!email;
  by("account-heading").textContent = by("save-account").textContent = reset
    ? "Đặt lại mật khẩu"
    : "Tạo tài khoản";
  by("staff-email").value = email;
  by("staff-email").readOnly = reset;
  by("copy-password").textContent = "Sao chép";
  by("team-hint").textContent = reset
    ? "Mật khẩu cũ và tất cả phiên đăng nhập của nhân viên này sẽ hết hiệu lực."
    : "Nhân viên dùng chung sổ spa, có thể xem doanh thu, sửa hồ sơ, lịch hẹn và kho mỹ phẩm.";
  by("account-error").textContent = "";
  randomPassword();
  openModal("account-dialog");
}
by("account-dialog").onclose = () => by("account-form").reset();
by("account-dialog").oncancel = (e) => {
  if (by("account-form").inert) e.preventDefault();
};
by("account-form").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  form.inert = true;
  try {
    const reset = by("staff-email").readOnly;
    await request(reset ? "reset" : "create", {
      email: by("staff-email").value,
      password: by("staff-password").value,
    });
    closeModal("account-dialog");
    notify(reset ? "Đã đặt lại mật khẩu" : "Đã tạo tài khoản");
    await loadAccounts();
  } catch (err) {
    by("account-error").textContent = err.message;
  } finally {
    form.inert = false;
  }
};
