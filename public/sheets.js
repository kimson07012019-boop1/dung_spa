// A pull on the grip never submits a form. Keep swipes on the form for scrolling.
(() => {
  const desk = document.getElementById("desk");
  const compact = matchMedia("(max-width: 700px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const viewport = window.visualViewport;
  const active = new Map();

  // The on-screen keyboard can shrink the visual viewport without changing dvh.
  function fitKeyboard() {
    if (!active.size || !viewport || viewport.scale !== 1) return;
    const bottom = Math.max(
      0,
      innerHeight - viewport.height - viewport.offsetTop,
    );
    desk.style.setProperty("--sheet-height", viewport.height + "px");
    desk.style.setProperty("--sheet-bottom", bottom + "px");
  }

  function present(dialog) {
    const grip = document.createElement("div");
    grip.className = "sheet-grip";
    grip.setAttribute("aria-hidden", "true");
    dialog.prepend(grip);
    let y = 0,
      speed = 0,
      frame = 0,
      pointer,
      start,
      offset,
      samples;
    let height = dialog.offsetHeight;

    function paint() {
      dialog.style.translate = y ? "0 " + y + "px" : "";
      dialog.style.setProperty(
        "--sheet-opacity",
        Math.max(0, 1 - Math.abs(y) / height),
      );
    }

    function cancel() {
      // requestClose respects oncancel (e.g. when an inventory save is in flight).
      if (dialog.requestClose) dialog.requestClose();
      else if (dialog.dispatchEvent(new Event("cancel", { cancelable: true })))
        dialog.close();
      if (dialog.open) settle(false);
    }

    function settle(dismiss, damping = 1) {
      cancelAnimationFrame(frame);
      if (reduced.matches || (dismiss && y >= height)) {
        y = speed = 0;
        paint();
        if (dismiss) cancel();
        return;
      }
      const target = dismiss ? height : 0;
      const omega = (2 * Math.PI) / 0.29;
      let last = performance.now();

      // Bound integration steps even if a frame is dropped. A new pointer can
      // take control from the last painted position at any point in this spring.
      function tick(now) {
        let remaining = Math.min(0.05, (now - last) / 1000);
        last = now;
        while (remaining > 0) {
          const dt = Math.min(remaining, 1 / 180);
          speed +=
            (omega ** 2 * (target - y) - 2 * damping * omega * speed) * dt;
          y += speed * dt;
          remaining -= dt;
        }
        if (
          reduced.matches ||
          (dismiss && y >= height) ||
          (Math.abs(target - y) < 0.4 && Math.abs(speed) < 8)
        ) {
          y = target;
          speed = 0;
          paint();
          if (dismiss) cancel();
          return;
        }
        paint();
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    function remember(event) {
      samples.push({ y, t: event.timeStamp });
      while (samples.length > 1 && event.timeStamp - samples[0].t > 90)
        samples.shift();
    }

    grip.onpointerdown = (event) => {
      if (
        !event.isPrimary ||
        event.button ||
        pointer != null ||
        dialog.querySelector("form[inert]")
      )
        return;
      cancelAnimationFrame(frame);
      pointer = event.pointerId;
      grip.setPointerCapture(pointer);
      start = event.clientY;
      offset = y;
      height = dialog.offsetHeight;
      samples = [];
      remember(event);
    };
    grip.onpointermove = (event) => {
      if (event.pointerId !== pointer) return;
      const position = offset + event.clientY - start;
      // Soft resistance above the resting position; 1:1 below it.
      y = position < 0 ? (position * 0.38) / (1 - position / 160) : position;
      remember(event);
      paint();
    };
    grip.onpointerup =
      grip.onpointercancel =
      grip.onlostpointercapture =
        (event) => {
          if (event.pointerId !== pointer) return;
          pointer = null;
          remember(event);
          const first = samples[0];
          speed =
            ((y - first.y) * 1000) / Math.max(1, event.timeStamp - first.t);
          const pulled =
            event.type === "pointerup" && event.clientY - start > 8;
          const dismiss = pulled && y + speed * 0.21 > height * 0.4;
          settle(dismiss, Math.abs(speed) > 150 ? 0.82 : 1);
        };

    active.set(dialog, {
      grip,
      dispose() {
        cancelAnimationFrame(frame);
        dialog.style.removeProperty("translate");
        dialog.style.removeProperty("--sheet-opacity");
        grip.remove();
        active.delete(dialog);
      },
    });
    fitKeyboard();
    if (!reduced.matches) {
      y = height;
      paint();
      settle(false);
    }
  }

  function sync(dialog) {
    const sheet = active.get(dialog);
    if (!compact.matches || !dialog.open || !dialog.isConnected) {
      sheet?.dispose();
    } else if (!sheet) {
      present(dialog);
    } else if (!sheet.grip.isConnected) {
      // The appointment view sometimes replaces its contents while open.
      dialog.prepend(sheet.grip);
    }
  }

  // Stock dialogs are created dynamically; all dialogs share the same lifecycle.
  new MutationObserver((changes) => {
    for (const { target } of changes)
      if (target instanceof HTMLDialogElement) sync(target);
  }).observe(desk, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["open"],
  });
  compact.addEventListener("change", () =>
    desk.querySelectorAll("dialog[open]").forEach(sync),
  );
  viewport?.addEventListener("resize", fitKeyboard);
  viewport?.addEventListener("scroll", fitKeyboard);
  desk.querySelectorAll("dialog[open]").forEach(sync);
})();
