import { getProducts } from "./data.js";
import { renderProductCard } from "./app.js";
import { showToast } from "./toast.js";

const INITIAL_VISIBLE = 12;
const LOAD_MORE_STEP = 12;

const state = {
  allProducts: [],
  filtered: [],
  visibleCount: INITIAL_VISIBLE,
  categories: new Set(),
  subs: new Set(),
  occasions: new Set(),
  genders: new Set(),
  tags: new Set(),
  dropdownsBuilt: false,
};

function humanizeSlug(s) {
  return String(s)
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function initStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  params.getAll("cat").forEach((v) => state.categories.add(v));
  params.getAll("sub").forEach((v) => state.subs.add(v));
  params.getAll("occ").forEach((v) => state.occasions.add(v));
  params.getAll("badge").forEach((b) => {
    if (b === "BESTSELLER") state.tags.add("bestseller");
    if (b === "NEW") state.tags.add("new");
  });
  params.getAll("gen").forEach((g) => state.genders.add(g));
}

function syncUrl() {
  const p = new URLSearchParams();
  state.categories.forEach((c) => p.append("cat", c));
  state.subs.forEach((s) => p.append("sub", s));
  state.occasions.forEach((o) => p.append("occ", o));
  state.genders.forEach((g) => p.append("gen", g));
  if (state.tags.has("bestseller")) p.append("badge", "BESTSELLER");
  if (state.tags.has("new")) p.append("badge", "NEW");
  const qs = p.toString();
  const path = window.location.pathname;
  window.history.replaceState({}, "", qs ? `${path}?${qs}` : path);
}

function passesTagFilter(p) {
  if (state.tags.size === 0) return true;
  let ok = false;
  if (state.tags.has("bestseller") && p.isBestseller) ok = true;
  if (state.tags.has("new") && p.isNew) ok = true;
  return ok;
}

function applyFilterPipeline(products) {
  return products.filter((p) => {
    if (state.categories.size && !state.categories.has(p.category)) return false;
    if (state.subs.size && !state.subs.has(p.subCategory)) return false;
    if (state.occasions.size && !state.occasions.has(p.occasion)) return false;
    if (state.genders.size && !state.genders.has(p.gender)) return false;
    if (!passesTagFilter(p)) return false;
    return true;
  });
}

function sortProducts(products, sortKey) {
  const list = [...products];
  switch (sortKey) {
    case "price-asc":
      return list.sort((a, b) => a.price - b.price);
    case "price-desc":
      return list.sort((a, b) => b.price - a.price);
    case "bestselling":
      return list.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
    case "newest":
    default:
      return list.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
  }
}

function hasActiveFilters() {
  return (
    state.categories.size +
      state.subs.size +
      state.occasions.size +
      state.genders.size +
      state.tags.size >
    0
  );
}

function updateClearButton() {
  const btn = document.getElementById("clearFiltersBtn");
  if (!btn) return;
  btn.classList.toggle("is-hidden", !hasActiveFilters());
}

function renderActivePills() {
  const host = document.getElementById("activeFilters");
  if (!host) return;

  const pills = [];

  const addPill = (key, value, label) => {
    pills.push(`
      <span class="filter-tag" data-remove="${key}" data-value="${encodeURIComponent(value)}">
        ${label}
        <span aria-label="Remove">&times;</span>
      </span>`);
  };

  state.categories.forEach((c) => addPill("cat", c, humanizeSlug(c)));
  state.subs.forEach((s) => addPill("sub", s, humanizeSlug(s)));
  state.occasions.forEach((o) => addPill("occ", o, humanizeSlug(o)));
  state.genders.forEach((g) => addPill("gen", g, humanizeSlug(g)));
  if (state.tags.has("bestseller")) addPill("tag", "bestseller", "Bestsellers");
  if (state.tags.has("new")) addPill("tag", "new", "New arrivals");

  host.innerHTML = pills.join("");

  host.querySelectorAll(".filter-tag").forEach((tag) => {
    tag.addEventListener("click", (e) => {
      e.stopPropagation();
      const key = tag.dataset.remove;
      const value = decodeURIComponent(tag.dataset.value || "");
      if (key === "cat") state.categories.delete(value);
      else if (key === "sub") state.subs.delete(value);
      else if (key === "occ") state.occasions.delete(value);
      else if (key === "gen") state.genders.delete(value);
      else if (key === "tag") state.tags.delete(value);
      syncFilterInputs();
      syncUrl();
      applyAndRender({ resetVisible: true });
    });
  });

  updateClearButton();
}

function syncFilterInputs() {
  document.querySelectorAll('#filterDropdownCat input[type="checkbox"]').forEach((input) => {
    const kind = input.dataset.kind;
    const val = input.value;
    if (kind === "category") input.checked = state.categories.has(val);
    if (kind === "sub") input.checked = state.subs.has(val);
  });
  document.querySelectorAll('#filterDropdownCol input[type="checkbox"]').forEach((input) => {
    const kind = input.dataset.kind;
    const val = input.value;
    if (kind === "occasion") input.checked = state.occasions.has(val);
    if (kind === "gender") input.checked = state.genders.has(val);
    if (kind === "tag" && val === "bestseller") input.checked = state.tags.has("bestseller");
    if (kind === "tag" && val === "new") input.checked = state.tags.has("new");
  });
}

function buildFilterDropdowns() {
  if (state.dropdownsBuilt || !state.allProducts.length) return;

  const catEl = document.getElementById("filterDropdownCat");
  const colEl = document.getElementById("filterDropdownCol");
  if (!catEl || !colEl) return;

  const cats = [...new Set(state.allProducts.map((p) => p.category))].filter(Boolean).sort();
  const subs = [...new Set(state.allProducts.map((p) => p.subCategory))].filter(Boolean).sort();
  const occs = [...new Set(state.allProducts.map((p) => p.occasion))].filter(Boolean).sort();
  const gens = [...new Set(state.allProducts.map((p) => p.gender))].filter(Boolean).sort();

  catEl.innerHTML = `
    <p class="filter-dropdown__heading">Category</p>
    ${cats
      .map(
        (c) => `
      <label class="filter-option">
        <input type="checkbox" data-kind="category" value="${c}" ${state.categories.has(c) ? "checked" : ""}>
        ${humanizeSlug(c)}
      </label>`
      )
      .join("")}
    <p class="filter-dropdown__heading">Product type</p>
    ${subs
      .map(
        (s) => `
      <label class="filter-option">
        <input type="checkbox" data-kind="sub" value="${s}" ${state.subs.has(s) ? "checked" : ""}>
        ${humanizeSlug(s)}
      </label>`
      )
      .join("")}`;

  colEl.innerHTML = `
    <p class="filter-dropdown__heading">Occasion</p>
    ${occs
      .map(
        (o) => `
      <label class="filter-option">
        <input type="checkbox" data-kind="occasion" value="${o}" ${state.occasions.has(o) ? "checked" : ""}>
        ${humanizeSlug(o)}
      </label>`
      )
      .join("")}
    <p class="filter-dropdown__heading">Shop for</p>
    ${gens
      .map(
        (g) => `
      <label class="filter-option">
        <input type="checkbox" data-kind="gender" value="${g}" ${state.genders.has(g) ? "checked" : ""}>
        ${humanizeSlug(g)}
      </label>`
      )
      .join("")}
    <p class="filter-dropdown__heading">Highlights</p>
    <label class="filter-option">
      <input type="checkbox" data-kind="tag" value="bestseller" ${state.tags.has("bestseller") ? "checked" : ""}>
      Bestsellers
    </label>
    <label class="filter-option">
      <input type="checkbox" data-kind="tag" value="new" ${state.tags.has("new") ? "checked" : ""}>
      New arrivals
    </label>`;

  const onCheckboxChange = (e) => {
    const input = e.target;
    if (input.type !== "checkbox") return;
    const kind = input.dataset.kind;
    const val = input.value;
    const set =
      kind === "category"
        ? state.categories
        : kind === "sub"
          ? state.subs
          : kind === "occasion"
            ? state.occasions
            : kind === "gender"
              ? state.genders
              : null;
    if (set) {
      if (input.checked) set.add(val);
      else set.delete(val);
    } else if (kind === "tag") {
      if (input.checked) state.tags.add(val);
      else state.tags.delete(val);
    }
    syncUrl();
    applyAndRender({ resetVisible: true });
  };

  catEl.addEventListener("change", onCheckboxChange);
  colEl.addEventListener("change", onCheckboxChange);

  state.dropdownsBuilt = true;
}

function closeAllDropdowns() {
  document.querySelectorAll(".filter-dropdown.active").forEach((el) => {
    el.classList.remove("active");
  });
  document.querySelectorAll(".filter-btn[aria-expanded]").forEach((btn) => {
    btn.setAttribute("aria-expanded", "false");
  });
}

function toggleDropdown(btn, panel) {
  const open = panel.classList.contains("active");
  closeAllDropdowns();
  if (!open) {
    panel.classList.add("active");
    btn.setAttribute("aria-expanded", "true");
  }
}

function applyAndRender(options = { resetVisible: false }) {
  const sortSelect = document.getElementById("sortSelect");
  const sortKey = sortSelect?.value || "newest";

  let list = applyFilterPipeline(state.allProducts);
  list = sortProducts(list, sortKey);
  state.filtered = list;

  if (options.resetVisible) state.visibleCount = INITIAL_VISIBLE;
  if (state.visibleCount > state.filtered.length) {
    state.visibleCount = state.filtered.length;
  }

  renderGrid();
  renderActivePills();
}

function renderGrid() {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");
  const loadMoreBtn = document.getElementById("loadMoreBtn");
  if (!grid) return;

  const slice = state.filtered.slice(0, state.visibleCount);
  grid.innerHTML =
    slice.map(renderProductCard).join("") ||
    '<p class="empty-cart" style="grid-column: 1 / -1; text-align: center;">No products match your filters.</p>';

  if (countEl) {
    const total = state.filtered.length;
    const shown = slice.length;
    countEl.textContent =
      total === 0
        ? "No products"
        : shown < total
          ? `Showing ${shown} of ${total} products`
          : `Showing ${total} product${total === 1 ? "" : "s"}`;
  }

  if (loadMoreBtn) {
    const more = state.visibleCount < state.filtered.length;
    loadMoreBtn.style.display = more ? "" : "none";
    loadMoreBtn.disabled = !more;
  }
}

async function bootstrap() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  initStateFromUrl();

  let products = await getProducts();
  if (!Array.isArray(products)) products = [];
  state.allProducts = products;

  buildFilterDropdowns();
  syncFilterInputs();
  applyAndRender({ resetVisible: true });

  document.getElementById("sortSelect")?.addEventListener("change", () => {
    applyAndRender({ resetVisible: true });
  });

  document.getElementById("loadMoreBtn")?.addEventListener("click", () => {
    state.visibleCount = Math.min(
      state.visibleCount + LOAD_MORE_STEP,
      state.filtered.length
    );
    renderGrid();
  });

  document.getElementById("clearFiltersBtn")?.addEventListener("click", () => {
    state.categories.clear();
    state.subs.clear();
    state.occasions.clear();
    state.genders.clear();
    state.tags.clear();
    state.visibleCount = INITIAL_VISIBLE;
    syncFilterInputs();
    syncUrl();
    applyAndRender({ resetVisible: true });
    showToast("All filters cleared.", "info");
  });

  const btnCat = document.getElementById("filterBtnCat");
  const panelCat = document.getElementById("filterDropdownCat");
  const btnCol = document.getElementById("filterBtnCol");
  const panelCol = document.getElementById("filterDropdownCol");

  btnCat?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (panelCat) toggleDropdown(btnCat, panelCat);
  });
  btnCol?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (panelCol) toggleDropdown(btnCol, panelCol);
  });

  document.addEventListener("click", () => closeAllDropdowns());
  document.querySelectorAll(".filter-dropdown").forEach((panel) => {
    panel.addEventListener("click", (e) => e.stopPropagation());
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllDropdowns();
  });

  renderShopCompleteLook(state.allProducts);
}

function renderShopCompleteLook(products) {
  const el = document.getElementById("shopCompleteLookCarousel");
  if (!el || !products.length) return;
  const bestsellers = products.filter((p) => p.isBestseller);
  const picks =
    bestsellers.length >= 6 ? bestsellers.slice(0, 14) : products.slice(0, 14);
  el.innerHTML = picks.map(renderProductCard).join("");
}

document.addEventListener("DOMContentLoaded", bootstrap);
