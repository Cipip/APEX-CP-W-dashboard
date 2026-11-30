const workbookData = window.APEX_DASHBOARD_DATA;
const pageMode = document.body.dataset.page;
const networkLinks = document.querySelector("#network-links");
const networkNodes = document.querySelector("#network-nodes");
const networkContent = document.querySelector("#network-content");

const categories = [
  { id: "expiry", name: "Expiră", tone: "expiry", x: 50, y: 28, emptyX: 50, emptyY: 12 },
  { id: "daily", name: "Zilnic", tone: "daily", x: 23, y: 55, emptyX: 9, emptyY: 44 },
  { id: "projects", name: "Proiecte", tone: "projects", x: 73, y: 55, emptyX: 91, emptyY: 44 },
  { id: "home", name: "Casa Popa", tone: "home", x: 23, y: 82, emptyX: 9, emptyY: 82 },
  { id: "family", name: "Familie", buttonLabel: "Familia", tone: "family", x: 73, y: 82, emptyX: 91, emptyY: 82 },
];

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

function formatDays(days) {
  if (days < 0) return `${Math.abs(days)} zile întârziere`;
  if (days === 1) return "1 zi";
  return `${days} zile`;
}

function escapeHTML(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}

function indexedRecords() {
  return Object.fromEntries(
    categories.map(({ id }) => [
      id,
      (workbookData[id] || []).map((record, index) => ({
        ...record,
        index,
        ...(record.expiresOn ? { daysRemaining: daysUntil(record.expiresOn) } : {}),
      })),
    ]),
  );
}

function renderExpiryRows(container, records, rowClass) {
  container.innerHTML = records.map((record) => {
    const state = record.daysRemaining < 0 ? "is-expired" : record.daysRemaining === 0 ? "is-today" : "";
    const dayLabel = record.daysRemaining < 0 ? "zile expirate" : record.daysRemaining === 1 ? "zi" : "zile";
    return `
      <div class="${rowClass} ${state}" data-list-category="expiry" data-item-index="${record.index}">
        <span class="days-left">${Math.abs(record.daysRemaining)}<small>${dayLabel}</small></span>
        <span class="record-name">${escapeHTML(record.name)}</span>
        <time class="expiry-date" datetime="${record.expiresOn}">${formatDate(record.expiresOn)}</time>
      </div>
    `;
  }).join("");
}

function renderCategoryItems(container, categoryId, records, rowClass, emptyMessage) {
  if (records.length === 0) {
    container.innerHTML = `<p class="${rowClass === "category-entry" ? "empty-content" : "dropdown-empty"}">${emptyMessage}</p>`;
    return;
  }

  container.innerHTML = records.map((record) => `
    <div class="${rowClass}" data-list-category="${categoryId}" data-item-index="${record.index}">
      <span>${escapeHTML(record.name)}</span>
      ${record.daysRemaining === undefined ? "" : `<small>${formatDays(record.daysRemaining)}</small>`}
    </div>
  `).join("");
}

function getUpcomingExpiry(records) {
  return records
    .filter((record) => record.daysRemaining >= 0 && record.daysRemaining <= 10)
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
    .slice(0, 5);
}

function getItemPositions(categoryId, count, centered = false) {
  if (categoryId === "expiry") {
    if (count === 1) return [{ x: 50, y: 12 }];
    return Array.from({ length: count }, (_, index) => ({
      x: count === 2 ? [32, 68][index] : 16 + (68 * index) / (count - 1),
      y: 12,
    }));
  }

  if (centered) {
    return Array.from({ length: count }, (_, index) => ({
      x: count === 1 ? 50 : 16 + (68 * index) / (count - 1),
      y: 20,
    }));
  }

  const layouts = {
    daily: [{ x: 9, y: 44 }, { x: 30, y: 43 }, { x: 19, y: 69 }],
    projects: [{ x: 55, y: 43 }, { x: 87, y: 43 }, { x: 73, y: 65 }],
    home: [{ x: 8, y: 69 }, { x: 27, y: 68 }, { x: 46, y: 69 }],
    family: [{ x: 87, y: 69 }, { x: 73, y: 68 }, { x: 55, y: 69 }],
  };
  const layout = layouts[categoryId] || [];
  return Array.from({ length: count }, (_, index) => layout[index] || {
    x: 12 + (index % 4) * 22,
    y: 45 + Math.floor(index / 4) * 15,
  });
}

function connectionMarkup(from, to, targetType) {
  const width = networkContent.clientWidth;
  const height = networkContent.clientHeight;
  const diameterFor = (type) => {
    if (type === "category") return Math.max(90, Math.min(128, width * 0.18));
    if (type === "item") return Math.max(68, Math.min(84, width * 0.115));
    return Math.max(62, Math.min(76, width * 0.1));
  };
  const radiiFor = (type) => {
    const radius = diameterFor(type) / 2;
    return { x: radius * 1000 / width, y: radius * 900 / height };
  };
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const sourceRadius = radiiFor("category");
  const targetRadius = radiiFor(targetType);
  const sourceEdge = 1 / Math.sqrt((dx / sourceRadius.x) ** 2 + (dy / sourceRadius.y) ** 2);
  const targetEdge = 1 / Math.sqrt((dx / targetRadius.x) ** 2 + (dy / targetRadius.y) ** 2);
  const x1 = from.x + dx * sourceEdge;
  const y1 = from.y + dy * sourceEdge;
  const x2 = to.x - dx * targetEdge;
  const y2 = to.y - dy * targetEdge;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-start="url(#network-arrow)" marker-end="url(#network-arrow)" />`;
}

function renderNetwork(recordsByCategory, visibleCategoryIds = categories.map(({ id }) => id), centeredCategory = null) {
  const lines = [];
  const nodes = [];

  for (const category of categories.filter(({ id }) => visibleCategoryIds.includes(id))) {
    const records = recordsByCategory[category.id];
    const centered = centeredCategory === category.id;
    const categoryPosition = centered ? { x: 50, y: 55, emptyX: 50, emptyY: 20 } : category;
    const positions = getItemPositions(category.id, records.length, centered);
    const categoryCenter = { x: categoryPosition.x * 10, y: categoryPosition.y * 9 };

    nodes.push(`
      <button class="network-node category-node tone-${category.tone}" type="button"
        data-category-id="${category.id}" style="left:${categoryPosition.x}%;top:${categoryPosition.y}%"
        aria-label="${category.name}, ${records.length} înregistrări">
        <span class="node-title">${category.name}</span>
      </button>
    `);

    if (records.length === 0) {
      const position = { x: categoryPosition.emptyX, y: categoryPosition.emptyY };
      lines.push(connectionMarkup(categoryCenter, { x: position.x * 10, y: position.y * 9 }, "count"));
      nodes.push(`
        <button class="network-node count-node tone-${category.tone}" type="button"
          data-category-id="${category.id}" style="left:${position.x}%;top:${position.y}%"
          aria-label="${category.name}: nicio înregistrare">
          <span class="node-count">0<br />elemente</span>
        </button>
      `);
      continue;
    }

    records.forEach((record, index) => {
      const position = positions[index];
      const daysText = record.daysRemaining === undefined ? "" : formatDays(record.daysRemaining);
      lines.push(connectionMarkup(categoryCenter, { x: position.x * 10, y: position.y * 9 }, "item"));
      nodes.push(`
        <button class="network-node item-node tone-${category.tone}" type="button"
          data-category-id="${category.id}" data-item-index="${record.index}"
          style="left:${position.x}%;top:${position.y}%"
          aria-label="${escapeHTML(record.name)}${daysText ? `, ${daysText}` : ""}">
          <span class="node-title">${escapeHTML(record.name)}</span>
          ${daysText ? `<span class="node-days">${daysText}</span>` : ""}
        </button>
      `);
    });
  }

  networkLinks.innerHTML = lines.join("");
  networkNodes.innerHTML = nodes.join("");
}

function renderHomePage() {
  const allRecords = indexedRecords();
  const upcoming = getUpcomingExpiry(allRecords.expiry);
  const displayedRecords = { ...allRecords, expiry: upcoming };
  const expiryRows = document.querySelector("#expiry-rows");
  renderExpiryRows(expiryRows, upcoming, "expiry-row");
  document.querySelector("#expiry-empty").hidden = upcoming.length > 0;

  for (const categoryId of ["daily", "projects", "home", "family"]) {
    renderCategoryItems(
      document.querySelector(`#${categoryId}-rows`),
      categoryId,
      allRecords[categoryId],
      "category-entry",
      "Nu există înregistrări în această categorie.",
    );
  }

  const today = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", year: "numeric" }).format(new Date());
  document.querySelector("#update-text").textContent = `Max. 5 evenimente în 10 zile · calculat la ${today}`;
  renderNetwork(displayedRecords);
}

function renderExpiryPage() {
  const allRecords = indexedRecords();
  const expiryList = [...allRecords.expiry].sort((a, b) => a.daysRemaining - b.daysRemaining);
  renderExpiryRows(document.querySelector("#all-expiry-rows"), expiryList, "full-expiry-row");
  document.querySelector("#all-expiry-count").textContent = `${expiryList.length} evenimente`;
  renderNetwork(allRecords, ["expiry"]);
}

function renderCategoryPage() {
  const categoryId = new URLSearchParams(window.location.search).get("category");
  const category = categories.find(({ id }) => id === categoryId && id !== "expiry");
  if (!category) {
    document.querySelector("#category-page-error").hidden = false;
    document.querySelector("#category-details").hidden = true;
    document.querySelector("#category-map-panel").hidden = true;
    return;
  }

  const records = indexedRecords()[categoryId];
  const displayName = category.name;
  document.title = `${displayName} — APEX_CP_W Today`;
  document.querySelector("#category-heading").textContent = displayName;
  document.querySelector("#category-count").textContent = `${records.length} ${records.length === 1 ? "element" : "elemente"}`;
  document.querySelector("#category-details").dataset.categorySection = categoryId;
  const recordList = document.querySelector("#category-records");
  recordList.dataset.listCategory = categoryId;
  renderCategoryItems(
    recordList,
    categoryId,
    records,
    "dropdown-record",
    "Nu există înregistrări în această categorie.",
  );
  document.querySelector("#category-home-link").textContent = `HOME - ${displayName}`;
  document.querySelector("#category-map-caption").append(document.createTextNode(` ${displayName} — toate înregistrările`));
  renderNetwork(indexedRecords(), [categoryId], categoryId);
}

networkNodes.addEventListener("click", (event) => {
  const node = event.target.closest(".network-node");
  if (!node) return;

  networkNodes.querySelectorAll(".network-node").forEach((item) => item.classList.toggle("is-selected", item === node));
  const categoryId = node.dataset.categoryId;
  const target = node.dataset.itemIndex === undefined
    ? document.querySelector(`[data-category-section="${categoryId}"]`)
    : document.querySelector(`[data-list-category="${categoryId}"][data-item-index="${node.dataset.itemIndex}"]`);
  const dropdown = target?.closest("details");
  if (dropdown) dropdown.open = true;
  target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

if (pageMode === "expiry") renderExpiryPage();
else if (pageMode === "category") renderCategoryPage();
else renderHomePage();
