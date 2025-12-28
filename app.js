// ============================
// Persistência (localStorage)
// ============================
const STORAGE_KEY = "despesas_app_v1";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { expenses: [], splitCount: 1 };
    const parsed = JSON.parse(raw);

    // validação básica
    const expenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
    const splitCount = Number(parsed.splitCount) || 1;

    // normaliza valores
    const normalized = expenses
      .map((e) => ({
        name: String(e.name ?? "").trim(),
        value: Number(e.value),
      }))
      .filter((e) => e.name && Number.isFinite(e.value) && e.value >= 0);

    return { expenses: normalized, splitCount: Math.max(1, splitCount) };
  } catch {
    return { expenses: [], splitCount: 1 };
  }
}

function saveState() {
  const data = {
    expenses,
    splitCount: Math.max(1, Number(splitCountInput.value || 1)),
    updatedAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ============================
// Estado
// ============================
const initial = loadState();
const expenses = initial.expenses;

// ============================
// Elementos
// ============================
const nameInput = document.getElementById("name");
const valueInput = document.getElementById("value");
const splitCountInput = document.getElementById("splitCount");

const addBtn = document.getElementById("addBtn");
const clearBtn = document.getElementById("clearBtn");
const calcBtn = document.getElementById("calcBtn");

const listEl = document.getElementById("list");
const subtotalEl = document.getElementById("subtotal");
const totalEl = document.getElementById("total");
const itemsCountEl = document.getElementById("itemsCount");
const perPersonEl = document.getElementById("perPerson");
const splitHintEl = document.getElementById("splitHint");

const toastEl = document.getElementById("toast");
const toastTextEl = document.getElementById("toastText");

// aplica split salvo
splitCountInput.value = initial.splitCount;

// ============================
// Utils
// ============================
const brl = (n) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function showToast(msg) {
  toastTextEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

// Aceita: "10", "10,5", "10.5", "1.234,56", "1234,56"
function parseBRL(text) {
  if (!text) return NaN;
  let s = String(text).trim();
  s = s.replace(/\s/g, "").replace(/[R$\u00A0]/g, "");

  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  }
  s = s.replace(/[^0-9.\-]/g, "");

  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function computeTotal() {
  return expenses.reduce((acc, e) => acc + e.value, 0);
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// ============================
// Render
// ============================
function render() {
  if (expenses.length === 0) {
    listEl.innerHTML =
      '<div class="empty">Nenhuma despesa ainda. Adicione um item acima 👆</div>';
  } else {
    listEl.innerHTML = expenses
      .map(
        (e, idx) => `
        <div class="item">
          <div>
            <div class="name">${escapeHtml(e.name)}</div>
            <div class="muted">Item #${idx + 1}</div>
          </div>
          <div class="value">${brl(e.value)}</div>
          <button class="remove" data-remove="${idx}" title="Remover">✕</button>
        </div>
      `
      )
      .join("");
  }

  const total = computeTotal();
  subtotalEl.textContent = brl(total);
  totalEl.textContent = brl(total);
  itemsCountEl.textContent = `${expenses.length} ${
    expenses.length === 1 ? "item" : "itens"
  }`;

  recalcSplit();
}

function recalcSplit() {
  const total = computeTotal();
  const split = Math.max(1, Number(splitCountInput.value || 1));
  splitCountInput.value = split;

  perPersonEl.textContent = brl(total / split);
  splitHintEl.textContent = `Dividindo por ${split}`;

  // salva também quando muda a divisão
  saveState();
}

// ============================
// Ações
// ============================
function addExpense() {
  const name = nameInput.value.trim();
  const value = parseBRL(valueInput.value);

  if (!name) {
    showToast("Informe um nome/título para a despesa.");
    nameInput.focus();
    return;
  }
  if (!Number.isFinite(value) || value <= 0) {
    showToast("Informe um valor válido (ex: 99,90).");
    valueInput.focus();
    return;
  }

  expenses.push({ name, value });
  nameInput.value = "";
  valueInput.value = "";
  nameInput.focus();

  saveState();
  showToast("Despesa adicionada!");
  render();
}

function clearAll() {
  if (expenses.length === 0) return showToast("Nada para limpar.");
  const ok = confirm("Tem certeza que deseja limpar todas as despesas?");
  if (!ok) return;

  expenses.length = 0;
  saveState();
  showToast("Lista limpa!");
  render();
}

// ============================
// Eventos
// ============================
addBtn.addEventListener("click", addExpense);

valueInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addExpense();
});

clearBtn.addEventListener("click", clearAll);

calcBtn.addEventListener("click", () => {
  recalcSplit();
  showToast("Total calculado!");
});

splitCountInput.addEventListener("input", recalcSplit);

listEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-remove]");
  if (!btn) return;

  const idx = Number(btn.dataset.remove);
  if (!Number.isFinite(idx)) return;

  const removed = expenses.splice(idx, 1)[0];
  saveState();
  showToast(`Removido: ${removed?.name ?? "item"}`);
  render();
});

// Inicial
render();
