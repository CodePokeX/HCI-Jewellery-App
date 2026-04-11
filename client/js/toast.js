const DEFAULT_MS = 4000;

function ensureRoot() {
  let root = document.getElementById("toast-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "toast-root";
    root.className = "toast-root";
    root.setAttribute("aria-live", "polite");
    document.body.appendChild(root);
  }
  return root;
}

/**
 * @param {string} message
 * @param {"success" | "error" | "info"} [type]
 * @param {number} [durationMs]
 */
export function showToast(message, type = "info", durationMs = DEFAULT_MS) {
  const root = ensureRoot();
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.setAttribute("role", "status");
  el.textContent = message;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add("toast--visible"));
  const hide = () => {
    el.classList.remove("toast--visible");
    setTimeout(() => el.remove(), 320);
  };
  setTimeout(hide, durationMs);
}

window.showToast = showToast;
