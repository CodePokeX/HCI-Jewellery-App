import { showToast } from "./toast.js";

const API = "http://localhost:5000/api/auth";

document.getElementById("registerForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const msg = document.getElementById("msg");

  try {
    const res = await fetch(`${API}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Registration failed");
    }

    localStorage.setItem("user", JSON.stringify(data));
    if (msg) msg.textContent = "";
    showToast("Account created. Welcome to TAAVINI.", "success");
    window.location.href = "index.html";
  } catch (err) {
    if (msg) msg.textContent = err.message;
    showToast(err.message, "error");
  }
});
