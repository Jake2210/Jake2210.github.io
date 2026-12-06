const APP_VERSION = "1.0.0";
const STORAGE_KEY = "fonterra_shift_tracker_v1";
const DB_NAME = "FonterraTrackerFileHandles";
const DB_STORE = "handles";

// Default starting baseline as of Sunday, Dec 6, 2026 (after completing last dayshift of the 4-day block)
const DEFAULT_STATE = {
  schemaVersion: 1,
  totalSeasonTarget: 2325.0,
  baseRemainingHours: 1418.4,
  baseAnnualLeaveHours: 319.0,
  shiftLength: 12.3,
  // Anchor date is the 4th (final) dayshift of a 4-on block.
  // 2026-12-06 is Day 4 of 4-on.
  // Cycle mod 8 from anchor:
  // 0: Day 4 ON (already completed in baseline)
  // 1, 2, 3, 4: 4 Days OFF (Dec 7, 8, 9, 10)
  // 5, 6, 7, 0(next): 4 Days ON (Dec 11, 12, 13, 14)
  anchorDate: "2026-12-06",
  lastAutoProcessedDate: "2026-12-06",
  entries: [
    {
      id: "init-baseline",
      date: "2026-12-06",
      type: "baseline",
      hoursDelta: 0,
      leaveDelta: 0,
      note: "Season baseline set (906.60 hrs completed, 1,418.40 hrs remaining, 319.00 hrs leave)"
    }
  ]
};

let state = loadState();
let hoursChartInstance = null;
let linkedFileHandle = null;

// --- Date Helpers (Local NZ Date Strings YYYY-MM-DD) ---
function toLocalDateStr(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

function addDays(dateStr, days) {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + days);
  return toLocalDateStr(dt);
}

function diffDays(startStr, endStr) {
  const a = parseLocalDate(startStr);
  const b = parseLocalDate(endStr);
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return "--";
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString("en-NZ", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

// Determines if a given YYYY-MM-DD is a rostered work shift based on 4-on / 4-off from anchorDate
// AnchorDate itself is the 4th dayshift of a block (already counted in baseline).
function isRosteredShift(dateStr, anchorDateStr) {
  const delta = diffDays(anchorDateStr, dateStr);
  const mod = ((delta % 8) + 8) % 8;
  // mod 1,2,3,4 = 4 days off; mod 5,6,7,0 = 4 days on
  return mod === 5 || mod === 6 || mod === 7 || mod === 0;
}

// --- Persistence & External File Sync ---
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_STATE), ...parsed };
  } catch (e) {
    console.error("Failed to load state:", e);
    return structuredClone(DEFAULT_STATE);
  }
}

async function saveState(triggerFileWrite = true) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (triggerFileWrite && linkedFileHandle) {
    try {
      const writable = await linkedFileHandle.createWritable();
      await writable.write(JSON.stringify(state, null, 2));
      await writable.close();
    } catch (err) {
      console.warn("Could not auto-write to linked file:", err);
      updateLinkedStatus("Linked file permission paused — tap Export or re-link.");
    }
  }
}

// IndexedDB helper to remember FileSystemFileHandle across reloads/updates
function openHandleDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function storeFileHandle(handle) {
  const db = await openHandleDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).put(handle, "saveFile");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function restoreFileHandle() {
  try {
    const db = await openHandleDB();
    return new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const req = tx.objectStore(DB_STORE).get("saveFile");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

// --- Automatic Dayshift Progression ---
function runAutoShiftCatchup() {
  const todayStr = toLocalDateStr(new Date());
  let cursor = state.lastAutoProcessedDate || state.anchorDate;

  if (diffDays(cursor, todayStr) <= 0) {
    return 0;
  }

  let addedShifts = 0;
  while (diffDays(cursor, todayStr) > 0) {
    cursor = addDays(cursor, 1);
    if (isRosteredShift(cursor, state.anchorDate)) {
      const autoId = `auto-${cursor}`;
      const exists = state.entries.some((e) => e.id === autoId);
      if (!exists) {
        state.entries.push({
          id: autoId,
          date: cursor,
          type: "auto_shift",
          hoursDelta: Number(state.shiftLength),
          leaveDelta: 0,
          note: "Auto-credited rostered dayshift"
        });
        addedShifts++;
      }
    }
  }

  state.lastAutoProcessedDate = todayStr;
  if (addedShifts > 0) {
    saveState(true);
  }
  return addedShifts;
}

// --- Core Balance & Finish Date Calculations ---
function calculateBalances() {
  let totalCreditedDelta = 0;
  let totalLeaveUsed = 0;

  for (const entry of state.entries) {
    totalCreditedDelta += Number(entry.hoursDelta || 0);
    totalLeaveUsed += Number(entry.leaveDelta || 0);
  }

  const remainingHours = Math.max(0, Number((state.baseRemainingHours - totalCreditedDelta).toFixed(2)));
  const remainingLeave = Math.max(0, Number((state.baseAnnualLeaveHours - totalLeaveUsed).toFixed(2)));
  const completedHours = Math.max(0, Number((state.totalSeasonTarget - remainingHours).toFixed(2)));
  const netWorkHours = Math.max(0, Number((remainingHours - remainingLeave).toFixed(2)));

  return {
    totalSeasonTarget: Number(state.totalSeasonTarget),
    completedHours,
    remainingHours,
    remainingLeave,
    netWorkHours,
    shiftLength: Number(state.shiftLength)
  };
}

function projectFinishDate(hoursNeeded, startAfterDateStr) {
  if (hoursNeeded <= 0.001) {
    return {
      dateStr: startAfterDateStr,
      shiftsNeeded: 0,
      exactShifts: 0
    };
  }

  const shiftLen = Number(state.shiftLength);
  const exactShifts = hoursNeeded / shiftLen;
  const wholeShifts = Math.ceil(exactShifts - 1e-6);

  let cursor = startAfterDateStr;
  let shiftsCounted = 0;
  let safetyCounter = 0;

  while (shiftsCounted < wholeShifts && safetyCounter < 2000) {
    cursor = addDays(cursor, 1);
    safetyCounter++;
    if (isRosteredShift(cursor, state.anchorDate)) {
      shiftsCounted++;
    }
  }

  return {
    dateStr: cursor,
    shiftsNeeded: wholeShifts,
    exactShifts
  };
}

// --- UI Rendering ---
function renderAll() {
  const balances = calculateBalances();
  const todayStr = toLocalDateStr(new Date());
  const projectionStart = diffDays(state.anchorDate, todayStr) > 0 ? todayStr : state.anchorDate;

  // Projections
  const finishWithLeave = projectFinishDate(balances.netWorkHours, projectionStart);
  const finishNoLeave = projectFinishDate(balances.remainingHours, projectionStart);

  // Hero dates
  document.getElementById("finishWithLeaveDate").textContent = formatDisplayDate(finishWithLeave.dateStr);
  document.getElementById("finishWithLeaveDetail").textContent =
    `${finishWithLeave.exactShifts.toFixed(1)} shifts (${balances.netWorkHours.toFixed(1)} work hrs + ${balances.remainingLeave.toFixed(1)}h leave)`;

  document.getElementById("finishNoLeaveDate").textContent = formatDisplayDate(finishNoLeave.dateStr);
  document.getElementById("finishNoLeaveDetail").textContent =
    `${finishNoLeave.exactShifts.toFixed(1)} shifts (${balances.remainingHours.toFixed(1)} work hrs)`;

  // Roster status badge
  const onShiftToday = isRosteredShift(todayStr, state.anchorDate);
  const badgeEl = document.getElementById("rosterStatusBadge");
  if (todayStr === state.anchorDate) {
    badgeEl.textContent = "Today: Day 4 of 4-On (4 Days Off Next)";
  } else if (onShiftToday) {
    badgeEl.textContent = "Today: Rostered Dayshift (12.3h)";
  } else {
    badgeEl.textContent = "Today: Rostered Day Off";
  }

  // Stats grid
  const pctCompleted = Math.min(100, (balances.completedHours / balances.totalSeasonTarget) * 100);
  const pctLeave = Math.min(100 - pctCompleted, (balances.remainingLeave / balances.totalSeasonTarget) * 100);

  document.getElementById("statCompleted").textContent = balances.completedHours.toLocaleString("en-NZ", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  document.getElementById("statCompletedPct").textContent = `${pctCompleted.toFixed(1)}% of ${balances.totalSeasonTarget}`;

  document.getElementById("statRemaining").textContent = balances.remainingHours.toLocaleString("en-NZ", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  document.getElementById("statRemainingShifts").textContent = `${(balances.remainingHours / balances.shiftLength).toFixed(1)} shifts`;

  document.getElementById("statLeave").textContent = balances.remainingLeave.toLocaleString("en-NZ", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  document.getElementById("statLeaveShifts").textContent = `${(balances.remainingLeave / balances.shiftLength).toFixed(1)} shifts`;

  document.getElementById("statNetWork").textContent = balances.netWorkHours.toLocaleString("en-NZ", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  document.getElementById("statNetShifts").textContent = `${(balances.netWorkHours / balances.shiftLength).toFixed(1)} shifts`;

  // Progress bar
  document.getElementById("barCompleted").style.width = `${pctCompleted.toFixed(2)}%`;
  document.getElementById("barLeave").style.width = `${pctLeave.toFixed(2)}%`;

  // Chart
  renderChart(balances);

  // Upcoming 8-day cycle
  renderUpcomingCycle(todayStr);

  // History list
  renderHistory();

  // Populate settings inputs
  document.getElementById("setRemainingHours").value = balances.remainingHours.toFixed(2);
  document.getElementById("setAnnualLeave").value = balances.remainingLeave.toFixed(2);
  document.getElementById("setTotalTarget").value = balances.totalSeasonTarget;
  document.getElementById("setShiftLength").value = balances.shiftLength;
  document.getElementById("setAnchorDate").value = state.anchorDate;
}

function renderChart(balances) {
  const ctx = document.getElementById("hoursChart").getContext("2d");
  const dataValues = [
    balances.completedHours,
    balances.remainingLeave,
    balances.netWorkHours
  ];

  if (hoursChartInstance) {
    hoursChartInstance.data.datasets[0].data = dataValues;
    hoursChartInstance.update();
    return;
  }

  hoursChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Completed Hours", "Annual Leave Cover", "Net Shifts Remaining"],
      datasets: [
        {
          data: dataValues,
          backgroundColor: ["#10b981", "#f59e0b", "#334155"],
          borderColor: "#111827",
          borderWidth: 3,
          hoverOffset: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "66%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#cbd5e1",
            boxWidth: 12,
            padding: 14,
            font: { size: 12 }
          }
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              const val = Number(context.raw || 0);
              const shifts = (val / state.shiftLength).toFixed(1);
              return ` ${context.label}: ${val.toFixed(1)} hrs (${shifts} shifts)`;
            }
          }
        }
      }
    }
  });
}

function renderUpcomingCycle(todayStr) {
  const container = document.getElementById("upcomingCycleList");
  container.innerHTML = "";
  for (let i = 1; i <= 8; i++) {
    const dStr = addDays(todayStr, i);
    const isWork = isRosteredShift(dStr, state.anchorDate);
    const row = document.createElement("div");
    row.className = "cycle-item";
    row.innerHTML = `
      <span>${formatDisplayDate(dStr)}</span>
      <span class="cycle-tag ${isWork ? "tag-work" : "tag-off"}">
        ${isWork ? `DAYSHIFT (+${state.shiftLength}h)` : "DAY OFF"}
      </span>
    `;
    container.appendChild(row);
  }
}

function renderHistory() {
  const list = document.getElementById("historyList");
  const sorted = [...state.entries].sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById("historyCountBadge").textContent = `${sorted.length} entries`;
  list.innerHTML = "";

  for (const item of sorted) {
    const div = document.createElement("div");
    div.className = "history-item";

    const hrsSign = item.hoursDelta > 0 ? `+${item.hoursDelta.toFixed(2)}h` : `${item.hoursDelta.toFixed(2)}h`;
    const hrsClass = item.hoursDelta >= 0 ? "text-emerald" : "text-amber";
    const leaveText = item.leaveDelta ? ` | Leave: ${item.leaveDelta > 0 ? "-" : "+"}${Math.abs(item.leaveDelta).toFixed(2)}h` : "";

    div.innerHTML = `
      <div class="history-top">
        <div>
          <div class="history-title">${escapeHtml(item.note || item.type)}</div>
          <div class="history-meta">${formatDisplayDate(item.date)} &bull; ${formatTypeLabel(item.type)}${leaveText}</div>
        </div>
        <div class="history-hours ${hrsClass}">${item.type === "baseline" ? "BASE" : hrsSign}</div>
      </div>
      <div class="history-actions">
        <button type="button" class="btn-xs" data-edit-id="${item.id}">Edit</button>
        ${item.type !== "baseline" ? `<button type="button" class="btn-xs danger" data-delete-id="${item.id}">Delete</button>` : ""}
      </div>
    `;
    list.appendChild(div);
  }
}

function formatTypeLabel(type) {
  const map = {
    baseline: "Baseline",
    auto_shift: "Auto Roster Shift",
    extra_hours: "Extra / Overtime",
    extra_shift: "Extra Full Shift",
    leave_used: "Annual Leave Used",
    missed_shift: "Missed Shift",
    balance_edit: "Manual Balance Edit"
  };
  return map[type] || type;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add("hidden"), 3000);
}

function updateLinkedStatus(text) {
  document.getElementById("linkedFileStatus").textContent = text;
}

// --- Event Handlers ---
function setupEventListeners() {
  // Bottom Nav Tabs
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });

  // Entry type preset helper
  const logTypeEl = document.getElementById("logType");
  const logHoursEl = document.getElementById("logHours");
  logTypeEl.addEventListener("change", () => {
    if (logTypeEl.value === "extra_shift" || logTypeEl.value === "missed_shift" || logTypeEl.value === "leave_used") {
      logHoursEl.value = state.shiftLength;
    } else {
      logHoursEl.value = "";
    }
  });

  // Quick Log Form
  document.getElementById("quickLogForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const date = document.getElementById("logDate").value;
    const type = logTypeEl.value;
    const rawHours = parseFloat(logHoursEl.value);
    const customNote = document.getElementById("logNote").value.trim();

    if (!date || isNaN(rawHours) || rawHours <= 0) return;

    let hoursDelta = 0;
    let leaveDelta = 0;
    let defaultNote = "";

    if (type === "extra_hours") {
      hoursDelta = rawHours;
      defaultNote = `Extra hours worked (+${rawHours}h)`;
    } else if (type === "extra_shift") {
      hoursDelta = rawHours;
      defaultNote = `Extra full shift (+${rawHours}h)`;
    } else if (type === "leave_used") {
      // Using annual leave credits toward season hours AND deducts from leave balance
      hoursDelta = rawHours;
      leaveDelta = rawHours;
      defaultNote = `Annual leave taken (${rawHours}h)`;
    } else if (type === "missed_shift") {
      hoursDelta = -Math.abs(rawHours);
      defaultNote = `Missed/unpaid shift (-${rawHours}h)`;
    }

    state.entries.push({
      id: `entry-${Date.now()}`,
      date,
      type,
      hoursDelta,
      leaveDelta,
      note: customNote || defaultNote
    });

    await saveState(true);
    renderAll();
    document.getElementById("logNote").value = "";
    if (type === "extra_hours") logHoursEl.value = "";
    showToast("Entry added & finish dates updated!");
  });

  // Settings / Direct Balance Edit Form
  document.getElementById("settingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const current = calculateBalances();
    const targetRemaining = parseFloat(document.getElementById("setRemainingHours").value);
    const targetLeave = parseFloat(document.getElementById("setAnnualLeave").value);
    const newTotalTarget = parseFloat(document.getElementById("setTotalTarget").value);
    const newShiftLen = parseFloat(document.getElementById("setShiftLength").value);
    const newAnchor = document.getElementById("setAnchorDate").value;
    const reason = document.getElementById("setEditReason").value.trim();

    if (isNaN(targetRemaining) || isNaN(targetLeave)) return;

    const remDiff = Number((current.remainingHours - targetRemaining).toFixed(2));
    const leaveDiff = Number((current.remainingLeave - targetLeave).toFixed(2));

    state.totalSeasonTarget = newTotalTarget;
    state.shiftLength = newShiftLen;
    state.anchorDate = newAnchor;

    if (Math.abs(remDiff) > 0.001 || Math.abs(leaveDiff) > 0.001) {
      state.entries.push({
        id: `edit-${Date.now()}`,
        date: toLocalDateStr(new Date()),
        type: "balance_edit",
        hoursDelta: remDiff,
        leaveDelta: leaveDiff,
        note: reason || `Balance adjusted (Rem: ${targetRemaining.toFixed(1)}h, Leave: ${targetLeave.toFixed(1)}h)`
      });
    }

    await saveState(true);
    renderAll();
    document.getElementById("setEditReason").value = "";
    showToast("Balances & settings saved!");
  });

  // History Edit & Delete Delegation
  document.getElementById("historyList").addEventListener("click", async (e) => {
    const editId = e.target.dataset.editId;
    const deleteId = e.target.dataset.deleteId;

    if (editId) {
      const entry = state.entries.find((item) => item.id === editId);
      if (!entry) return;
      document.getElementById("editEntryId").value = entry.id;
      document.getElementById("editEntryDate").value = entry.date;
      document.getElementById("editEntryType").value = entry.type === "baseline" ? "extra_hours" : entry.type;
      document.getElementById("editEntryHours").value = entry.hoursDelta;
      document.getElementById("editEntryLeaveDelta").value = entry.leaveDelta || 0;
      document.getElementById("editEntryNote").value = entry.note;
      document.getElementById("editModal").classList.remove("hidden");
    }

    if (deleteId) {
      if (!confirm("Delete this entry and recalculate your balances?")) return;
      state.entries = state.entries.filter((item) => item.id !== deleteId);
      await saveState(true);
      renderAll();
      showToast("Entry deleted");
    }
  });

  // Save Edit Modal
  document.getElementById("editEntryForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editEntryId").value;
    const entry = state.entries.find((item) => item.id === id);
    if (!entry) return;

    entry.date = document.getElementById("editEntryDate").value;
    if (entry.type !== "baseline") {
      entry.type = document.getElementById("editEntryType").value;
    }
    entry.hoursDelta = parseFloat(document.getElementById("editEntryHours").value) || 0;
    entry.leaveDelta = parseFloat(document.getElementById("editEntryLeaveDelta").value) || 0;
    entry.note = document.getElementById("editEntryNote").value.trim();

    await saveState(true);
    renderAll();
    document.getElementById("editModal").classList.add("hidden");
    showToast("History entry updated!");
  });

  // Close Modal
  ["btnCloseModal", "btnCancelEdit", "closeModalBackdrop"].forEach((id) => {
    document.getElementById(id).addEventListener("click", () => {
      document.getElementById("editModal").classList.add("hidden");
    });
  });

  // File System Access API (Link persistent JSON file on Android/Chrome)
  document.getElementById("btnLinkSaveFile").addEventListener("click", async () => {
    if (!("showSaveFilePicker" in window)) {
      showToast("Use Export Save File (.json) below on this browser");
      return;
    }
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: "fonterra-shift-data.json",
        types: [
          {
            description: "JSON Save File",
            accept: { "application/json": [".json"] }
          }
        ]
      });
      linkedFileHandle = handle;
      await storeFileHandle(handle);
      await saveState(true);
      updateLinkedStatus(`Linked & auto-saving to: ${handle.name}`);
      showToast("External save file linked!");
    } catch (err) {
      if (err.name !== "AbortError") {
        showToast("Could not link file");
      }
    }
  });

  // Export JSON Backup
  document.getElementById("btnExportJson").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fonterra-shift-backup-${toLocalDateStr(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup file downloaded!");
  });

  // Import JSON Backup
  document.getElementById("inputImportJson").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = JSON.parse(text);
      if (typeof imported.baseRemainingHours !== "number" || !Array.isArray(imported.entries)) {
        throw new Error("Invalid save file structure");
      }
      state = { ...structuredClone(DEFAULT_STATE), ...imported };
      await saveState(true);
      renderAll();
      showToast("Save file restored successfully!");
    } catch (err) {
      alert("Invalid JSON backup file.");
    }
    e.target.value = "";
  });
}

// --- Boot Sequence ---
(async function init() {
  document.getElementById("appVersionBadge").textContent = `v${APP_VERSION}`;
  document.getElementById("logDate").value = toLocalDateStr(new Date());

  // Restore linked file handle if previously set
  const savedHandle = await restoreFileHandle();
  if (savedHandle) {
    linkedFileHandle = savedHandle;
    updateLinkedStatus(`Linked file: ${savedHandle.name} (Auto-sync active)`);
  }

  // Run automatic dayshift catchup
  const autoCredited = runAutoShiftCatchup();
  const banner = document.getElementById("autoSyncBanner");
  if (autoCredited > 0) {
    banner.textContent = `Auto-credited ${autoCredited} completed dayshift(s) (+${(autoCredited * state.shiftLength).toFixed(1)} hrs) since your last visit.`;
  } else {
    banner.textContent = `Auto-roster active: Next dayshifts automatically deduct ${state.shiftLength}h as each shift completes.`;
  }

  setupEventListeners();
  renderAll();

  // Register Service Worker for PWA offline install on S26 Ultra
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("SW registration skipped:", err);
    });
  }
})();