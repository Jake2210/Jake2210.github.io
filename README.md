```html
<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Fonterra Season Finish & Shift Roster Calculator</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          },
          colors: {
            slate: {
              850: '#151e2e',
              925: '#0c121e',
              950: '#080c14',
            },
            fonterra: {
              teal: '#00a896',
              blue: '#028090',
              emerald: '#10b981',
              amber: '#f59e0b',
            }
          }
        }
      }
    };
  </script>
  <style>
    /* Custom scrollbar for logs and calendar on compact viewports */
    ::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    ::-webkit-scrollbar-track {
      background: #0c121e;
    }
    ::-webkit-scrollbar-thumb {
      background: #1e293b;
      border-radius: 9999px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #334155;
    }
    .glass-card {
      background: linear-gradient(145deg, rgba(21, 30, 46, 0.92), rgba(12, 18, 30, 0.96));
      border: 1px solid rgba(51, 65, 85, 0.55);
      box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.6);
    }
    .pulse-ring {
      box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6);
      animation: pulse-green 2.2s infinite;
    }
    @keyframes pulse-green {
      0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55); }
      70% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
      100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
    }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans antialiased min-h-screen selection:bg-emerald-500/30 selection:text-emerald-200">

  <!-- Toast Notification Container (Replaces alert/confirm) -->
  <div id="toast-container" class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none"></div>

  <!-- Confirmation Modal (Replaces confirm) -->
  <div id="confirm-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
    <div class="glass-card rounded-2xl max-w-md w-full p-6 border border-slate-700">
      <h3 class="text-lg font-bold text-white mb-2" id="confirm-title">Reset Season Data?</h3>
      <p class="text-sm text-slate-300 mb-6" id="confirm-message">
        This will restore your starting hours (1,418.40 hrs), annual leave (319.00 hrs), shift length (12.3 hrs), and clear all logged overtime entries.
      </p>
      <div class="flex justify-end gap-3">
        <button id="confirm-cancel-btn" class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition">
          Cancel
        </button>
        <button id="confirm-ok-btn" class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition">
          Yes, Reset Defaults
        </button>
      </div>
    </div>
  </div>

  <!-- Top Navigation / Header -->
  <header class="border-b border-slate-800/80 bg-slate-925/90 backdrop-blur-md sticky top-0 z-30">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div class="flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-950/50 shrink-0">
          <!-- Dairy / Shift Clock SVG Icon -->
          <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
          </svg>
        </div>
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <h1 class="text-lg sm:text-xl font-extrabold tracking-tight text-white">Fonterra Season Finish Tracker</h1>
            <span class="px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30">
              4-On / 4-Off Roster
            </span>
          </div>
          <p class="text-xs sm:text-sm text-slate-400">
            NZ Dairy Shift Countdown &bull; Anchor: <span class="text-slate-200 font-medium">Sun, 6 Dec 2026</span> (Last Dayshift of Block)
          </p>
        </div>
      </div>

      <!-- As-Of Date Simulator & Controls -->
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="flex items-center gap-2 bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-1.5">
          <label for="as-of-date" class="text-xs font-medium text-slate-400 whitespace-nowrap">Tracking Date:</label>
          <input
            type="date"
            id="as-of-date"
            class="bg-transparent text-xs sm:text-sm font-mono font-semibold text-emerald-400 focus:outline-none cursor-pointer"
          />
          <button
            id="today-btn"
            title="Snap to current real-world date"
            class="text-[11px] px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
          >
            Today
          </button>
        </div>
        <button
          id="reset-btn"
          class="px-3 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/50 border border-slate-700/80 hover:border-rose-700/60 text-xs font-medium text-slate-300 hover:text-rose-300 transition flex items-center gap-1.5"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Reset
        </button>
      </div>
    </div>
  </header>

  <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

    <!-- Hero Finish Date Banner & Primary KPIs -->
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Primary Target Finish Card (With Annual Leave) -->
      <div class="lg:col-span-7 glass-card rounded-2xl p-6 relative overflow-hidden border-emerald-500/30">
        <div class="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none"></div>
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold mb-3">
              <span class="w-2 h-2 rounded-full bg-emerald-400 pulse-ring"></span>
              Target Finish Date (Includes Annual Leave)
            </div>
            <h2 id="target-finish-date" class="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
              Saturday, 5 June 2027
            </h2>
            <p id="target-finish-subtext" class="text-sm text-slate-300 mt-2">
              Final working shift before your <span class="text-emerald-400 font-semibold" id="leave-shifts-badge">25.9 shifts</span> of annual leave kick in.
            </p>
          </div>
          <div class="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 text-left sm:text-right shrink-0">
            <div class="text-xs uppercase tracking-wider text-slate-400 font-semibold">Shifts Left to Work</div>
            <div class="text-3xl font-mono font-extrabold text-emerald-400 mt-0.5" id="net-shifts-remaining">89.38</div>
            <div class="text-xs text-slate-400 mt-1" id="partial-shift-note">89 full shifts + 4.7 hrs</div>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="mt-6 pt-5 border-t border-slate-800/80">
          <div class="flex items-center justify-between text-xs font-medium mb-2">
            <span class="text-slate-300">Season Completion (Including Annual Leave Credit)</span>
            <span class="font-mono font-bold text-emerald-400" id="progress-percent">22.5%</span>
          </div>
          <div class="w-full h-3.5 bg-slate-900 rounded-full overflow-hidden p-0.5 border border-slate-800">
            <div
              id="progress-bar-fill"
              class="h-full rounded-full bg-gradient-to-r from-teal-500 via-emerald-500 to-emerald-400 transition-all duration-500"
              style="width: 22.5%"
            ></div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 mt-2.5">
            <span>Auto-deducted shifts since 6 Dec: <strong class="text-slate-200 font-mono" id="auto-completed-shifts">0</strong> (<span id="auto-deducted-hours" class="font-mono">0.0</span> hrs)</span>
            <span>Extra hours logged: <strong class="text-amber-400 font-mono" id="extra-hours-total">+0.0 hrs</strong></span>
          </div>
        </div>
      </div>

      <!-- Secondary KPIs Stack -->
      <div class="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
        <!-- Unadjusted Finish Date Card -->
        <div class="glass-card rounded-2xl p-5 flex items-center justify-between gap-4">
          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Finish Without Annual Leave</div>
            <div id="unadjusted-finish-date" class="text-xl sm:text-2xl font-bold text-slate-100 mt-1">
              Monday, 26 July 2027
            </div>
            <p class="text-xs text-slate-400 mt-1">
              Total contract hours left: <span id="gross-hours-remaining" class="font-mono font-semibold text-slate-200">1,418.40</span> hrs (<span id="gross-shifts-remaining" class="font-mono">115.3</span> shifts)
            </p>
          </div>
          <div class="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        </div>

        <!-- Net Hours & Time Saved Card -->
        <div class="glass-card rounded-2xl p-5 grid grid-cols-2 gap-4">
          <div class="border-r border-slate-800 pr-3">
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Net Hours to Work</div>
            <div id="net-hours-remaining" class="text-2xl font-mono font-extrabold text-teal-400 mt-1">1,099.40</div>
            <div class="text-[11px] text-slate-400 mt-1">After <span id="display-leave-hours" class="text-slate-300 font-mono">319.0</span> hrs leave</div>
          </div>
          <div class="pl-1">
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Time Saved (OT)</div>
            <div id="days-saved-display" class="text-2xl font-mono font-extrabold text-amber-400 mt-1">0 days</div>
            <div class="text-[11px] text-slate-400 mt-1" id="shifts-saved-sub">0.00 shifts shaved off</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Extra Hours Logger & Roster Parameters -->
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">

      <!-- Left Column: Log Extra Hours + History -->
      <div class="lg:col-span-7 glass-card rounded-2xl p-6 space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 class="text-lg font-bold text-white flex items-center gap-2">
              <svg class="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Log Extra Hours / Overtime
            </h3>
            <p class="text-xs text-slate-400 mt-0.5">
              Regular rostered dayshifts (12.3 hrs) deduct automatically. Add overtime, call-ins, or extra shift hours here.
            </p>
          </div>
          <!-- Quick Add Buttons -->
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-quick-hours="12.3" data-quick-note="Full Overtime Shift (12.3h)" class="quick-add-btn px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-mono font-semibold transition">
              +1 Shift (12.3h)
            </button>
            <button type="button" data-quick-hours="6.15" data-quick-note="Half Shift Cover (6.15h)" class="quick-add-btn px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-mono font-medium transition">
              +6.15h
            </button>
            <button type="button" data-quick-hours="2.0" data-quick-note="Shift Extension (+2h)" class="quick-add-btn px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-mono font-medium transition">
              +2h
            </button>
          </div>
        </div>

        <!-- Add Extra Hours Form -->
        <form id="extra-hours-form" class="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-slate-900/75 p-4 rounded-xl border border-slate-800">
          <div class="sm:col-span-3">
            <label for="extra-hours-input" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Hours Worked</label>
            <input
              type="number"
              id="extra-hours-input"
              step="0.05"
              min="-500"
              max="1500"
              placeholder="e.g. 12.3"
              required
              class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none font-mono text-sm text-white"
            />
          </div>
          <div class="sm:col-span-3">
            <label for="extra-date-input" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Date</label>
            <input
              type="date"
              id="extra-date-input"
              class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none font-mono text-sm text-slate-200"
            />
          </div>
          <div class="sm:col-span-4">
            <label for="extra-note-input" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Note (Optional)</label>
            <input
              type="text"
              id="extra-note-input"
              placeholder="e.g. Day off cover"
              class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none text-sm text-slate-200"
            />
          </div>
          <div class="sm:col-span-2 flex items-end">
            <button
              type="submit"
              class="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-semibold text-sm shadow-lg shadow-emerald-950/50 transition"
            >
              Add
            </button>
          </div>
        </form>

        <!-- Logged Extra Hours List -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Logged Extra Hours History</span>
            <span id="log-count-badge" class="text-xs text-slate-400 font-mono">0 entries</span>
          </div>
          <div id="extra-hours-list" class="space-y-2 max-h-52 overflow-y-auto pr-1">
            <!-- Populated dynamically via JS -->
          </div>
        </div>
      </div>

      <!-- Right Column: Roster Settings & Math Breakdown -->
      <div class="lg:col-span-5 glass-card rounded-2xl p-6 flex flex-col justify-between space-y-5">
        <div>
          <h3 class="text-lg font-bold text-white flex items-center gap-2">
            <svg class="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Season Baseline Parameters
          </h3>
          <p class="text-xs text-slate-400 mt-0.5 mb-4">
            Anchored at end of shift <strong class="text-slate-200">Sun, 6 Dec 2026</strong>. Next 4-day block starts <strong class="text-slate-200">Fri, 11 Dec 2026</strong>.
          </p>

          <div class="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-3">
            <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              <label for="param-start-hours" class="block text-[11px] font-semibold text-slate-400 mb-1">6 Dec Remaining Hrs</label>
              <input
                type="number"
                id="param-start-hours"
                step="0.05"
                class="w-full bg-slate-950 border border-slate-700 focus:border-teal-500 rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold text-white focus:outline-none"
              />
            </div>
            <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              <label for="param-leave-hours" class="block text-[11px] font-semibold text-slate-400 mb-1">Annual Leave (Hrs)</label>
              <input
                type="number"
                id="param-leave-hours"
                step="0.1"
                class="w-full bg-slate-950 border border-slate-700 focus:border-teal-500 rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold text-emerald-400 focus:outline-none"
              />
            </div>
            <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
              <label for="param-shift-length" class="block text-[11px] font-semibold text-slate-400 mb-1">Shift Length (Hrs)</label>
              <input
                type="number"
                id="param-shift-length"
                step="0.1"
                min="1"
                max="24"
                class="w-full bg-slate-950 border border-slate-700 focus:border-teal-500 rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold text-sky-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <!-- Live Calculation Breakdown Box -->
        <div class="bg-slate-900/90 rounded-xl p-4 border border-slate-800 space-y-2 text-xs">
          <div class="font-semibold text-slate-300 uppercase tracking-wider text-[11px] mb-1">Live Roster Math</div>
          <div class="flex justify-between text-slate-400">
            <span>Starting Balance (6 Dec 2026):</span>
            <span class="font-mono text-slate-200" id="math-start">1,418.40 hrs</span>
          </div>
          <div class="flex justify-between text-slate-400">
            <span>Auto-Completed Roster Shifts (<span id="math-auto-count">0</span> &times; <span id="math-shift-len">12.3</span>h):</span>
            <span class="font-mono text-sky-400" id="math-auto-deduct">-0.00 hrs</span>
          </div>
          <div class="flex justify-between text-slate-400">
            <span>Logged Extra / Overtime Hours:</span>
            <span class="font-mono text-amber-400" id="math-extra-deduct">-0.00 hrs</span>
          </div>
          <div class="flex justify-between text-slate-400">
            <span>Annual Leave Applied (<span id="math-leave-shifts">25.9</span> shifts):</span>
            <span class="font-mono text-emerald-400" id="math-leave-deduct">-319.00 hrs</span>
          </div>
          <div class="border-t border-slate-800 pt-2 flex justify-between font-bold text-slate-100 text-sm">
            <span>Remaining Net Hours to Work:</span>
            <span class="font-mono text-emerald-400" id="math-net-final">1,099.40 hrs</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Visual Season Shift Roster Calendar (Dec 2026 - Jul 2027) -->
    <section class="glass-card rounded-2xl p-6 space-y-5">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h3 class="text-lg font-bold text-white">Season 4-On / 4-Off Visual Roster Calendar</h3>
          <p class="text-xs text-slate-400 mt-0.5">
            Automatically maps every working shift, 4-day off block, your final shift before leave, and your annual leave shifts.
          </p>
        </div>

        <!-- Calendar Legend -->
        <div class="flex flex-wrap items-center gap-3 text-xs">
          <div class="flex items-center gap-1.5">
            <span class="w-3 h-3 rounded bg-slate-700 border border-slate-500"></span>
            <span class="text-slate-300">Completed Shift</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-3 h-3 rounded bg-sky-500/25 border border-sky-500/60"></span>
            <span class="text-slate-300">Upcoming Dayshift</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-3 h-3 rounded bg-emerald-500 border border-emerald-300 shadow-sm shadow-emerald-500/50"></span>
            <span class="text-emerald-300 font-semibold">Final Working Shift</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-3 h-3 rounded bg-amber-500/25 border border-amber-500/60"></span>
            <span class="text-amber-300">Annual Leave Shift</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-3 h-3 rounded bg-slate-900 border border-slate-800"></span>
            <span class="text-slate-500">4-Off</span>
          </div>
        </div>
      </div>

      <!-- Months Grid -->
      <div id="calendar-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <!-- Rendered dynamically by JS -->
      </div>
    </section>

  </main>

  <footer class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-xs text-slate-500">
    Fonterra NZ Shift Roster Calculator &bull; Saves automatically in your browser &bull; Anchor Date: Sunday, 6 Dec 2026
  </footer>

  <script>
    /**
     * Fonterra Season Finish & Shift Roster Calculator
     *
     * Roster Cycle Mathematics:
     * - Anchor Date: Sunday, December 6, 2026 (Local NZ date: 2026-12-06).
     * - Today (Dec 6, 2026) is Day 4 of a 4-days-on shift block.
     * - Therefore, using 0-based days elapsed since Dec 6, 2026 (deltaDays = date - 2026-12-06):
     *   - deltaDays = 0 (Sun Dec 6): Last dayshift of prior block (already accounted for in 1,418.40 hrs).
     *   - deltaDays = 1..4 (Mon Dec 7 - Thu Dec 10): 4 Days Off.
     *   - deltaDays = 5..8 (Fri Dec 11 - Mon Dec 14): 4 Days On (Shifts #1, #2, #3, #4).
     *   - In general, for deltaDays >= 1:
     *     Let cyclePos = (deltaDays - 1) % 8.
     *     If cyclePos is 0, 1, 2, or 3 -> Day Off (4-off).
     *     If cyclePos is 4, 5, 6, or 7 -> Rostered Dayshift (4-on).
     * - Verification with User's Baseline:
     *   - Remaining hours as of Dec 6, 2026 = 1,418.40 hrs.
     *   - Annual leave = 319.00 hrs.
     *   - Net hours to work = 1,418.40 - 319.00 = 1,099.40 hrs.
     *   - At 12.3 hrs/shift -> 1,099.40 / 12.3 = 89.382 shifts -> requires working into the 90th rostered dayshift.
     *   - 90th rostered dayshift after Dec 6, 2026:
     *     22 full 8-day cycles = 88 shifts (22 * 8 = 176 days -> May 31, 2027).
     *     Plus 4 days off (Jun 1 - Jun 4), Shift #89 is Fri Jun 4, 2027, and Shift #90 is Saturday, June 5, 2027!
     *   - Without annual leave: 1,418.40 / 12.3 = 115.317 shifts -> 116th rostered dayshift = Monday, July 26, 2027!
     */

    (function () {
      const STORAGE_KEY = 'fonterra_season_tracker_v1';
      const ANCHOR_DATE_STR = '2026-12-06'; // Sunday, Dec 6, 2026 (Day 4 of block)

      const DEFAULT_STATE = {
        startHours: 1418.40,
        leaveHours: 319.00,
        shiftLength: 12.3,
        extraLogs: [] // { id, date, hours, note }
      };

      let state = loadState();
      let selectedAsOfDateStr = getTodayLocalISO();

      // DOM References
      const els = {
        asOfDate: document.getElementById('as-of-date'),
        todayBtn: document.getElementById('today-btn'),
        resetBtn: document.getElementById('reset-btn'),
        targetFinishDate: document.getElementById('target-finish-date'),
        targetFinishSubtext: document.getElementById('target-finish-subtext'),
        leaveShiftsBadge: document.getElementById('leave-shifts-badge'),
        netShiftsRemaining: document.getElementById('net-shifts-remaining'),
        partialShiftNote: document.getElementById('partial-shift-note'),
        progressPercent: document.getElementById('progress-percent'),
        progressBarFill: document.getElementById('progress-bar-fill'),
        autoCompletedShifts: document.getElementById('auto-completed-shifts'),
        autoDeductedHours: document.getElementById('auto-deducted-hours'),
        extraHoursTotal: document.getElementById('extra-hours-total'),
        unadjustedFinishDate: document.getElementById('unadjusted-finish-date'),
        grossHoursRemaining: document.getElementById('gross-hours-remaining'),
        grossShiftsRemaining: document.getElementById('gross-shifts-remaining'),
        netHoursRemaining: document.getElementById('net-hours-remaining'),
        displayLeaveHours: document.getElementById('display-leave-hours'),
        daysSavedDisplay: document.getElementById('days-saved-display'),
        shiftsSavedSub: document.getElementById('shifts-saved-sub'),
        extraHoursForm: document.getElementById('extra-hours-form'),
        extraHoursInput: document.getElementById('extra-hours-input'),
        extraDateInput: document.getElementById('extra-date-input'),
        extraNoteInput: document.getElementById('extra-note-input'),
        extraHoursList: document.getElementById('extra-hours-list'),
        logCountBadge: document.getElementById('log-count-badge'),
        paramStartHours: document.getElementById('param-start-hours'),
        paramLeaveHours: document.getElementById('param-leave-hours'),
        paramShiftLength: document.getElementById('param-shift-length'),
        mathStart: document.getElementById('math-start'),
        mathAutoCount: document.getElementById('math-auto-count'),
        mathShiftLen: document.getElementById('math-shift-len'),
        mathAutoDeduct: document.getElementById('math-auto-deduct'),
        mathExtraDeduct: document.getElementById('math-extra-deduct'),
        mathLeaveShifts: document.getElementById('math-leave-shifts'),
        mathLeaveDeduct: document.getElementById('math-leave-deduct'),
        mathNetFinal: document.getElementById('math-net-final'),
        calendarGrid: document.getElementById('calendar-grid'),
        confirmModal: document.getElementById('confirm-modal'),
        confirmCancelBtn: document.getElementById('confirm-cancel-btn'),
        confirmOkBtn: document.getElementById('confirm-ok-btn'),
      };

      // Date Utility Functions (Timezone-safe pure calendar math)
      function parseISODate(isoStr) {
        const [y, m, d] = isoStr.split('-').map(Number);
        return new Date(Date.UTC(y, m - 1, d));
      }

      function formatISODate(utcDate) {
        const y = utcDate.getUTCFullYear();
        const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
        const d = String(utcDate.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }

      function addDaysUTC(utcDate, days) {
        const copy = new Date(utcDate.getTime());
        copy.setUTCDate(copy.getUTCDate() + days);
        return copy;
      }

      function diffDaysUTC(dateA, dateB) {
        const msPerDay = 86400000;
        return Math.round((dateA.getTime() - dateB.getTime()) / msPerDay);
      }

      function getTodayLocalISO() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const todayStr = `${y}-${m}-${d}`;
        // If user opens before Dec 6, 2026, default to anchor date
        return todayStr < ANCHOR_DATE_STR ? ANCHOR_DATE_STR : todayStr;
      }

      function formatPrettyDate(utcDate) {
        const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const months = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];
        const w = weekdays[utcDate.getUTCDay()];
        const d = utcDate.getUTCDate();
        const m = months[utcDate.getUTCMonth()];
        const y = utcDate.getUTCFullYear();
        return `${w}, ${d} ${m} ${y}`;
      }

      /**
       * Determines if a given UTC date is a rostered dayshift.
       * Anchor: 2026-12-06 is Day 4 of a 4-on block.
       */
      function isRosteredWorkDay(utcDate) {
        const anchor = parseISODate(ANCHOR_DATE_STR);
        const delta = diffDaysUTC(utcDate, anchor);
        if (delta === 0) return true; // Anchor day itself was a dayshift
        if (delta > 0) {
          const cyclePos = (delta - 1) % 8;
          return cyclePos >= 4; // 0..3 = 4-off, 4..7 = 4-on
        } else {
          // For dates prior to Dec 6, 2026
          const mod = ((delta % 8) + 8) % 8;
          return mod === 0 || mod >= 5;
        }
      }

      /**
       * Counts how many rostered dayshifts have occurred strictly AFTER 2026-12-06
       * up to and including `asOfDateUTC`.
       */
      function countCompletedShiftsAfterAnchor(asOfDateUTC) {
        const anchor = parseISODate(ANCHOR_DATE_STR);
        const delta = diffDaysUTC(asOfDateUTC, anchor);
        if (delta <= 0) return 0;

        const fullCycles = Math.floor(delta / 8);
        const rem = delta % 8;
        // Within each 8-day block starting Dec 7: days 1..4 are off, days 5..8 are on
        const extraWorkDays = Math.max(0, rem - 4);
        return fullCycles * 4 + extraWorkDays;
      }

      /**
       * Given a number of rostered shifts needed starting after `fromDateUTC`,
       * returns the exact UTC date of the N-th rostered dayshift.
       */
      function getNthFutureWorkDate(fromDateUTC, shiftCountNeeded) {
        if (shiftCountNeeded <= 0) return fromDateUTC;
        let cursor = new Date(fromDateUTC.getTime());
        let found = 0;
        // Safety cap of 2000 days (~5.5 years)
        for (let i = 0; i < 2000; i++) {
          cursor = addDaysUTC(cursor, 1);
          if (isRosteredWorkDay(cursor)) {
            found++;
            if (found === shiftCountNeeded) {
              return cursor;
            }
          }
        }
        return cursor;
      }

      // Persistence
      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return { ...DEFAULT_STATE, extraLogs: [] };
          const parsed = JSON.parse(raw);
          return {
            startHours: typeof parsed.startHours === 'number' ? parsed.startHours : DEFAULT_STATE.startHours,
            leaveHours: typeof parsed.leaveHours === 'number' ? parsed.leaveHours : DEFAULT_STATE.leaveHours,
            shiftLength: typeof parsed.shiftLength === 'number' && parsed.shiftLength > 0 ? parsed.shiftLength : DEFAULT_STATE.shiftLength,
            extraLogs: Array.isArray(parsed.extraLogs) ? parsed.extraLogs : []
          };
        } catch (err) {
          return { ...DEFAULT_STATE, extraLogs: [] };
        }
      }

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (err) {
          showToast('Could not save to browser storage.', 'error');
        }
      }

      // Toast Notification Helper
      function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        const colors = type === 'error'
          ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
          : 'bg-slate-900/95 border-emerald-500/50 text-emerald-200';
        toast.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-xl text-xs font-medium flex items-center gap-2 transition-all duration-300 ${colors}`;
        toast.innerHTML = `
          <span class="w-2 h-2 rounded-full ${type === 'error' ? 'bg-rose-400' : 'bg-emerald-400'}"></span>
          <span>${message}</span>
        `;
        container.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transform = 'translateY(8px)';
          setTimeout(() => toast.remove(), 300);
        }, 2800);
      }

      // Core Calculation & UI Render
      function recalculateAndRender() {
        const anchorUTC = parseISODate(ANCHOR_DATE_STR);
        const asOfUTC = parseISODate(selectedAsOfDateStr || ANCHOR_DATE_STR);
        const shiftLen = Math.max(0.5, Number(state.shiftLength) || 12.3);
        const startHours = Math.max(0, Number(state.startHours) || 0);
        const leaveHours = Math.max(0, Number(state.leaveHours) || 0);

        // 1. Auto-completed shifts between Dec 6, 2026 and Tracking Date
        const autoShiftsCompleted = countCompletedShiftsAfterAnchor(asOfUTC);
        const autoHoursDeducted = autoShiftsCompleted * shiftLen;

        // 2. Extra logged hours
        const extraHoursSum = state.extraLogs.reduce((acc, item) => acc + (Number(item.hours) || 0), 0);

        // 3. Gross & Net Remaining Hours as of Tracking Date
        const grossHoursLeft = Math.max(0, startHours - autoHoursDeducted - extraHoursSum);
        const netHoursLeft = Math.max(0, grossHoursLeft - leaveHours);

        // 4. Shifts Needed from Tracking Date forward
        const exactGrossShiftsLeft = grossHoursLeft / shiftLen;
        const exactNetShiftsLeft = netHoursLeft / shiftLen;
        const ceilGrossShiftsLeft = Math.ceil(exactGrossShiftsLeft - 1e-9);
        const ceilNetShiftsLeft = Math.ceil(exactNetShiftsLeft - 1e-9);

        // 5. Calculate Exact Finish Dates
        // Effective baseline date to project future shifts from is max(anchorUTC, asOfUTC)
        const projectionStartUTC = asOfUTC.getTime() < anchorUTC.getTime() ? anchorUTC : asOfUTC;

        const targetFinishUTC = ceilNetShiftsLeft > 0
          ? getNthFutureWorkDate(projectionStartUTC, ceilNetShiftsLeft)
          : projectionStartUTC;

        const unadjustedFinishUTC = ceilGrossShiftsLeft > 0
          ? getNthFutureWorkDate(projectionStartUTC, ceilGrossShiftsLeft)
          : projectionStartUTC;

        // Baseline target finish date (with 0 extra hours) to compute calendar days saved
        const baselineNetHoursAtAsOf = Math.max(0, startHours - autoHoursDeducted - leaveHours);
        const baselineCeilShifts = Math.ceil(baselineNetHoursAtAsOf / shiftLen - 1e-9);
        const baselineTargetFinishUTC = baselineCeilShifts > 0
          ? getNthFutureWorkDate(projectionStartUTC, baselineCeilShifts)
          : projectionStartUTC;

        const calendarDaysSaved = Math.max(0, diffDaysUTC(baselineTargetFinishUTC, targetFinishUTC));
        const shiftsSaved = extraHoursSum / shiftLen;

        // 6. Progress Percentage (out of initial startHours, crediting completed shifts + extra hours + leave)
        const totalCreditedHours = autoHoursDeducted + extraHoursSum + leaveHours;
        const progressPct = startHours > 0
          ? Math.min(100, Math.max(0, (totalCreditedHours / startHours) * 100))
          : 100;

        // 7. Partial Shift Breakdown
        const fullShifts = Math.floor(exactNetShiftsLeft + 1e-9);
        const remainderHours = Math.max(0, netHoursLeft - fullShifts * shiftLen);

        // Update Hero & KPI Elements
        if (ceilNetShiftsLeft === 0) {
          els.targetFinishDate.textContent = 'Season Complete!';
          els.targetFinishSubtext.innerHTML = 'You have enough hours completed + annual leave to finish immediately.';
        } else {
          els.targetFinishDate.textContent = formatPrettyDate(targetFinishUTC);
          const leaveShiftEquivalent = (leaveHours / shiftLen).toFixed(1);
          els.targetFinishSubtext.innerHTML = `Final working shift before your <span class="text-emerald-400 font-semibold">${leaveShiftEquivalent} shifts</span> (${leaveHours.toFixed(1)} hrs) of annual leave cover the rest.`;
        }

        els.netShiftsRemaining.textContent = exactNetShiftsLeft.toFixed(2);
        els.partialShiftNote.textContent = ceilNetShiftsLeft === 0
          ? '0 shifts left to work'
          : `${fullShifts} full shifts + ${remainderHours.toFixed(1)} hrs`;

        els.progressPercent.textContent = `${progressPct.toFixed(1)}%`;
        els.progressBarFill.style.width = `${progressPct.toFixed(1)}%`;

        els.autoCompletedShifts.textContent = autoShiftsCompleted;
        els.autoDeductedHours.textContent = autoHoursDeducted.toFixed(1);
        els.extraHoursTotal.textContent = `${extraHoursSum >= 0 ? '+' : ''}${extraHoursSum.toFixed(2)} hrs`;

        els.unadjustedFinishDate.textContent = ceilGrossShiftsLeft === 0
          ? 'Completed'
          : formatPrettyDate(unadjustedFinishUTC);
        els.grossHoursRemaining.textContent = grossHoursLeft.toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        els.grossShiftsRemaining.textContent = exactGrossShiftsLeft.toFixed(1);

        els.netHoursRemaining.textContent = netHoursLeft.toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        els.displayLeaveHours.textContent = leaveHours.toFixed(1);

        els.daysSavedDisplay.textContent = `${calendarDaysSaved} ${calendarDaysSaved === 1 ? 'day' : 'days'}`;
        els.shiftsSavedSub.textContent = `${shiftsSaved.toFixed(2)} shifts shaved off`;

        // Update Live Math Breakdown
        els.mathStart.textContent = `${startHours.toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} hrs`;
        els.mathAutoCount.textContent = autoShiftsCompleted;
        els.mathShiftLen.textContent = shiftLen.toFixed(1);
        els.mathAutoDeduct.textContent = `-${autoHoursDeducted.toFixed(2)} hrs`;
        els.mathExtraDeduct.textContent = `${extraHoursSum >= 0 ? '-' : '+'}${Math.abs(extraHoursSum).toFixed(2)} hrs`;
        els.mathLeaveShifts.textContent = (leaveHours / shiftLen).toFixed(1);
        els.mathLeaveDeduct.textContent = `-${leaveHours.toFixed(2)} hrs`;
        els.mathNetFinal.textContent = `${netHoursLeft.toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} hrs`;

        // Render Extra Hours List & Visual Calendar
        renderExtraLogsList();
        renderSeasonCalendar({
          anchorUTC,
          asOfUTC,
          targetFinishUTC,
          unadjustedFinishUTC,
          ceilNetShiftsLeft,
          ceilGrossShiftsLeft
        });
      }

      function renderExtraLogsList() {
        els.logCountBadge.textContent = `${state.extraLogs.length} ${state.extraLogs.length === 1 ? 'entry' : 'entries'}`;

        if (state.extraLogs.length === 0) {
          els.extraHoursList.innerHTML = `
            <div class="text-center py-6 px-4 rounded-xl bg-slate-900/40 border border-dashed border-slate-800 text-xs text-slate-500">
              No extra hours logged yet. Use the quick buttons or form above whenever you work overtime or cover a shift.
            </div>
          `;
          return;
        }

        // Sort newest first
        const sorted = [...state.extraLogs].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        els.extraHoursList.innerHTML = sorted.map(item => {
          const hrs = Number(item.hours);
          const sign = hrs >= 0 ? '+' : '';
          const badgeColor = hrs >= 0
            ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
            : 'text-rose-400 bg-rose-500/10 border-rose-500/30';
          return `
            <div class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-900/85 border border-slate-800 hover:border-slate-700 transition">
              <div class="flex items-center gap-3 min-w-0">
                <span class="px-2.5 py-1 rounded-lg border font-mono text-xs font-bold shrink-0 ${badgeColor}">
                  ${sign}${hrs.toFixed(2)}h
                </span>
                <div class="truncate">
                  <div class="text-xs font-medium text-slate-200 truncate">${escapeHTML(item.note || 'Overtime / Extra Hours')}</div>
                  <div class="text-[11px] font-mono text-slate-500">${escapeHTML(item.date || 'No date')}</div>
                </div>
              </div>
              <button
                type="button"
                data-delete-id="${item.id}"
                title="Remove entry"
                class="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition shrink-0"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          `;
        }).join('');
      }

      function renderSeasonCalendar({ anchorUTC, asOfUTC, targetFinishUTC, unadjustedFinishUTC, ceilNetShiftsLeft, ceilGrossShiftsLeft }) {
        // Show 8 months: Dec 2026 through Jul 2027 (or extend if unadjusted finish is later)
        const startYear = 2026;
        const startMonth = 11; // December (0-indexed)
        const endYear = Math.max(2027, unadjustedFinishUTC.getUTCFullYear());
        const endMonth = unadjustedFinishUTC.getUTCFullYear() > 2027 ? 11 : Math.max(6, unadjustedFinishUTC.getUTCMonth());

        const monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];
        const dayHeaders = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

        const anchorTime = anchorUTC.getTime();
        const asOfTime = asOfUTC.getTime();
        const targetFinishTime = targetFinishUTC.getTime();
        const unadjustedFinishTime = unadjustedFinishUTC.getTime();

        let html = '';
        let y = startYear;
        let m = startMonth;

        while (y < endYear || (y === endYear && m <= endMonth)) {
          const firstOfMonth = new Date(Date.UTC(y, m, 1));
          const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          // Monday-first weekday index (0 = Mon .. 6 = Sun)
          const startWeekday = (firstOfMonth.getUTCDay() + 6) % 7;

          let cellsHtml = '';
          for (let blank = 0; blank < startWeekday; blank++) {
            cellsHtml += `<div class="h-8"></div>`;
          }

          for (let day = 1; day <= daysInMonth; day++) {
            const cellDate = new Date(Date.UTC(y, m, day));
            const cellTime = cellDate.getTime();
            const isWork = isRosteredWorkDay(cellDate);
            const isTodayMarker = cellTime === asOfTime;

            let cellClasses = 'h-8 rounded-lg flex items-center justify-center text-xs font-mono relative transition select-none ';
            let tooltip = `${formatPrettyDate(cellDate)} — ${isWork ? 'Rostered Dayshift' : '4-Off Day'}`;

            if (cellTime < anchorTime) {
              // Prior to Dec 6, 2026
              cellClasses += isWork
                ? 'bg-slate-800/40 text-slate-600'
                : 'text-slate-700';
            } else if (cellTime === anchorTime) {
              // Dec 6, 2026 Anchor Shift
              cellClasses += 'bg-slate-700/90 text-slate-200 border border-slate-500 font-bold';
              tooltip = 'Sun, 6 Dec 2026 — Anchor Dayshift (4th shift of block)';
            } else if (!isWork) {
              // 4-Days Off
              cellClasses += 'bg-slate-900/50 text-slate-600';
            } else {
              // Rostered Dayshift after Dec 6, 2026
              if (cellTime <= asOfTime) {
                // Completed Shift (auto-tracked)
                cellClasses += 'bg-slate-700/80 text-slate-300 border border-slate-600/80';
                tooltip += ' (Completed)';
              } else if (ceilNetShiftsLeft > 0 && cellTime === targetFinishTime) {
                // THE FINAL WORKING SHIFT!
                cellClasses += 'bg-emerald-500 text-slate-950 font-extrabold border-2 border-emerald-200 shadow-md shadow-emerald-500/40 scale-105 z-10';
                tooltip = `FINAL WORKING SHIFT: ${formatPrettyDate(cellDate)}`;
              } else if (ceilNetShiftsLeft > 0 && cellTime < targetFinishTime) {
                // Upcoming Working Shift before Leave
                cellClasses += 'bg-sky-500/20 text-sky-200 border border-sky-500/40 font-semibold';
                tooltip += ' (Scheduled Work Shift)';
              } else if (ceilGrossShiftsLeft > 0 && cellTime <= unadjustedFinishTime) {
                // Annual Leave Shift (covered by the 319 hrs annual leave)
                cellClasses += 'bg-amber-500/20 text-amber-300 border border-amber-500/45 font-medium';
                tooltip = `${formatPrettyDate(cellDate)} — Covered by Annual Leave`;
              } else {
                // Post-Season
                cellClasses += 'bg-slate-900/40 text-slate-600';
                tooltip = `${formatPrettyDate(cellDate)} — Off-Season / Finished`;
              }
            }

            if (isTodayMarker) {
              cellClasses += ' ring-2 ring-white/80';
            }

            cellsHtml += `<div class="${cellClasses}" title="${tooltip}">${day}</div>`;
          }

          html += `
            <div class="bg-slate-900/70 border border-slate-800/90 rounded-xl p-3.5">
              <div class="flex items-center justify-between mb-2.5">
                <span class="text-sm font-bold text-slate-100">${monthNames[m]} <span class="text-slate-400 font-normal">${y}</span></span>
                ${(y === targetFinishUTC.getUTCFullYear() && m === targetFinishUTC.getUTCMonth() && ceilNetShiftsLeft > 0)
                  ? '<span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">Finish Month</span>'
                  : ''}
              </div>
              <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500 mb-1.5">
                ${dayHeaders.map(d => `<div>${d}</div>`).join('')}
              </div>
              <div class="grid grid-cols-7 gap-1">
                ${cellsHtml}
              </div>
            </div>
          `;

          m++;
          if (m > 11) {
            m = 0;
            y++;
          }
        }

        els.calendarGrid.innerHTML = html;
      }

      function escapeHTML(str) {
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function addExtraHoursEntry(hours, dateStr, note) {
        const parsedHours = parseFloat(hours);
        if (isNaN(parsedHours) || parsedHours === 0) {
          showToast('Please enter a valid non-zero number of hours.', 'error');
          return;
        }
        state.extraLogs.push({
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          date: dateStr || selectedAsOfDateStr,
          hours: parsedHours,
          note: (note || '').trim() || (parsedHours > 0 ? 'Extra Shift / Overtime' : 'Balance Adjustment')
        });
        saveState();
        recalculateAndRender();
        showToast(`Logged ${parsedHours > 0 ? '+' : ''}${parsedHours.toFixed(2)} hours.`);
      }

      // Event Listeners Setup
      function initEvents() {
        // Initialize input values
        els.asOfDate.value = selectedAsOfDateStr;
        els.extraDateInput.value = selectedAsOfDateStr;
        els.paramStartHours.value = state.startHours;
        els.paramLeaveHours.value = state.leaveHours;
        els.paramShiftLength.value = state.shiftLength;

        // Tracking Date change
        els.asOfDate.addEventListener('change', (e) => {
          if (e.target.value) {
            selectedAsOfDateStr = e.target.value;
            recalculateAndRender();
          }
        });

        // Today snap button
        els.todayBtn.addEventListener('click', () => {
          selectedAsOfDateStr = getTodayLocalISO();
          els.asOfDate.value = selectedAsOfDateStr;
          recalculateAndRender();
          showToast('Tracking date synced to today.');
        });

        // Extra Hours Form Submit
        els.extraHoursForm.addEventListener('submit', (e) => {
          e.preventDefault();
          addExtraHoursEntry(
            els.extraHoursInput.value,
            els.extraDateInput.value,
            els.extraNoteInput.value
          );
          els.extraHoursInput.value = '';
          els.extraNoteInput.value = '';
        });

        // Quick Add Buttons
        document.querySelectorAll('.quick-add-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const hrs = parseFloat(btn.getAttribute('data-quick-hours'));
            const note = btn.getAttribute('data-quick-note');
            addExtraHoursEntry(hrs, selectedAsOfDateStr, note);
          });
        });

        // Delete Logged Entry (Event Delegation)
        els.extraHoursList.addEventListener('click', (e) => {
          const delBtn = e.target.closest('[data-delete-id]');
          if (!delBtn) return;
          const id = delBtn.getAttribute('data-delete-id');
          state.extraLogs = state.extraLogs.filter(item => item.id !== id);
          saveState();
          recalculateAndRender();
          showToast('Removed logged entry.');
        });

        // Parameter Inputs
        els.paramStartHours.addEventListener('input', (e) => {
          const val = parseFloat(e.target.value);
          if (!isNaN(val) && val >= 0) {
            state.startHours = val;
            saveState();
            recalculateAndRender();
          }
        });

        els.paramLeaveHours.addEventListener('input', (e) => {
          const val = parseFloat(e.target.value);
          if (!isNaN(val) && val >= 0) {
            state.leaveHours = val;
            saveState();
            recalculateAndRender();
          }
        });

        els.paramShiftLength.addEventListener('input', (e) => {
          const val = parseFloat(e.target.value);
          if (!isNaN(val) && val >= 0.5 && val <= 24) {
            state.shiftLength = val;
            saveState();
            recalculateAndRender();
          }
        });

        // Custom Confirm Modal for Reset
        els.resetBtn.addEventListener('click', () => {
          els.confirmModal.classList.remove('hidden');
          els.confirmModal.classList.add('flex');
        });

        els.confirmCancelBtn.addEventListener('click', () => {
          els.confirmModal.classList.add('hidden');
          els.confirmModal.classList.remove('flex');
        });

        els.confirmOkBtn.addEventListener('click', () => {
          state = { ...DEFAULT_STATE, extraLogs: [] };
          selectedAsOfDateStr = getTodayLocalISO();
          els.asOfDate.value = selectedAsOfDateStr;
          els.extraDateInput.value = selectedAsOfDateStr;
          els.paramStartHours.value = state.startHours;
          els.paramLeaveHours.value = state.leaveHours;
          els.paramShiftLength.value = state.shiftLength;
          saveState();
          recalculateAndRender();
          els.confirmModal.classList.add('hidden');
          els.confirmModal.classList.remove('flex');
          showToast('Reset to Fonterra baseline defaults.');
        });
      }

      // Boot
      initEvents();
      recalculateAndRender();
    })();
  </script>
</body>
</html>
```
