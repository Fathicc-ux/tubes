(function () {
  "use strict";

  const { DEFAULT_PLAYERS, parsePlayersCsv, buildSampleCsv } = window.FifaData;

  // --- State ---
  let allPlayers = [...DEFAULT_PLAYERS];
  let filteredPlayers = [...allPlayers];
  let selectedPlayerKeys = new Set();
  let lastFactorialStr = "120";
  let showFullDigits = false;
  let benchmarkHistory = [];
  let chartInstance = null;

  // --- DOM Elements ---
  const el = (id) => document.getElementById(id);

  const nInput = el("nInput");
  const nSlider = el("nSlider");
  const sliderMidLabel = el("sliderMidLabel");
  const sliderMaxLabel = el("sliderMaxLabel");
  const datasetCountBadge = el("datasetCountBadge");
  const repSelect = el("repSelect");
  const unitSelect = el("unitSelect");

  const runSingleBtn = el("runSingleBtn");
  const runAutoBenchmarkBtn = el("runAutoBenchmarkBtn");
  const chartAutoBenchmarkBtn = el("chartAutoBenchmarkBtn");

  const csvFileInput = el("csvFileInput");
  const csvFileName = el("csvFileName");
  const csvStatus = el("csvStatus");
  const downloadSampleCsvBtn = el("downloadSampleCsvBtn");
  const resetDatasetBtn = el("resetDatasetBtn");

  const searchPlayerInput = el("searchPlayerInput");
  const clubFilter = el("clubFilter");
  const countryFilter = el("countryFilter");
  const selectTopPenBtn = el("selectTopPenBtn");
  const clearSelectionBtn = el("clearSelectionBtn");
  const playersTableBody = el("playersTableBody");
  const selectionSummary = el("selectionSummary");
  const filteredCountText = el("filteredCountText");

  const repInfoBadge = el("repInfoBadge");
  const factorialFormulaLabel = el("factorialFormulaLabel");
  const digitCountBadge = el("digitCountBadge");
  const toggleFullDigitsBtn = el("toggleFullDigitsBtn");
  const factorialValueBox = el("factorialValueBox");

  const iterTimeMain = el("iterTimeMain");
  const iterTimeUnit = el("iterTimeUnit");
  const iterTimeSub = el("iterTimeSub");
  const iterStatus = el("iterStatus");

  const recCard = el("recCard");
  const recTimeMain = el("recTimeMain");
  const recTimeUnit = el("recTimeUnit");
  const recTimeSub = el("recTimeSub");
  const recStatus = el("recStatus");
  const stackOverflowAlert = el("stackOverflowAlert");
  const stackOverflowDetail = el("stackOverflowDetail");

  const permutationBadge = el("permutationBadge");
  const activeSquadChips = el("activeSquadChips");
  const permutationTitle = el("permutationTitle");
  const permSearchInput = el("permSearchInput");
  const permutationsContainer = el("permutationsContainer");

  const benchMaxN = el("benchMaxN");
  const benchSteps = el("benchSteps");
  const benchmarkOverflowNote = el("benchmarkOverflowNote");
  const benchmarkTableBody = el("benchmarkTableBody");
  const clearBenchTableBtn = el("clearBenchTableBtn");

  // --- Core Factorial Algorithms (BigInt) ---
  function faktorialIteratif(n) {
    if (n <= 1) return 1n;
    let hasil = 1n;
    for (let i = 2; i <= n; i++) {
      hasil *= BigInt(i);
    }
    return hasil;
  }

  function faktorialRekursif(n) {
    if (n <= 1) return 1n;
    return BigInt(n) * faktorialRekursif(n - 1);
  }

  function getRepetitionsForN(n) {
    const mode = repSelect.value;
    if (mode !== "auto") {
      return parseInt(mode, 10) || 1000;
    }
    if (n <= 100) return 1000;
    if (n <= 500) return 300;
    if (n <= 2000) return 50;
    if (n <= 6000) return 10;
    return 3;
  }

  function measureAlgorithm(fn, n, repetitions) {
    let value;
    try {
      value = fn(n);
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : "Stack overflow"
      };
    }

    const warmupCount = Math.min(20, Math.max(2, Math.floor(repetitions / 10)));
    for (let i = 0; i < warmupCount; i++) {
      fn(n);
    }

    const start = performance.now();
    for (let i = 0; i < repetitions; i++) {
      value = fn(n);
    }
    const elapsedMs = (performance.now() - start) / repetitions;

    return {
      ok: true,
      value,
      avgMs: elapsedMs,
      avgUs: elapsedMs * 1000,
      repetitions
    };
  }

  // --- Helpers ---
  function playerKey(p, idx) {
    return `${p.name}__${p.club}__${idx}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatNumberId(num) {
    return new Intl.NumberFormat("id-ID").format(num);
  }

  function formatTime(ms, unit) {
    if (unit === "us") {
      const us = ms * 1000;
      return us < 10 ? us.toFixed(3) : us.toFixed(2);
    }
    return ms < 0.01 ? ms.toFixed(5) : ms.toFixed(4);
  }

  function getClampN() {
    let n = parseInt(nInput.value, 10);
    if (!Number.isFinite(n) || n < 0) n = 0;
    if (n > 20000) n = 20000;
    nInput.value = n;
    nSlider.value = Math.min(n, parseInt(nSlider.max, 10) || 48);
    return n;
  }

  function getActiveSquad(n) {
    if (selectedPlayerKeys.size > 0) {
      const manual = [];
      allPlayers.forEach((p, idx) => {
        if (selectedPlayerKeys.has(playerKey(p, idx))) {
          manual.push(p);
        }
      });
      return manual;
    }
    const pool = filteredPlayers.length > 0 ? filteredPlayers : allPlayers;
    return pool.slice(0, Math.min(n, pool.length));
  }

  // --- Dataset & Table Rendering ---
  function populateFilterDropdowns() {
    const clubs = Array.from(new Set(allPlayers.map((p) => p.club))).sort();
    const countries = Array.from(new Set(allPlayers.map((p) => p.nationality))).sort();

    const prevClub = clubFilter.value;
    const prevCountry = countryFilter.value;

    clubFilter.innerHTML = `<option value="ALL">Semua Klub (${clubs.length})</option>` +
      clubs.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    countryFilter.innerHTML = `<option value="ALL">Semua Negara (${countries.length})</option>` +
      countries.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

    if (clubs.includes(prevClub)) clubFilter.value = prevClub;
    if (countries.includes(prevCountry)) countryFilter.value = prevCountry;
  }

  function applyPlayerFilters() {
    const q = searchPlayerInput.value.trim().toLowerCase();
    const club = clubFilter.value;
    const country = countryFilter.value;

    filteredPlayers = allPlayers.filter((p) => {
      if (club !== "ALL" && p.club !== club) return false;
      if (country !== "ALL" && p.nationality !== country) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.club.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const maxSlider = Math.max(5, allPlayers.length);
    nSlider.max = maxSlider;
    sliderMidLabel.textContent = Math.floor(maxSlider / 2);
    sliderMaxLabel.textContent = `${maxSlider} (Dataset)`;
    datasetCountBadge.textContent = `${allPlayers.length} pemain`;
    filteredCountText.textContent = `Menampilkan ${filteredPlayers.length} dari ${allPlayers.length} pemain`;

    renderPlayersTable();
  }

  function renderPlayersTable() {
    const n = getClampN();
    const hasManual = selectedPlayerKeys.size > 0;

    if (filteredPlayers.length === 0) {
      playersTableBody.innerHTML = `
        <tr>
          <td colspan="7" class="py-6 px-3 text-center text-slate-500">
            Tidak ada pemain yang cocok dengan filter.
          </td>
        </tr>`;
      selectionSummary.textContent = "Tidak ada pemain pada filter saat ini.";
      return;
    }

    const rowsHtml = filteredPlayers.map((p, i) => {
      const origIdx = allPlayers.indexOf(p);
      const key = playerKey(p, origIdx);
      const isChecked = selectedPlayerKeys.has(key);
      const isAutoActive = !hasManual && i < n;

      const rowBg = isChecked
        ? "bg-emerald-500/15"
        : isAutoActive
        ? "bg-cyan-500/5"
        : "hover:bg-slate-900/70";

      const penBadgeColor =
        p.penalties >= 85
          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
          : p.penalties >= 75
          ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
          : "bg-slate-800 text-slate-300 border-slate-700";

      return `
        <tr class="${rowBg} transition cursor-pointer player-row" data-key="${escapeHtml(key)}">
          <td class="py-2 px-3 text-center">
            <input type="checkbox" class="player-checkbox accent-emerald-500 rounded cursor-pointer" data-key="${escapeHtml(key)}" ${isChecked ? "checked" : ""}>
          </td>
          <td class="py-2 px-3 font-mono text-slate-500">${i + 1}</td>
          <td class="py-2 px-3 font-medium text-white">
            ${escapeHtml(p.name)}
            ${isAutoActive ? '<span class="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/20">Aktif</span>' : ""}
          </td>
          <td class="py-2 px-3 text-slate-300">${escapeHtml(p.club)}</td>
          <td class="py-2 px-3 text-slate-400">${escapeHtml(p.nationality)}</td>
          <td class="py-2 px-3 text-center font-mono font-semibold text-amber-300">${p.overall}</td>
          <td class="py-2 px-3 text-center">
            <span class="px-2 py-0.5 rounded border font-mono text-[11px] ${penBadgeColor}">${p.penalties}</span>
          </td>
        </tr>`;
    }).join("");

    playersTableBody.innerHTML = rowsHtml;

    if (hasManual) {
      selectionSummary.innerHTML = `Mode manual: <strong class="text-emerald-300">${selectedPlayerKeys.size} pemain</strong> dipilih dari tabel.`;
    } else if (n > filteredPlayers.length) {
      selectionSummary.innerHTML = `Mengambil <strong class="text-cyan-300">${filteredPlayers.length} pemain</strong> dari filter (skala algoritma tetap menghitung <strong class="font-mono text-white">n = ${n}</strong>).`;
    } else {
      selectionSummary.innerHTML = `Menggunakan <strong class="text-cyan-300">${n} pemain</strong> teratas dari tabel terfilter.`;
    }
  }

  // --- Factorial Display & Permutations ---
  function renderFactorialValue(n, bigIntVal) {
    lastFactorialStr = bigIntVal.toString();
    const digits = lastFactorialStr.length;

    factorialFormulaLabel.textContent = `${n}!`;
    digitCountBadge.textContent = `${formatNumberId(digits)} digit`;

    if (digits > 180) {
      toggleFullDigitsBtn.classList.remove("hidden");
      if (showFullDigits) {
        factorialValueBox.textContent = lastFactorialStr;
        toggleFullDigitsBtn.textContent = "Ringkas Digit";
      } else {
        factorialValueBox.textContent =
          `${lastFactorialStr.slice(0, 70)} ... ${lastFactorialStr.slice(-40)}`;
        toggleFullDigitsBtn.textContent = "Tampilkan Semua Digit";
      }
    } else {
      toggleFullDigitsBtn.classList.add("hidden");
      factorialValueBox.textContent = digits <= 21
        ? new Intl.NumberFormat("id-ID").format(bigIntVal)
        : lastFactorialStr;
    }
  }

  function generatePermutations(items) {
    if (items.length === 0) return [[]];
    if (items.length === 1) return [[items[0]]];
    const results = [];
    for (let i = 0; i < items.length; i++) {
      const rest = items.slice(0, i).concat(items.slice(i + 1));
      const subPerms = generatePermutations(rest);
      for (const perm of subPerms) {
        results.push([items[i], ...perm]);
      }
    }
    return results;
  }

  function renderSimulation(n, bigIntVal) {
    const squad = getActiveSquad(n);
    const totalLabel = bigIntVal.toString().length <= 12
      ? formatNumberId(Number(bigIntVal))
      : `${bigIntVal.toString().length} digit`;
    permutationBadge.textContent = `${n}! = ${totalLabel} urutan`;

    if (squad.length === 0) {
      activeSquadChips.innerHTML = `<span class="text-xs text-slate-500">Tidak ada pemain dipilih (n = 0).</span>`;
    } else {
      const preview = squad.slice(0, 15);
      activeSquadChips.innerHTML = preview.map((p, idx) => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-200">
          <span class="font-mono text-emerald-400 font-semibold">${idx + 1}.</span>
          <span>${escapeHtml(p.name)}</span>
          <span class="text-slate-500 font-mono">(${p.penalties})</span>
        </span>
      `).join("") + (squad.length > 15
        ? `<span class="px-2.5 py-1 rounded-lg bg-slate-800/80 text-[11px] text-slate-400 font-mono">+${squad.length - 15} pemain lainnya</span>`
        : "");
    }

    if (n === 0) {
      permutationTitle.textContent = "Visualisasi Urutan (n = 0)";
      permSearchInput.classList.add("hidden");
      permutationsContainer.innerHTML = `
        <div class="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300">
          Dengan <strong class="font-mono text-emerald-300">0</strong> pemain, terdapat tepat <strong class="font-mono">0! = 1</strong> cara menyusun urutan kosong (tidak ada penendang).
        </div>`;
      return;
    }

    if (n <= 5 && squad.length === n) {
      permutationTitle.textContent = `Daftar Semua Kombinasi Urutan (${n}! = ${formatNumberId(Number(bigIntVal))} cara)`;
      permSearchInput.classList.remove("hidden");

      const perms = generatePermutations(squad);
      const query = permSearchInput.value.trim().toLowerCase();

      const filteredPerms = query
        ? perms.filter((perm) => perm.some((p) => p.name.toLowerCase().includes(query)))
        : perms;

      if (filteredPerms.length === 0) {
        permutationsContainer.innerHTML = `<div class="p-4 text-center text-xs text-slate-500">Tidak ada kombinasi urutan yang cocok dengan pencarian.</div>`;
        return;
      }

      permutationsContainer.innerHTML = filteredPerms.map((perm, idx) => {
        const chain = perm.map((p, pos) =>
          `<span class="inline-flex items-center gap-1"><span class="text-emerald-400 font-mono font-semibold">P${pos + 1}:</span> <span class="text-slate-200">${escapeHtml(p.name)}</span></span>`
        ).join(' <span class="text-slate-600 mx-1">→</span> ');

        return `
          <div class="px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800/80 text-[11px] flex items-start gap-2 hover:border-emerald-500/30 transition">
            <span class="font-mono text-slate-500 shrink-0 w-7">#${idx + 1}</span>
            <div class="leading-relaxed flex-1">${chain}</div>
          </div>`;
      }).join("");
    } else {
      permutationTitle.textContent = n <= 5
        ? "Dataset filter kurang dari n"
        : `Ledakan Kombinatorial (n = ${n} > 5)`;
      permSearchInput.classList.add("hidden");

      const top5 = [...squad].sort((a, b) => b.penalties - a.penalties).slice(0, 5);
      const topChain = top5.map((p, idx) => `
        <div class="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs">
          <span><strong class="font-mono text-emerald-400 mr-2">Penendang ${idx + 1}</strong> ${escapeHtml(p.name)} <span class="text-slate-500">(${escapeHtml(p.club)})</span></span>
          <span class="font-mono text-amber-300">PEN ${p.penalties}</span>
        </div>
      `).join("");

      permutationsContainer.innerHTML = `
        <div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 mb-2">
          Untuk <strong>n = ${n}</strong>, total permutasi sangat besar sehingga daftar lengkap tidak ditampilkan di layar (visualisasi penuh dibatasi hingga <strong>n ≤ 5</strong>). Berikut rekomendasi 5 penendang terbaik dari skuad aktif:
        </div>
        <div class="space-y-1.5">${topChain}</div>`;
    }
  }

  // --- Single Run & Benchmark ---
  function runSingleComparison() {
    const n = getClampN();
    const reps = getRepetitionsForN(n);
    const unit = unitSelect.value;

    repInfoBadge.textContent = `Rata-rata ${formatNumberId(reps)}x eksekusi`;

    const iterRes = measureAlgorithm(faktorialIteratif, n, reps);
    const recRes = measureAlgorithm(faktorialRekursif, n, reps);

    if (iterRes.ok) {
      renderFactorialValue(n, iterRes.value);
      renderSimulation(n, iterRes.value);

      iterTimeMain.textContent = formatTime(iterRes.avgMs, unit);
      iterTimeUnit.textContent = unit === "us" ? "µs" : "ms";
      iterTimeSub.textContent = unit === "us"
        ? `${iterRes.avgMs.toFixed(5)} ms`
        : `${iterRes.avgUs.toFixed(2)} µs`;
      iterStatus.textContent = `Sukses • Kompleksitas ruang konstan O(1)`;
    }

    if (recRes.ok) {
      recCard.className = "bg-slate-950/75 border border-amber-500/30 rounded-xl p-4 space-y-2";
      recTimeMain.textContent = formatTime(recRes.avgMs, unit);
      recTimeUnit.textContent = unit === "us" ? "µs" : "ms";
      recTimeSub.textContent = unit === "us"
        ? `${recRes.avgMs.toFixed(5)} ms`
        : `${recRes.avgUs.toFixed(2)} µs`;

      const ratio = iterRes.avgMs > 0 ? (recRes.avgMs / iterRes.avgMs).toFixed(2) : "1.00";
      recStatus.textContent = `Sukses • ~${ratio}x waktu iteratif (call stack O(n))`;
      stackOverflowAlert.classList.add("hidden");
    } else {
      recCard.className = "bg-rose-950/25 border border-rose-500/50 rounded-xl p-4 space-y-2";
      recTimeMain.textContent = "Overflow";
      recTimeUnit.textContent = "";
      recTimeSub.textContent = recRes.error;
      recStatus.textContent = "Gagal: Maximum call stack size exceeded";

      stackOverflowDetail.innerHTML =
        `Pada <strong>n = ${n}</strong>, fungsi rekursif melempar error <code class="text-rose-300">${escapeHtml(recRes.error)}</code> karena tumpukan <em>call stack</em> melampaui batas memori engine JavaScript. Versi <strong>Iteratif</strong> tetap berhasil menghitung dalam <strong>${formatTime(iterRes.avgMs, unit)} ${unit === "us" ? "µs" : "ms"}</strong>.`;
      stackOverflowAlert.classList.remove("hidden");
    }

    // Append single run to benchmark history if not duplicate of last n
    const existingIdx = benchmarkHistory.findIndex((item) => item.n === n);
    const entry = {
      n,
      iterMs: iterRes.ok ? iterRes.avgMs : null,
      recMs: recRes.ok ? recRes.avgMs : null,
      recError: recRes.ok ? null : recRes.error
    };
    if (existingIdx !== -1) {
      benchmarkHistory[existingIdx] = entry;
    } else {
      benchmarkHistory.push(entry);
      benchmarkHistory.sort((a, b) => a.n - b.n);
    }

    renderBenchmarkTable();
    renderBenchmarkChart();
  }

  function runAutoBenchmark() {
    let maxN = parseInt(benchMaxN.value, 10);
    if (!Number.isFinite(maxN) || maxN < 5) maxN = 5;
    if (maxN > 15000) maxN = 15000;
    benchMaxN.value = maxN;

    const steps = parseInt(benchSteps.value, 10) || 12;
    const nValues = new Set([1]);
    for (let i = 1; i <= steps; i++) {
      const val = Math.max(1, Math.round((maxN * i) / steps));
      nValues.add(val);
    }
    const sortedNs = Array.from(nValues).sort((a, b) => a - b);

    const results = [];
    let firstOverflowN = null;

    for (const n of sortedNs) {
      const reps = getRepetitionsForN(n);
      const iterRes = measureAlgorithm(faktorialIteratif, n, reps);
      const recRes = measureAlgorithm(faktorialRekursif, n, reps);

      if (!recRes.ok && firstOverflowN === null) {
        firstOverflowN = n;
      }

      results.push({
        n,
        iterMs: iterRes.ok ? iterRes.avgMs : null,
        recMs: recRes.ok ? recRes.avgMs : null,
        recError: recRes.ok ? null : recRes.error
      });
    }

    benchmarkHistory = results;
    renderBenchmarkTable();
    renderBenchmarkChart();

    if (firstOverflowN !== null) {
      benchmarkOverflowNote.textContent = `Catatan: Rekursif mengalami Stack Overflow mulai n = ${firstOverflowN}.`;
    } else {
      benchmarkOverflowNote.textContent = `Semua ${sortedNs.length} titik uji berhasil diselesaikan tanpa Stack Overflow.`;
    }
  }

  function renderBenchmarkTable() {
    const unit = unitSelect.value;
    const unitLabel = unit === "us" ? "µs" : "ms";

    if (benchmarkHistory.length === 0) {
      benchmarkTableBody.innerHTML = `
        <tr>
          <td colspan="4" class="py-6 px-3 text-center text-slate-500 font-sans">
            Belum ada data pengujian. Tekan tombol Hitung atau Benchmark Otomatis.
          </td>
        </tr>`;
      return;
    }

    benchmarkTableBody.innerHTML = benchmarkHistory.map((row) => {
      const iterText = row.iterMs !== null ? `${formatTime(row.iterMs, unit)} ${unitLabel}` : "-";
      const recText = row.recMs !== null
        ? `${formatTime(row.recMs, unit)} ${unitLabel}`
        : `<span class="text-rose-400">Stack Overflow</span>`;

      let note = "-";
      if (row.recMs === null) {
        note = `<span class="text-rose-300">Rekursif Gagal</span>`;
      } else if (row.iterMs > 0) {
        const diff = ((row.recMs - row.iterMs) / row.iterMs) * 100;
        note = diff >= 0
          ? `<span class="text-emerald-300">Iteratif ${diff.toFixed(0)}% lebih cepat</span>`
          : `<span class="text-amber-300">Rekursif ${Math.abs(diff).toFixed(0)}% lebih cepat</span>`;
      }

      return `
        <tr class="hover:bg-slate-900/70">
          <td class="py-2 px-3 font-semibold text-white">${row.n}</td>
          <td class="py-2 px-3 text-emerald-300">${iterText}</td>
          <td class="py-2 px-3 text-amber-300">${recText}</td>
          <td class="py-2 px-3 font-sans text-[11px]">${note}</td>
        </tr>`;
    }).join("");
  }

  function renderBenchmarkChart() {
    const ctx = el("benchmarkChart").getContext("2d");
    const unit = unitSelect.value;
    const multiplier = unit === "us" ? 1000 : 1;
    const unitLabel = unit === "us" ? "µs" : "ms";

    const labels = benchmarkHistory.map((d) => `n=${d.n}`);
    const iterData = benchmarkHistory.map((d) => (d.iterMs !== null ? d.iterMs * multiplier : null));
    const recData = benchmarkHistory.map((d) => (d.recMs !== null ? d.recMs * multiplier : null));

    if (chartInstance) {
      chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: `Faktorial Iteratif (${unitLabel})`,
            data: iterData,
            borderColor: "#10b981",
            backgroundColor: "rgba(16, 185, 129, 0.15)",
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.25,
            fill: true
          },
          {
            label: `Faktorial Rekursif (${unitLabel})`,
            data: recData,
            borderColor: "#f59e0b",
            backgroundColor: "rgba(245, 158, 11, 0.12)",
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.25,
            spanGaps: false,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "index",
          intersect: false
        },
        plugins: {
          legend: {
            labels: {
              color: "#cbd5e1",
              font: { family: "ui-sans-serif, system-ui, sans-serif", size: 12 }
            }
          },
          tooltip: {
            backgroundColor: "rgba(2, 6, 23, 0.95)",
            titleColor: "#f8fafc",
            bodyColor: "#e2e8f0",
            borderColor: "rgba(16, 185, 129, 0.35)",
            borderWidth: 1,
            callbacks: {
              label: function (context) {
                const val = context.parsed.y;
                if (val === null) return `${context.dataset.label}: Stack Overflow`;
                return `${context.dataset.label}: ${val < 10 ? val.toFixed(3) : val.toFixed(2)} ${unitLabel}`;
              }
            }
          }
        },
        scales: {
          x: {
            ticks: { color: "#94a3b8", font: { size: 11 } },
            grid: { color: "rgba(148, 163, 184, 0.08)" }
          },
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: `Rata-rata Waktu Eksekusi (${unitLabel})`,
              color: "#94a3b8",
              font: { size: 11 }
            },
            ticks: { color: "#94a3b8", font: { size: 11 } },
            grid: { color: "rgba(148, 163, 184, 0.08)" }
          }
        }
      }
    });
  }

  // --- Event Listeners ---
  nSlider.addEventListener("input", () => {
    selectedPlayerKeys.clear();
    nInput.value = nSlider.value;
    renderPlayersTable();
    runSingleComparison();
  });

  nInput.addEventListener("change", () => {
    selectedPlayerKeys.clear();
    renderPlayersTable();
    runSingleComparison();
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedPlayerKeys.clear();
      const val = parseInt(btn.getAttribute("data-preset"), 10);
      nInput.value = val;
      nSlider.value = Math.min(val, parseInt(nSlider.max, 10) || 48);
      renderPlayersTable();
      runSingleComparison();
    });
  });

  runSingleBtn.addEventListener("click", () => {
    renderPlayersTable();
    runSingleComparison();
  });

  runAutoBenchmarkBtn.addEventListener("click", runAutoBenchmark);
  chartAutoBenchmarkBtn.addEventListener("click", runAutoBenchmark);

  unitSelect.addEventListener("change", () => {
    runSingleComparison();
  });

  toggleFullDigitsBtn.addEventListener("click", () => {
    showFullDigits = !showFullDigits;
    const n = getClampN();
    renderFactorialValue(n, BigInt(lastFactorialStr));
  });

  searchPlayerInput.addEventListener("input", () => {
    applyPlayerFilters();
    runSingleComparison();
  });

  clubFilter.addEventListener("change", () => {
    applyPlayerFilters();
    runSingleComparison();
  });

  countryFilter.addEventListener("change", () => {
    applyPlayerFilters();
    runSingleComparison();
  });

  selectTopPenBtn.addEventListener("click", () => {
    allPlayers.sort((a, b) => b.penalties - a.penalties || b.overall - a.overall);
    applyPlayerFilters();
    runSingleComparison();
  });

  clearSelectionBtn.addEventListener("click", () => {
    selectedPlayerKeys.clear();
    searchPlayerInput.value = "";
    clubFilter.value = "ALL";
    countryFilter.value = "ALL";
    applyPlayerFilters();
    runSingleComparison();
  });

  playersTableBody.addEventListener("click", (e) => {
    const row = e.target.closest(".player-row");
    if (!row) return;
    const key = row.getAttribute("data-key");
    if (!key) return;

    if (e.target.type !== "checkbox") {
      if (selectedPlayerKeys.has(key)) {
        selectedPlayerKeys.delete(key);
      } else {
        selectedPlayerKeys.add(key);
      }
    } else {
      if (e.target.checked) {
        selectedPlayerKeys.add(key);
      } else {
        selectedPlayerKeys.delete(key);
      }
    }

    if (selectedPlayerKeys.size > 0) {
      nInput.value = selectedPlayerKeys.size;
      nSlider.value = Math.min(selectedPlayerKeys.size, parseInt(nSlider.max, 10) || 48);
    }

    renderPlayersTable();
    runSingleComparison();
  });

  permSearchInput.addEventListener("input", () => {
    const n = getClampN();
    renderSimulation(n, BigInt(lastFactorialStr));
  });

  clearBenchTableBtn.addEventListener("click", () => {
    benchmarkHistory = [];
    benchmarkOverflowNote.textContent = "";
    renderBenchmarkTable();
    renderBenchmarkChart();
  });

  // CSV Upload & Download Sample
  csvFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = parsePlayersCsv(evt.target.result);
        allPlayers = parsed;
        selectedPlayerKeys.clear();
        searchPlayerInput.value = "";
        populateFilterDropdowns();
        clubFilter.value = "ALL";
        countryFilter.value = "ALL";
        applyPlayerFilters();
        runSingleComparison();

        csvFileName.textContent = file.name;
        csvStatus.textContent = `Berhasil memuat ${parsed.length} pemain dari ${file.name}.`;
        csvStatus.className = "text-[11px] text-emerald-400";
      } catch (err) {
        csvStatus.textContent = `Gagal membaca CSV: ${err.message}`;
        csvStatus.className = "text-[11px] text-rose-400";
      }
    };
    reader.readAsText(file);
  });

  downloadSampleCsvBtn.addEventListener("click", () => {
    const csv = buildSampleCsv();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fifa_players_sample.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  resetDatasetBtn.addEventListener("click", () => {
    allPlayers = [...DEFAULT_PLAYERS];
    selectedPlayerKeys.clear();
    searchPlayerInput.value = "";
    populateFilterDropdowns();
    clubFilter.value = "ALL";
    countryFilter.value = "ALL";
    csvFileInput.value = "";
    csvFileName.textContent = "Unggah file CSV FIFA Players (opsional)...";
    csvStatus.textContent = "Dataset dikembalikan ke 48 pemain bawaan FIFA.";
    csvStatus.className = "text-[11px] text-slate-400";
    applyPlayerFilters();
    runSingleComparison();
  });

  // --- Initial Boot ---
  populateFilterDropdowns();
  applyPlayerFilters();
  runSingleComparison();
  runAutoBenchmark();
})();
