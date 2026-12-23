// Keep prompts outside the dashboard so they can appear above any sheet or the login form.
function appConfirm(
  title,
  message,
  action,
  symbol = "calendar",
  danger = false,
) {
  const popup = by("app-popup");
  if (popup.open) return Promise.resolve(false);
  popup.classList.toggle("destructive", danger);
  by("popup-symbol").innerHTML = icon(symbol);
  by("popup-title").textContent = title;
  by("popup-message").textContent = message;
  by("popup-cancel").hidden = !action;
  by("popup-accept").textContent = action || "Đã hiểu";
  popup.returnValue = "";
  return new Promise((resolve) => {
    popup.onclose = () => {
      popup.onclose = null;
      resolve(popup.returnValue === "accept");
    };
    by("popup-cancel").onclick = () => popup.close("cancel");
    by("popup-accept").onclick = () => popup.close("accept");
    popup.showModal();
    (action ? by("popup-cancel") : by("popup-accept")).focus();
  });
}
function appNotice(message, title = "Thông báo") {
  return appConfirm(title, message, null, "info");
}

// Suppress browser validation bubbles, including for dynamically created forms.
document.addEventListener(
  "invalid",
  (event) => {
    event.preventDefault();
    const field = event.target;
    if (by("app-popup").open || !field.form) return;
    const v = field.validity;
    const label =
      field.getAttribute("aria-label") ||
      field.labels?.[0]?.firstChild?.textContent.trim() ||
      field.placeholder ||
      "Trường này";
    let message = "Vui lòng nhập giá trị hợp lệ.";
    if (v.customError) message = field.validationMessage;
    else if (v.badInput) message = "Vui lòng kiểm tra định dạng đã nhập.";
    else if (v.valueMissing) message = "Vui lòng điền thông tin này.";
    else if (field.type === "email")
      message = "Vui lòng nhập đúng địa chỉ email.";
    else if (v.rangeUnderflow)
      message = "Giá trị tối thiểu là " + field.min + ".";
    else if (v.rangeOverflow) message = "Giá trị tối đa là " + field.max + ".";
    else if (v.tooShort)
      message = "Nhập ít nhất " + field.minLength + " ký tự.";
    else if (v.stepMismatch && field.type === "number" && !field.step)
      message = "Vui lòng nhập số nguyên.";
    appNotice(message, label.replace(/\s*\*$/, "")).then(() => field.focus());
  },
  true,
);
