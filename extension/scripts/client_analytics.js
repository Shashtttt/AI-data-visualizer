/**
 * AetherBI Client Analytics Engine v2.0
 * Full in-browser BI suite:
 * - Schema & Statistical Profiling
 * - Pearson Correlation Matrix
 * - Interactive Pivot Table Builder
 * - Z-Score Anomaly Detection
 * - Linear Regression Forecasting
 * - 10+ Chart.js Archetypes, Group-By Series, Aggregations & Multi-Canvas Dashboard
 * - Standalone HTML Report Export
 */

const ClientAnalytics = (() => {

  const PALETTES = {
    cosmic: {
      bg: ["rgba(99, 102, 241, 0.85)", "rgba(6, 182, 212, 0.85)", "rgba(236, 72, 153, 0.85)", "rgba(16, 185, 129, 0.85)", "rgba(245, 158, 11, 0.85)", "rgba(139, 92, 246, 0.85)", "rgba(239, 68, 68, 0.85)", "rgba(59, 130, 246, 0.85)"],
      border: ["#6366f1", "#06b6d4", "#ec4899", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#3b82f6"]
    },
    ocean: {
      bg: ["rgba(6, 182, 212, 0.85)", "rgba(14, 165, 233, 0.85)", "rgba(59, 130, 246, 0.85)", "rgba(20, 184, 166, 0.85)", "rgba(99, 102, 241, 0.85)", "rgba(56, 189, 248, 0.85)"],
      border: ["#06b6d4", "#0ea5e9", "#3b82f6", "#14b8a6", "#6366f1", "#38bdf8"]
    },
    emerald: {
      bg: ["rgba(16, 185, 129, 0.85)", "rgba(52, 211, 153, 0.85)", "rgba(20, 184, 166, 0.85)", "rgba(132, 204, 22, 0.85)", "rgba(6, 182, 212, 0.85)", "rgba(34, 197, 94, 0.85)"],
      border: ["#10b981", "#34d399", "#14b8a6", "#84cc16", "#06b6d4", "#22c55e"]
    },
    sunset: {
      bg: ["rgba(244, 63, 94, 0.85)", "rgba(249, 115, 22, 0.85)", "rgba(245, 158, 11, 0.85)", "rgba(236, 72, 153, 0.85)", "rgba(168, 85, 247, 0.85)", "rgba(234, 179, 8, 0.85)"],
      border: ["#f43f5e", "#f97316", "#f59e0b", "#ec4899", "#a855f7", "#eab308"]
    }
  };

  const chartInstances = new Map();

  function getChartThemeColors() {
    const isLight = typeof document !== "undefined" && document.body && document.body.getAttribute("data-theme") === "light";
    return isLight ? {
      legend: "#334155",
      title: "#0f172a",
      ticks: "#475569",
      grid: "rgba(15, 23, 42, 0.08)",
      tooltipBg: "rgba(15, 36, 71, 0.96)",
      tooltipTitle: "#ffffff",
      tooltipBody: "#e2e8f0",
      tooltipBorder: "#93c5fd"
    } : {
      legend: "#cbd5e1",
      title: "#f8fafc",
      ticks: "#94a3b8",
      grid: "rgba(255, 255, 255, 0.06)",
      tooltipBg: "rgba(15, 23, 42, 0.95)",
      tooltipTitle: "#f8fafc",
      tooltipBody: "#cbd5e1",
      tooltipBorder: "rgba(99, 102, 241, 0.4)"
    };
  }

  function parseNumeric(val) {
    if (val === null || val === undefined) return NaN;
    const str = String(val).trim();
    if (!str) return NaN;
    const clean = str.replace(/[$,€£\s%]/g, "").replace(/,/g, "");
    if (!clean) return NaN;
    const n = Number(clean);
    return isNaN(n) ? NaN : n;
  }

  function roundNumber(num) {
    if (typeof num !== "number" || isNaN(num)) return 0;
    return Math.abs(num) >= 100 ? Math.round(num * 10) / 10 : Math.round(num * 100) / 100;
  }

  function profileDataset(columns, rows) {
    if (!columns || columns.length === 0 || !rows) return null;

    const rowCount = rows.length;
    const colCount = columns.length;
    let totalMissing = 0;

    const columnProfiles = columns.map((colName, colIdx) => {
      const rawValues = rows.map((r) => r[colIdx]);
      let missingCount = 0;
      const validValues = [];
      const numericValues = [];

      rawValues.forEach((val) => {
        if (val === null || val === undefined || String(val).trim() === "" || String(val).toLowerCase() === "null" || String(val).toLowerCase() === "nan") {
          missingCount++;
        } else {
          validValues.push(val);
          const num = parseNumeric(val);
          if (!isNaN(num)) numericValues.push(num);
        }
      });

      totalMissing += missingCount;
      const isNumeric = validValues.length > 0 && (numericValues.length / validValues.length) >= 0.75;

      let isDate = false;
      if (!isNumeric && validValues.length > 0) {
        const sampleSlice = validValues.slice(0, 10);
        const sampleDateCount = sampleSlice.filter((v) => !isNaN(Date.parse(v)) && /[\/\-]|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(String(v))).length;
        if (sampleDateCount >= Math.max(3, Math.floor(sampleSlice.length * 0.7))) isDate = true;
      }

      const type = isNumeric ? "Numeric" : (isDate ? "Date" : "Categorical");
      let stats = {
        count: validValues.length,
        missing: missingCount,
        missingPct: Math.round((missingCount / Math.max(1, rowCount)) * 100)
      };

      if (isNumeric && numericValues.length > 0) {
        const sorted = [...numericValues].sort((a, b) => a - b);
        const sum = numericValues.reduce((acc, v) => acc + v, 0);
        const mean = sum / numericValues.length;
        const min = sorted[0];
        const max = sorted[sorted.length - 1];
        const median = sorted[Math.floor(sorted.length / 2)];
        const variance = numericValues.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / numericValues.length;
        const stdDev = Math.sqrt(variance);

        stats = {
          ...stats,
          min: roundNumber(min),
          max: roundNumber(max),
          mean: roundNumber(mean),
          median: roundNumber(median),
          stdDev: roundNumber(stdDev),
          sum: roundNumber(sum)
        };
      } else {
        const freqMap = {};
        validValues.forEach((v) => {
          const key = String(v).slice(0, 40);
          freqMap[key] = (freqMap[key] || 0) + 1;
        });
        const sortedFreq = Object.entries(freqMap).sort((a, b) => b[1] - a[1]);
        stats = {
          ...stats,
          uniqueCount: Object.keys(freqMap).length,
          topCategory: sortedFreq[0] ? sortedFreq[0][0] : "N/A",
          topCount: sortedFreq[0] ? sortedFreq[0][1] : 0,
          frequencies: sortedFreq.slice(0, 10)
        };
      }

      return { name: colName, index: colIdx, type, stats, sample: validValues.slice(0, 5) };
    });

    const numericCols = columnProfiles.filter((c) => c.type === "Numeric");
    const categoricalCols = columnProfiles.filter((c) => c.type === "Categorical" || c.type === "Date");
    const overallHealth = Math.max(0, 100 - Math.round((totalMissing / Math.max(1, rowCount * colCount)) * 100));

    return {
      rowCount,
      colCount,
      totalCells: rowCount * colCount,
      totalMissing,
      overallHealth,
      columns: columnProfiles,
      numericCols,
      categoricalCols
    };
  }

  function generateAutoInsights(profile) {
    if (!profile) return [];
    const insights = [];

    insights.push({
      type: "structure",
      icon: "📊",
      title: "Dataset Composition",
      text: `${profile.rowCount.toLocaleString()} rows × ${profile.colCount} columns (${profile.numericCols.length} numeric metrics, ${profile.categoricalCols.length} categorical/date dimensions).`
    });

    insights.push({
      type: "quality",
      icon: profile.totalMissing === 0 ? "✨" : "⚠️",
      title: profile.totalMissing === 0 ? "100% Data Completeness" : "Missing Values Detected",
      text: profile.totalMissing === 0
        ? "Zero empty cells found. Dataset is clean and analysis-ready."
        : `${profile.totalMissing.toLocaleString()} empty cells (${100 - profile.overallHealth}% sparsity). Use the Data Cleaner tab to impute.`
    });

    if (profile.numericCols.length > 0) {
      const topNum = profile.numericCols[0];
      insights.push({
        type: "metric",
        icon: "📈",
        title: `Key Metric: ${topNum.name}`,
        text: `Mean ${topNum.stats.mean.toLocaleString()} | Median ${topNum.stats.median.toLocaleString()} | Range ${topNum.stats.min.toLocaleString()} – ${topNum.stats.max.toLocaleString()}.`
      });
    }

    if (profile.categoricalCols.length > 0) {
      const topCat = profile.categoricalCols[0];
      if (topCat.stats.topCategory) {
        const pct = Math.round((topCat.stats.topCount / Math.max(1, profile.rowCount)) * 100);
        insights.push({
          type: "dimension",
          icon: "🎯",
          title: `Top Category in ${topCat.name}`,
          text: `"${topCat.stats.topCategory}" leads with ${pct}% share across ${topCat.stats.uniqueCount} unique values.`
        });
      }
    }

    return insights;
  }

  function recommendCharts(profile) {
    if (!profile) return [];
    const recs = [];
    const numCols = profile.numericCols;
    const catCols = profile.categoricalCols;

    if (catCols.length > 0 && numCols.length > 0) {
      recs.push({ type: "bar", title: `${numCols[0].name} by ${catCols[0].name}`, xCol: catCols[0].name, yCol: numCols[0].name });
    }
    const dateCol = catCols.find((c) => c.type === "Date") || catCols[0];
    if (dateCol && numCols.length > 0) {
      recs.push({ type: "line", title: `${numCols[0].name} Trend`, xCol: dateCol.name, yCol: numCols[0].name });
    }
    const lowCardCat = catCols.find((c) => c.stats.uniqueCount >= 2 && c.stats.uniqueCount <= 8);
    if (lowCardCat) {
      recs.push({ type: "doughnut", title: `${lowCardCat.name} Share`, xCol: lowCardCat.name, yCol: numCols[0]?.name || "count" });
    }
    if (numCols.length >= 2) {
      recs.push({ type: "scatter", title: `${numCols[0].name} vs ${numCols[1].name}`, xCol: numCols[0].name, yCol: numCols[1].name });
    }
    return recs;
  }

  /**
   * Pearson Correlation Matrix across numeric columns
   */
  function computeCorrelationMatrix(profile, rows) {
    if (!profile || profile.numericCols.length < 2) return null;
    const cols = profile.numericCols.slice(0, 8); // cap at 8 for clean readability
    const matrix = [];

    const colVectors = cols.map((c) => rows.map((r) => parseNumeric(r[c.index])));

    for (let i = 0; i < cols.length; i++) {
      const row = [];
      for (let j = 0; j < cols.length; j++) {
        if (i === j) {
          row.push(1.0);
          continue;
        }
        const pairs = [];
        for (let k = 0; k < rows.length; k++) {
          const a = colVectors[i][k];
          const b = colVectors[j][k];
          if (!isNaN(a) && !isNaN(b)) pairs.push([a, b]);
        }
        if (pairs.length < 3) {
          row.push(0);
          continue;
        }
        const meanA = pairs.reduce((s, p) => s + p[0], 0) / pairs.length;
        const meanB = pairs.reduce((s, p) => s + p[1], 0) / pairs.length;
        let num = 0, denA = 0, denB = 0;
        pairs.forEach(([a, b]) => {
          const da = a - meanA;
          const db = b - meanB;
          num += da * db;
          denA += da * da;
          denB += db * db;
        });
        const denom = Math.sqrt(denA * denB);
        const r = denom === 0 ? 0 : Math.round((num / denom) * 100) / 100;
        row.push(r);
      }
      matrix.push(row);
    }

    // Extract strongest non-trivial pairs
    const strongPairs = [];
    for (let i = 0; i < cols.length; i++) {
      for (let j = i + 1; j < cols.length; j++) {
        const r = matrix[i][j];
        if (Math.abs(r) >= 0.45) {
          strongPairs.push({ colA: cols[i].name, colB: cols[j].name, r });
        }
      }
    }
    strongPairs.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

    return { columns: cols.map((c) => c.name), matrix, strongPairs };
  }

  /**
   * Interactive Pivot Table Matrix Builder
   */
  function buildPivotTable(columns, rows, rowDim, colDim, valCol, agg = "sum") {
    const rIdx = columns.indexOf(rowDim);
    const cIdx = colDim && colDim !== "__NONE__" ? columns.indexOf(colDim) : -1;
    const vIdx = valCol && valCol !== "count" ? columns.indexOf(valCol) : -1;
    if (rIdx === -1) return null;

    const rowKeysSet = new Set();
    const colKeysSet = new Set();
    const buckets = {}; // `${rKey}||${cKey}` -> [values]

    rows.forEach((r) => {
      const rk = String(r[rIdx] ?? "N/A").slice(0, 30) || "N/A";
      const ck = cIdx !== -1 ? (String(r[cIdx] ?? "N/A").slice(0, 25) || "N/A") : (valCol === "count" ? "Count" : valCol);
      rowKeysSet.add(rk);
      colKeysSet.add(ck);
      const bKey = `${rk}||${ck}`;
      if (!buckets[bKey]) buckets[bKey] = [];
      if (vIdx === -1) {
        buckets[bKey].push(1);
      } else {
        const num = parseNumeric(r[vIdx]);
        if (!isNaN(num)) buckets[bKey].push(num);
      }
    });

    const rowKeys = Array.from(rowKeysSet).slice(0, 20);
    const colKeys = Array.from(colKeysSet).slice(0, 12);

    const calcAgg = (arr) => {
      if (!arr || arr.length === 0) return 0;
      if (agg === "count" || vIdx === -1) return arr.length;
      if (agg === "sum") return roundNumber(arr.reduce((a, b) => a + b, 0));
      if (agg === "avg") return roundNumber(arr.reduce((a, b) => a + b, 0) / arr.length);
      if (agg === "min") return roundNumber(Math.min(...arr));
      if (agg === "max") return roundNumber(Math.max(...arr));
      return 0;
    };

    let minVal = Infinity;
    let maxVal = -Infinity;
    const matrix = rowKeys.map((rk) => {
      const cells = colKeys.map((ck) => {
        const val = calcAgg(buckets[`${rk}||${ck}`]);
        if (val < minVal) minVal = val;
        if (val > maxVal) maxVal = val;
        return val;
      });
      return { rowKey: rk, cells };
    });

    return { rowDim, colDim: cIdx !== -1 ? colDim : "Metric", colKeys, matrix, minVal, maxVal };
  }

  /**
   * Z-Score Anomaly Detection Audit
   */
  function detectAnomalies(profile, rows) {
    if (!profile || profile.numericCols.length === 0) return [];
    const anomalies = [];

    profile.numericCols.forEach((col) => {
      const std = col.stats.stdDev;
      const mean = col.stats.mean;
      if (!std || std === 0) return;

      rows.forEach((r, rowIdx) => {
        const val = parseNumeric(r[col.index]);
        if (isNaN(val)) return;
        const z = Math.abs((val - mean) / std);
        if (z >= 2.5) {
          anomalies.push({
            rowIndex: rowIdx + 1,
            column: col.name,
            value: val,
            mean,
            zScore: Math.round(z * 100) / 100,
            direction: val > mean ? "High Spike" : "Low Drop"
          });
        }
      });
    });

    anomalies.sort((a, b) => b.zScore - a.zScore);
    return anomalies.slice(0, 25);
  }

  /**
   * Linear Regression Forecast (OLS)
   */
  function computeForecast(columns, rows, xCol, yCol, steps = 5) {
    const xIdx = columns.indexOf(xCol);
    const yIdx = columns.indexOf(yCol);
    if (yIdx === -1) return null;

    const labels = [];
    const yVals = [];
    rows.forEach((r, idx) => {
      const y = parseNumeric(r[yIdx]);
      if (!isNaN(y)) {
        labels.push(xIdx !== -1 ? String(r[xIdx] ?? `#${idx + 1}`).slice(0, 20) : `#${idx + 1}`);
        yVals.push(y);
      }
    });

    if (yVals.length < 3) return null;

    // Fit OLS y = m*t + b over index t = 0..n-1
    const n = yVals.length;
    const tMean = (n - 1) / 2;
    const yMean = yVals.reduce((a, b) => a + b, 0) / n;
    let num = 0, den = 0;
    for (let t = 0; t < n; t++) {
      num += (t - tMean) * (yVals[t] - yMean);
      den += (t - tMean) * (t - tMean);
    }
    const slope = den === 0 ? 0 : num / den;
    const intercept = yMean - slope * tMean;

    // Compute R^2
    let ssRes = 0, ssTot = 0;
    const trendHistory = [];
    for (let t = 0; t < n; t++) {
      const pred = slope * t + intercept;
      trendHistory.push(roundNumber(pred));
      ssRes += Math.pow(yVals[t] - pred, 2);
      ssTot += Math.pow(yVals[t] - yMean, 2);
    }
    const r2 = ssTot === 0 ? 1 : Math.max(0, Math.round((1 - ssRes / ssTot) * 1000) / 1000);

    const forecastLabels = [];
    const forecastValues = [];
    for (let s = 1; s <= steps; s++) {
      forecastLabels.push(`Forecast +${s}`);
      forecastValues.push(roundNumber(slope * (n - 1 + s) + intercept));
    }

    return {
      labels,
      actuals: yVals,
      trendHistory,
      forecastLabels,
      forecastValues,
      slope: roundNumber(slope),
      r2,
      direction: slope > 0.01 ? "Upward Growth" : (slope < -0.01 ? "Downward Decline" : "Flat / Stable")
    };
  }

  /**
   * Aggregate helper for Charting
   */
  function aggregateValues(arr, agg) {
    if (!arr || arr.length === 0) return 0;
    if (agg === "count") return arr.length;
    if (agg === "sum") return roundNumber(arr.reduce((a, b) => a + b, 0));
    if (agg === "avg") return roundNumber(arr.reduce((a, b) => a + b, 0) / arr.length);
    if (agg === "min") return roundNumber(Math.min(...arr));
    if (agg === "max") return roundNumber(Math.max(...arr));
    return 0;
  }

  /**
   * Render Chart.js onto any Canvas Element (supports multi-chart instances)
   */
  function renderChart(canvasEl, config, columns, rows) {
    if (!canvasEl || !window.Chart) return null;

    const canvasId = canvasEl.id || "default_chart";
    if (chartInstances.has(canvasId)) {
      chartInstances.get(canvasId).destroy();
      chartInstances.delete(canvasId);
    }

    const {
      type = "bar",
      xCol,
      yCol = "count",
      groupCol = "__NONE__",
      agg = "sum",
      palette = "cosmic",
      showGrid = true,
      showLegend = true,
      title = ""
    } = config;

    const pal = PALETTES[palette] || PALETTES.cosmic;
    const xIdx = columns.indexOf(xCol);
    const yIdx = yCol !== "count" ? columns.indexOf(yCol) : -1;
    const gIdx = groupCol && groupCol !== "__NONE__" ? columns.indexOf(groupCol) : -1;

    if (xIdx === -1) return null;

    let chartJsType = type;
    let indexAxis = "x";
    let fillArea = false;

    if (type === "horizontalBar") {
      chartJsType = "bar";
      indexAxis = "y";
    } else if (type === "area") {
      chartJsType = "line";
      fillArea = true;
    }

    let labels = [];
    let datasets = [];

    if (type === "scatter" && yIdx !== -1) {
      const points = [];
      rows.slice(0, 350).forEach((r) => {
        const xv = parseNumeric(r[xIdx]);
        const yv = parseNumeric(r[yIdx]);
        if (!isNaN(xv) && !isNaN(yv)) points.push({ x: xv, y: yv });
      });
      datasets = [{
        label: `${yCol} vs ${xCol}`,
        data: points,
        backgroundColor: pal.bg[1],
        borderColor: pal.border[1],
        pointRadius: 5
      }];
    } else if (gIdx !== -1) {
      // Multi-series grouped chart
      const xSet = new Set();
      const gSet = new Set();
      const grouped = {}; // `${g}||${x}` -> [nums]
      rows.forEach((r) => {
        const xv = String(r[xIdx] ?? "N/A").slice(0, 22) || "N/A";
        const gv = String(r[gIdx] ?? "N/A").slice(0, 20) || "N/A";
        xSet.add(xv);
        gSet.add(gv);
        const k = `${gv}||${xv}`;
        if (!grouped[k]) grouped[k] = [];
        if (yIdx === -1) grouped[k].push(1);
        else {
          const num = parseNumeric(r[yIdx]);
          if (!isNaN(num)) grouped[k].push(num);
        }
      });
      labels = Array.from(xSet).slice(0, 14);
      const groups = Array.from(gSet).slice(0, 6);
      datasets = groups.map((g, gi) => ({
        label: g,
        data: labels.map((lx) => aggregateValues(grouped[`${g}||${lx}`], yIdx === -1 ? "count" : agg)),
        backgroundColor: pal.bg[gi % pal.bg.length],
        borderColor: pal.border[gi % pal.border.length],
        borderWidth: 1.5,
        fill: fillArea,
        tension: 0.35
      }));
    } else {
      // Single-series aggregation
      const buckets = {};
      rows.forEach((r) => {
        const xv = String(r[xIdx] ?? "N/A").slice(0, 25) || "N/A";
        if (!buckets[xv]) buckets[xv] = [];
        if (yIdx === -1) buckets[xv].push(1);
        else {
          const num = parseNumeric(r[yIdx]);
          if (!isNaN(num)) buckets[xv].push(num);
        }
      });
      const aggregated = Object.entries(buckets).map(([k, arr]) => [k, aggregateValues(arr, yIdx === -1 ? "count" : agg)]);
      if (type !== "line" && type !== "area") {
        aggregated.sort((a, b) => b[1] - a[1]);
      }
      const top = aggregated.slice(0, 16);
      labels = top.map((t) => t[0]);
      const dataVals = top.map((t) => t[1]);

      const isCircular = ["pie", "doughnut", "polarArea"].includes(chartJsType);
      datasets = [{
        label: yIdx === -1 ? `Count of ${xCol}` : `${agg.toUpperCase()}(${yCol})`,
        data: dataVals,
        backgroundColor: isCircular ? pal.bg : (fillArea ? pal.bg[0].replace("0.85", "0.25") : pal.bg[0]),
        borderColor: isCircular ? pal.border : pal.border[0],
        borderWidth: 1.5,
        fill: fillArea,
        tension: 0.35
      }];
    }

    const tc = getChartThemeColors();
    const isCircularOrRadar = ["pie", "doughnut", "polarArea", "radar"].includes(chartJsType);
    const chart = new window.Chart(canvasEl, {
      type: chartJsType,
      data: {
        labels: chartJsType === "scatter" ? [] : labels,
        datasets
      },
      options: {
        indexAxis,
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: showLegend && (isCircularOrRadar || gIdx !== -1),
            position: "bottom",
            labels: { color: tc.legend, font: { size: 10.5 } }
          },
          title: {
            display: !!title,
            text: title,
            color: tc.title,
            font: { size: 12.5, weight: "600" }
          },
          tooltip: {
            backgroundColor: tc.tooltipBg,
            titleColor: tc.tooltipTitle,
            bodyColor: tc.tooltipBody,
            borderColor: tc.tooltipBorder,
            borderWidth: 1
          }
        },
        scales: isCircularOrRadar ? (chartJsType === "radar" ? {
          r: {
            grid: { color: tc.grid },
            pointLabels: { color: tc.legend, font: { size: 10 } },
            ticks: { display: false }
          }
        } : {}) : {
          x: {
            grid: { display: showGrid, color: tc.grid },
            ticks: { color: tc.ticks, font: { size: 10 } }
          },
          y: {
            grid: { display: showGrid, color: tc.grid },
            ticks: { color: tc.ticks, font: { size: 10 } }
          }
        }
      }
    });

    chartInstances.set(canvasId, chart);
    return chart;
  }

  /**
   * Render Linear Forecast Chart
   */
  function renderForecastChart(canvasEl, forecastData, yCol) {
    if (!canvasEl || !window.Chart || !forecastData) return null;
    const canvasId = canvasEl.id || "forecast_chart";
    if (chartInstances.has(canvasId)) {
      chartInstances.get(canvasId).destroy();
      chartInstances.delete(canvasId);
    }

    const allLabels = [...forecastData.labels, ...forecastData.forecastLabels];
    const actualPadded = [...forecastData.actuals, ...forecastData.forecastLabels.map(() => null)];
    const forecastPadded = [...forecastData.trendHistory.map((v, i) => i === forecastData.trendHistory.length - 1 ? v : null), ...forecastData.forecastValues];

    const chart = new window.Chart(canvasEl, {
      type: "line",
      data: {
        labels: allLabels,
        datasets: [
          {
            label: `Actual (${yCol})`,
            data: actualPadded,
            borderColor: "#06b6d4",
            backgroundColor: "rgba(6, 182, 212, 0.15)",
            fill: true,
            tension: 0.3,
            pointRadius: 3
          },
          {
            label: "Linear Trend",
            data: forecastData.trendHistory,
            borderColor: "rgba(148, 163, 184, 0.6)",
            borderDash: [4, 4],
            pointRadius: 0,
            fill: false
          },
          {
            label: "Extrapolated Forecast",
            data: forecastPadded,
            borderColor: "#ec4899",
            backgroundColor: "rgba(236, 72, 153, 0.2)",
            borderDash: [5, 3],
            pointRadius: 4,
            pointBackgroundColor: "#ec4899",
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: getChartThemeColors().legend, font: { size: 10 } } }
        },
        scales: {
          x: { grid: { color: getChartThemeColors().grid }, ticks: { color: getChartThemeColors().ticks, font: { size: 9.5 } } },
          y: { grid: { color: getChartThemeColors().grid }, ticks: { color: getChartThemeColors().ticks, font: { size: 9.5 } } }
        }
      }
    });

    chartInstances.set(canvasId, chart);
    return chart;
  }

  function exportCanvasAsPng(canvasEl, filename = "aetherbi_chart.png") {
    if (!canvasEl) return;
    const url = canvasEl.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.endsWith(".png") ? filename : `${filename}.png`;
    a.click();
  }

  function exportCsv(columns, rows, filename = "aetherbi_export.csv") {
    const escapeCsv = (val) => {
      const s = String(val ?? "").replace(/"/g, '""');
      return /[",\n\r]/.test(s) ? `"${s}"` : s;
    };
    const csvContent = [
      columns.map(escapeCsv).join(","),
      ...rows.map((r) => r.map(escapeCsv).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportDashboardHtml(datasetTitle, profile, pinnedCharts, narrativeHtml = "") {
    const chartImagesHtml = pinnedCharts.map((pc) => {
      const canvasEl = document.getElementById(pc.canvasId);
      const imgSrc = canvasEl ? canvasEl.toDataURL("image/png") : "";
      return `
        <div class="card">
          <h3>${pc.config.title || `${pc.config.yCol} by ${pc.config.xCol}`}</h3>
          <p class="meta">${pc.config.type.toUpperCase()} • ${pc.config.agg.toUpperCase()}</p>
          ${imgSrc ? `<img src="${imgSrc}" style="width:100%; border-radius:8px;" />` : ""}
        </div>`;
    }).join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>AetherBI Executive Report - ${datasetTitle}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 32px; }
  .header { border-bottom: 1px solid #334155; padding-bottom: 16px; margin-bottom: 24px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
  .kpi { background: #1e293b; padding: 16px; border-radius: 10px; border: 1px solid #334155; }
  .kpi span { display: block; font-size: 12px; color: #94a3b8; }
  .kpi strong { font-size: 24px; color: #38bdf8; }
  .narrative { background: #1e293b; padding: 20px; border-radius: 10px; border-left: 4px solid #6366f1; margin-bottom: 24px; line-height: 1.6; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 20px; }
  .card { background: #1e293b; padding: 18px; border-radius: 12px; border: 1px solid #334155; }
  .meta { color: #94a3b8; font-size: 12px; margin-top: -8px; margin-bottom: 12px; }
</style>
</head>
<body>
  <div class="header">
    <h1>AetherBI Executive Report: ${datasetTitle}</h1>
    <p style="color:#94a3b8;">Generated on ${new Date().toLocaleString()}</p>
  </div>
  <div class="kpis">
    <div class="kpi"><span>Total Rows</span><strong>${profile.rowCount.toLocaleString()}</strong></div>
    <div class="kpi"><span>Attributes</span><strong>${profile.colCount}</strong></div>
    <div class="kpi"><span>Data Health</span><strong>${profile.overallHealth}%</strong></div>
    <div class="kpi"><span>Pinned Visuals</span><strong>${pinnedCharts.length}</strong></div>
  </div>
  ${narrativeHtml ? `<div class="narrative"><h3>AI Executive Briefing</h3><div>${narrativeHtml}</div></div>` : ""}
  <div class="grid">${chartImagesHtml}</div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AetherBI_Report_${datasetTitle.replace(/[^a-zA-Z0-9]/g, "_")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Render Color-Coded K-Means Cluster Scatter Plot
   */
  function renderClusterScatterChart(canvasEl, kmeansResult, xFeature, yFeature) {
    if (!canvasEl || !window.Chart || !kmeansResult) return null;
    const canvasId = canvasEl.id || "cluster_chart";
    if (chartInstances.has(canvasId)) {
      chartInstances.get(canvasId).destroy();
      chartInstances.delete(canvasId);
    }

    const xIdx = kmeansResult.features.indexOf(xFeature);
    const yIdx = kmeansResult.features.indexOf(yFeature);
    if (xIdx === -1 || yIdx === -1) return null;

    const pal = PALETTES.cosmic;
    const datasets = [];
    for (let c = 0; c < kmeansResult.k; c++) {
      const pts = [];
      kmeansResult.points.forEach((pt, i) => {
        if (kmeansResult.assignments[i] === c) {
          pts.push({ x: pt.raw[xIdx], y: pt.raw[yIdx] });
        }
      });
      datasets.push({
        label: `Cluster ${c + 1} (${pts.length})`,
        data: pts.slice(0, 300),
        backgroundColor: pal.bg[c % pal.bg.length],
        borderColor: pal.border[c % pal.border.length],
        pointRadius: 5
      });
    }

    const tc = getChartThemeColors();
    const chart = new window.Chart(canvasEl, {
      type: "scatter",
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom", labels: { color: tc.legend, font: { size: 10 } } },
          title: { display: true, text: `K-Means Clusters: ${yFeature} vs ${xFeature}`, color: tc.title, font: { size: 12 } }
        },
        scales: {
          x: { title: { display: true, text: xFeature, color: tc.ticks }, grid: { color: tc.grid }, ticks: { color: tc.ticks, font: { size: 9.5 } } },
          y: { title: { display: true, text: yFeature, color: tc.ticks }, grid: { color: tc.grid }, ticks: { color: tc.ticks, font: { size: 9.5 } } }
        }
      }
    });

    chartInstances.set(canvasId, chart);
    return chart;
  }

  return {
    profileDataset,
    generateAutoInsights,
    recommendCharts,
    computeCorrelationMatrix,
    buildPivotTable,
    detectAnomalies,
    computeForecast,
    renderChart,
    renderForecastChart,
    renderClusterScatterChart,
    exportCanvasAsPng,
    exportCsv,
    exportDashboardHtml
  };
})();
