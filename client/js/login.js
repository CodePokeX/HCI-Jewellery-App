import { showToast } from "./toast.js";

const API = "http://localhost:5000/api/auth";

function safeNext(raw) {
  if (!raw || typeof raw !== "string") return "index.html";
  if (raw.includes("://") || raw.startsWith("//")) return "index.html";
  if (!/^[\w./?=&%-]+$/i.test(raw)) return "index.html";
  return raw;
}

document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const msg = document.getElementById("msg");

  try {
    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Login failed");
    }

    localStorage.setItem("user", JSON.stringify(data));
    if (msg) msg.textContent = "";
    showToast("Signed in successfully.", "success");

    const params = new URLSearchParams(window.location.search);
    const dest = safeNext(params.get("next"));
    window.location.href = dest;
  } catch (err) {
    if (msg) msg.textContent = err.message;
    showToast(err.message, "error");
  }
});
