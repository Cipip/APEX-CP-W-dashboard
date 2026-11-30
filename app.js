const expiryData = window.APEX_EXPIRY_DATA;
const expiryRows = document.querySelector("#expiry-rows");
const sortButton = document.querySelector("#sort-expiry");
const updateText = document.querySelector("#update-text");
let ascending = true;
let zoom = 1;

function daysUntil(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  const todayDate = new Date();
  const today = Date.UTC(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  return Math.round((target - today) / 86400000);
}

function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("ro-RO", { day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(year, month - 1, day));
}

function renderExpiryRows() {
  const sorted = [...expiryData].sort((a, b) => {
    const difference = daysUntil(a.expiresOn) - daysUntil(b.expiresOn);
    return ascending ? difference : -difference;
  });

  expiryRows.innerHTML = sorted.map((record) => {
    const days = daysUntil(record.expiresOn);
    const state = days < 0 ? "is-expired" : days === 0 ? "is-today" : "";
    const dayLabel = days < 0 ? "zile întârziere" : days === 0 ? "azi" : "zile";
    return `
      <div class="expiry-row ${state}" role="row">
        <span class="days-left" role="cell">${Math.abs(days)}<small>${dayLabel}</small></span>
        <span class="record-name" role="cell">${record.name}</span>
        <time class="expiry-date" role="cell" datetime="${record.expiresOn}">${formatDate(record.expiresOn)}</time>
      </div>
    `;
  }).join("");

  sortButton.setAttribute("aria-pressed", String(!ascending));
  sortButton.querySelector("span").textContent = ascending ? "↑" : "↓";
}

sortButton.addEventListener("click", () => {
  ascending = !ascending;
  renderExpiryRows();
});

document.querySelector("#toggle-labels").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const hidden = document.querySelector("#map-world").classList.toggle("labels-hidden");
  button.setAttribute("aria-pressed", String(hidden));
  button.setAttribute("aria-label", hidden ? "Arată etichetele hărții" : "Ascunde etichetele hărții");
});

function setZoom(nextZoom) {
  zoom = Math.max(0.85, Math.min(1.55, nextZoom));
  document.querySelector("#map-world").style.transform = `scale(${zoom})`;
}

document.querySelector("#zoom-in").addEventListener("click", () => setZoom(zoom + 0.12));
document.querySelector("#zoom-out").addEventListener("click", () => setZoom(zoom - 0.12));
document.querySelector("#recenter-map").addEventListener("click", () => setZoom(1));

const today = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", year: "numeric" }).format(new Date());
updateText.textContent = `Zile calculate la ${today} din APEX_BD.xlsx`;
renderExpiryRows();
