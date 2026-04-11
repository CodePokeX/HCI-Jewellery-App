export const API = "http://localhost:5000/api";

/** Seed data uses ../ paths; pages live in /client so images must load as ./… */
export function clientImageUrl(path) {
  if (!path || typeof path !== "string") return "";
  return path.replace(/^\.\.\//, "./");
}

export async function getProducts() {
  try {
    const res = await fetch(`${API}/products`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function getProduct(id) {
  if (id == null || id === "") return null;
  try {
    const res = await fetch(`${API}/products/${encodeURIComponent(id)}`);
    const data = await res.json();
    if (!res.ok) return null;
    if (data && data.message && !data.name) return null;
    return data;
  } catch {
    return null;
  }
}