/**
 * AetherBI Extension Studio Controller v2.0
 * Full Website Feature Parity inside Chrome Extension (Side Panel + Full-Tab Mode)
 */

document.addEventListener("DOMContentLoaded", () => {
  // ─────────────────────────────────────────────
  // Global State
  // ─────────────────────────────────────────────
  let activeTab = null;
  let serverUrl = "https://ai-data-visualizer-1.onrender.com";
  let currentDataset = null;
  let currentProfile = null;
  let currentChartType = "bar";
  let pinnedCharts = [];
  let lastAiNarrativeHtml = "";
  let lastPythonMlReport = null;
  let gridSearchQuery = "";
  let gridSortCol = -1;
  let gridSortDir = "asc";
  let gridPage = 1;
  const GRID_PAGE_SIZE = 12;
  let autoPickIdx = 0;

  // DOM Shortcuts
  const $ = (id) => document.getElementById(id);

  // Floating Non-Blocking Toast Notifications
  function showToast(message, type = "info") {
    const container = $("toast-container");
    if (!container) return;
    const icons = { success: "✓", error: "✕", info: "ℹ" };
    const el = document.createElement("div");
    el.className = `toast-item ${type}`;
    el.innerHTML = `<span>${icons[type] || "ℹ"}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s";
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  // Check Full-Tab Mode
  const isFullTab = new URLSearchParams(window.location.search).get("full") === "1";
  const btnOpenFullTab = $("btn-open-full-tab");
  if (isFullTab && btnOpenFullTab) {
    btnOpenFullTab.style.display = "none";
  } else if (btnOpenFullTab) {
    btnOpenFullTab.addEventListener("click", () => {
      chrome.tabs.create({ url: chrome.runtime.getURL("sidepanel/sidepanel.html?full=1") });
    });
  }

  // ─────────────────────────────────────────────
  // 1. Navigation & Theme Switching
  // ─────────────────────────────────────────────
  const navTabs = document.querySelectorAll(".nav-tab");
  const tabPanes = document.querySelectorAll(".tab-pane");

  function switchToTab(tabId) {
    navTabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === tabId));
    tabPanes.forEach((p) => p.classList.toggle("active", p.id === tabId));

    if (tabId === "tab-builder" && currentDataset) updateBuilderChart();
    if (tabId === "tab-report") renderPinnedDashboard();
    if (tabId === "tab-ai-ml") refreshAiWorkspaceUI();
  }

  navTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchToTab(tab.dataset.tab));
  });

  document.querySelectorAll(".btn-go-warehouse").forEach((b) => {
    b.addEventListener("click", () => switchToTab("tab-scraper"));
  });

  const btnGotoBuilder = $("btn-goto-builder");
  if (btnGotoBuilder) btnGotoBuilder.addEventListener("click", () => switchToTab("tab-builder"));

  const btnGotoAiSettings = $("btn-goto-ai-settings");
  if (btnGotoAiSettings) btnGotoAiSettings.addEventListener("click", () => switchToTab("tab-bridge"));

  // Theme Setup
  const selectUiTheme = $("select-ui-theme");
  chrome.storage.local.get(["ui_theme"], (res) => {
    const theme = res.ui_theme || "light";
    document.body.setAttribute("data-theme", theme);
    if (selectUiTheme) selectUiTheme.value = theme;
  });

  if (selectUiTheme) {
    selectUiTheme.addEventListener("change", () => {
      const theme = selectUiTheme.value;
      document.body.setAttribute("data-theme", theme);
      chrome.storage.local.set({ ui_theme: theme });
      if (currentDataset) {
        updateBuilderChart();
        renderPinnedDashboard();
      }
      showToast(`Switched theme to ${selectUiTheme.options[selectUiTheme.selectedIndex].text}.`, "info");
    });
  }

  // ─────────────────────────────────────────────
  // 2. AI Key Management
  // ─────────────────────────────────────────────
  const aiStatusPill = $("ai-status-pill");
  const aiStatusLabel = $("ai-status-label");
  const aiKeyMissingNotice = $("ai-key-missing-notice");
  const selectAiProvider = $("select-ai-provider");
  const inputApiKey = $("input-api-key");
  const btnToggleKeyVis = $("btn-toggle-key-visibility");
  const btnSaveApiKey = $("btn-save-api-key");
  const btnTestApiKey = $("btn-test-api-key");
  const keyTestFeedback = $("key-test-feedback");

  async function checkAiKeyStatus() {
    const config = await AiEngine.getStoredConfig();
    if (config.apiKey) {
      aiStatusPill.className = "pill online";
      aiStatusLabel.textContent = config.provider === "openai" ? "OpenAI Ready" : "Gemini Ready";
      inputApiKey.value = config.apiKey;
      selectAiProvider.value = config.provider;
      if (aiKeyMissingNotice) aiKeyMissingNotice.style.display = "none";
    } else {
      aiStatusPill.className = "pill";
      aiStatusLabel.textContent = "No AI Key";
      if (aiKeyMissingNotice) aiKeyMissingNotice.style.display = "flex";
    }
  }
  checkAiKeyStatus();

  btnToggleKeyVis.addEventListener("click", () => {
    inputApiKey.type = inputApiKey.type === "password" ? "text" : "password";
    btnToggleKeyVis.textContent = inputApiKey.type === "password" ? "👁" : "🔒";
  });

  btnSaveApiKey.addEventListener("click", async () => {
    await AiEngine.saveConfig(inputApiKey.value.trim(), selectAiProvider.value);
    checkAiKeyStatus();
    showStatusMsg(keyTestFeedback, "✓ API Key saved securely in local extension storage.", true);
  });

  btnTestApiKey.addEventListener("click", async () => {
    const key = inputApiKey.value.trim();
    const provider = selectAiProvider.value;
    if (!key) return showToast("Enter an API key first.", "info");
    showStatusMsg(keyTestFeedback, "Testing API key connection...", true);
    const res = await AiEngine.testApiKey(key, provider);
    if (res.valid) {
      await AiEngine.saveConfig(key, provider);
      checkAiKeyStatus();
      showStatusMsg(keyTestFeedback, `✓ Key Valid! Connected to ${res.provider}.`, true);
    } else {
      showStatusMsg(keyTestFeedback, `✗ Validation Failed: ${res.error}`, false);
    }
  });

  function showStatusMsg(el, text, isSuccess) {
    if (!el) return;
    el.style.display = "block";
    el.className = `sync-status-msg ${isSuccess ? "success" : "error"}`;
    el.textContent = text;
  }

  // ─────────────────────────────────────────────
  // 3. Warehouse, Web Scraper & Clipboard Intake
  // ─────────────────────────────────────────────
  const btnStartInspector = $("btn-start-inspector");
  const btnPasteClipboard = $("btn-paste-clipboard");
  const btnRefreshTables = $("btn-refresh-tables");
  const dropzone = $("dropzone");
  const fileInput = $("file-input");
  const scrapedTablesList = $("scraped-tables-list");
  const detectedTablesCount = $("detected-tables-count");
  const warehouseList = $("warehouse-list");
  const warehouseCount = $("warehouse-count");

  async function initActiveTab() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs && tabs.length > 0 && !tabs[0].url?.startsWith("chrome-extension://")) {
        activeTab = tabs[0];
        scanPageTables();
      } else {
        scrapedTablesList.innerHTML = `<div class="state-card"><span>Open any webpage with tables (like ChatGPT, ERP portals, or Wikipedia) or upload/paste data above.</span></div>`;
      }
    } catch (err) {
      console.warn(err);
    }
  }

  async function scanPageTables() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs && tabs.length > 0 && !tabs[0].url?.startsWith("chrome-extension://")) {
        activeTab = tabs[0];
      }
    } catch (err) {
      console.warn(err);
    }

    if (!activeTab || !activeTab.id) {
      scrapedTablesList.innerHTML = `<div class="state-card"><span>Switch to any webpage tab with tables, then click <strong>🔄 Rescan</strong>.</span></div>`;
      detectedTablesCount.textContent = "0 detected";
      return;
    }

    scrapedTablesList.innerHTML = `<div class="state-card loading"><div class="spinner"></div><span>Scanning page &amp; iframes for tables...</span></div>`;

    chrome.runtime.sendMessage({ action: "SCAN_TAB_TABLES_ALL_FRAMES", tabId: activeTab.id }, (response) => {
      if (chrome.runtime.lastError || !response) {
        scrapedTablesList.innerHTML = `<div class="state-card"><span>Could not scan this page (${escapeHtml(chrome.runtime.lastError?.message || "tab unavailable")}). Try <strong>🔄 Rescan</strong> or <strong>📋 Paste Table</strong>.</span></div>`;
        detectedTablesCount.textContent = "0 detected";
        return;
      }

      if (response.restricted) {
        scrapedTablesList.innerHTML = `<div class="state-card"><span>Browser internal pages (like <code>chrome://</code>) cannot be scanned. Switch to your portal tab or use <strong>📋 Paste Table</strong>.</span></div>`;
        detectedTablesCount.textContent = "0 detected";
        return;
      }

      const tables = response.tables || [];
      detectedTablesCount.textContent = `${tables.length} detected`;

      scrapedTablesList.innerHTML = "";
      if (response.hasCanvasSheet) {
        const notice = document.createElement("div");
        notice.className = "ai-banner-card warning";
        notice.innerHTML = `
          <div class="ai-banner-icon">📊</div>
          <div style="font-size:11px; line-height:1.4;">
            <strong>Canvas Spreadsheet Viewer Detected (e.g., ChatGPT Sheet / Google Sheets)</strong>
            <p style="margin-top:2px; color:var(--text-muted);">Canvas sheets render cells as pixels instead of HTML DOM rows, so only chat summary tables are visible to scrapers. To load all rows: click the viewer's <strong>⬇ Download</strong> icon and drop the <strong>.xlsx / .csv</strong> file above, or press <strong>Ctrl+A → Ctrl+C</strong> inside the sheet and click <strong>📋 Paste Table</strong>.</p>
          </div>
        `;
        scrapedTablesList.appendChild(notice);
      }

      if (tables.length === 0) {
        const empty = document.createElement("div");
        empty.className = "state-card";
        empty.innerHTML = `<span>No DOM tables detected automatically. Try <strong>🎯 Point &amp; Click</strong> or <strong>📋 Paste Table</strong>.</span>`;
        scrapedTablesList.appendChild(empty);
        return;
      }
      tables.forEach((table) => {
        const card = document.createElement("div");
        card.className = "table-card";

        const selectedCols = new Set(table.columns.map((_, idx) => idx));
        const previewRows = (table.rows && table.rows.length > 0 ? table.rows : (table.sample || [])).slice(0, 8);
        const selectedRows = new Set((table.rows || []).map((_, rIdx) => rIdx));

        const colPillsHtml = table.columns.map((col, idx) => `
          <label class="col-check-pill">
            <input type="checkbox" class="dom-col-check" data-cidx="${idx}" checked>
            <span>${escapeHtml(col)}</span>
          </label>
        `).join("");

        card.innerHTML = `
          <div class="table-card-top">
            <div>
              <div class="table-card-title">${escapeHtml(table.title)}</div>
              <div class="table-card-meta">${table.rowCount} rows × ${table.colCount} cols (${escapeHtml(table.type || "HTML Table")})</div>
            </div>
            <span class="badge-live">Live Preview</span>
          </div>
          <div class="extracted-col-label">Select columns to include:</div>
          <div class="extracted-col-pills">${colPillsHtml}</div>
          <div class="dom-table-scroll">
            <table class="dom-preview-table"></table>
          </div>
          <div class="dom-table-foot">
            <span class="dom-selection-summary">Showing ${previewRows.length} of ${table.rowCount} records • All columns selected</span>
          </div>
          <div class="table-card-actions">
            <button class="btn btn-primary btn-sm btn-load-analytics">→ Analyze Selected</button>
            <button class="btn btn-accent btn-sm btn-load-ai">🤖 ML Predict</button>
            <button class="btn btn-excel btn-sm btn-dl-csv">⬇ CSV</button>
          </div>
        `;

        const previewTableEl = card.querySelector(".dom-preview-table");
        const summaryEl = card.querySelector(".dom-selection-summary");

        const getFilteredDataset = () => {
          const colIndices = table.columns.map((_, i) => i).filter((i) => selectedCols.has(i));
          const activeColIndices = colIndices.length > 0 ? colIndices : table.columns.map((_, i) => i);
          const cols = activeColIndices.map((i) => table.columns[i]);
          const allRows = table.rows || [];
          const rows = allRows
            .filter((_, rIdx) => selectedRows.has(rIdx))
            .map((r) => activeColIndices.map((i) => (r[i] !== undefined ? r[i] : "")));
          const finalRows = rows.length > 0 ? rows : allRows.map((r) => activeColIndices.map((i) => (r[i] !== undefined ? r[i] : "")));
          return {
            ...table,
            id: table.id || `dom_${Date.now()}`,
            columns: cols,
            rows: finalRows,
            rowCount: finalRows.length,
            colCount: cols.length,
            sample: finalRows.slice(0, 5)
          };
        };

        const renderDomTableGrid = () => {
          const colIndices = table.columns.map((_, i) => i).filter((i) => selectedCols.has(i));
          const allChecked = previewRows.length > 0 && previewRows.every((_, rIdx) => selectedRows.has(rIdx));

          if (colIndices.length === 0) {
            previewTableEl.innerHTML = `<tbody><tr><td style="padding:12px; text-align:center;">Check at least one column above to preview rows.</td></tr></tbody>`;
            summaryEl.textContent = "0 columns selected";
            return;
          }

          const headCells = colIndices.map((i) => `<th>${escapeHtml(table.columns[i])}</th>`).join("");
          const bodyRows = previewRows.map((row, rIdx) => {
            const isChecked = selectedRows.has(rIdx) ? "checked" : "";
            const cells = colIndices.map((i) => `<td title="${escapeHtml(String(row[i] ?? ""))}">${escapeHtml(String(row[i] ?? ""))}</td>`).join("");
            return `<tr><td class="row-chk-col"><input type="checkbox" class="dom-row-check" data-ridx="${rIdx}" ${isChecked}></td>${cells}</tr>`;
          }).join("");

          previewTableEl.innerHTML = `
            <thead>
              <tr>
                <th class="row-chk-col"><input type="checkbox" class="dom-row-all" ${allChecked ? "checked" : ""} title="Toggle preview rows"></th>
                ${headCells}
              </tr>
            </thead>
            <tbody>${bodyRows}</tbody>
          `;

          summaryEl.textContent = `Preview ${previewRows.length}/${table.rowCount} rows • ${selectedRows.size} rows & ${colIndices.length}/${table.colCount} cols selected`;

          const selectAllCb = previewTableEl.querySelector(".dom-row-all");
          if (selectAllCb) {
            selectAllCb.addEventListener("change", () => {
              previewRows.forEach((_, rIdx) => {
                if (selectAllCb.checked) selectedRows.add(rIdx);
                else selectedRows.delete(rIdx);
              });
              renderDomTableGrid();
            });
          }

          previewTableEl.querySelectorAll(".dom-row-check").forEach((cb) => {
            cb.addEventListener("change", () => {
              const rIdx = Number(cb.dataset.ridx);
              if (cb.checked) selectedRows.add(rIdx);
              else selectedRows.delete(rIdx);
              summaryEl.textContent = `Preview ${previewRows.length}/${table.rowCount} rows • ${selectedRows.size} rows & ${colIndices.length}/${table.colCount} cols selected`;
            });
          });
        };

        card.querySelectorAll(".dom-col-check").forEach((cb) => {
          cb.addEventListener("change", () => {
            const cIdx = Number(cb.dataset.cidx);
            if (cb.checked) selectedCols.add(cIdx);
            else selectedCols.delete(cIdx);
            renderDomTableGrid();
          });
        });

        renderDomTableGrid();

        card.querySelector(".btn-load-analytics").addEventListener("click", () => {
          const ds = getFilteredDataset();
          loadDataset(ds, true);
          switchToTab("tab-analytics");
        });
        card.querySelector(".btn-load-ai").addEventListener("click", () => {
          const ds = getFilteredDataset();
          loadDataset(ds, true);
          switchToTab("tab-ai-ml");
        });
        card.querySelector(".btn-dl-csv").addEventListener("click", () => {
          const ds = getFilteredDataset();
          ClientAnalytics.exportCsv(ds.columns, ds.rows, `${table.title.slice(0, 30)}.csv`);
          showToast(`Exported ${ds.rowCount} rows × ${ds.colCount} cols as CSV.`, "success");
        });
        scrapedTablesList.appendChild(card);
      });
    });
  }

  btnRefreshTables.addEventListener("click", scanPageTables);
  btnStartInspector.addEventListener("click", async () => {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) activeTab = tabs[0];
    if (activeTab && activeTab.id) {
      chrome.runtime.sendMessage({ action: "START_TAB_INSPECTOR", tabId: activeTab.id }, (res) => {
        if (res && res.status === "restricted") {
          showToast("Cannot inspect Chrome internal pages. Switch to a webpage tab.", "info");
        } else {
          showToast("Click any table on the page to extract it!", "info");
        }
      });
    }
  });

  // Auto-rescan when user switches tabs or finishes navigating in an SPA/ERP portal
  if (chrome.tabs && chrome.tabs.onActivated) {
    chrome.tabs.onActivated.addListener(() => {
      setTimeout(scanPageTables, 250);
    });
  }
  if (chrome.tabs && chrome.tabs.onUpdated) {
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (tab.active && (changeInfo.status === "complete" || changeInfo.url)) {
        setTimeout(scanPageTables, 600);
      }
    });
  }

  // Clipboard Paste
  if (btnPasteClipboard) {
    btnPasteClipboard.addEventListener("click", async () => {
      try {
        const text = await navigator.clipboard.readText();
        const parsed = parseDelimitedOrMarkdownText(text, "Clipboard Table");
        if (parsed) {
          loadDataset(parsed, true);
          switchToTab("tab-analytics");
        } else {
          showToast("Clipboard does not contain recognizable tabular data (CSV, TSV, or Markdown).", "info");
        }
      } catch (err) {
        const manual = prompt("Paste table text (Markdown, Excel TSV, or CSV):");
        if (manual) {
          const parsed = parseDelimitedOrMarkdownText(manual, "Pasted Table");
          if (parsed) {
            loadDataset(parsed, true);
            switchToTab("tab-analytics");
          }
        }
      }
    });
  }

  window.addEventListener("paste", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    const text = (e.clipboardData || window.clipboardData).getData("text");
    if (text && text.includes("\n")) {
      const parsed = parseDelimitedOrMarkdownText(text, "Pasted Table");
      if (parsed) {
        loadDataset(parsed, true);
        switchToTab("tab-analytics");
      }
    }
  });

  // File Dropzone
  dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0) handleUploadedFile(e.dataTransfer.files[0]);
  });
  dropzone.addEventListener("click", (e) => {
    if (!e.target.classList.contains("drop-browse")) fileInput.click();
  });
  fileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) handleUploadedFile(e.target.files[0]);
  });

  async function handleUploadedFile(file) {
    const lowerName = file.name.toLowerCase();
    const cleanName = file.name.replace(/\.[^/.]+$/, "");

    if (lowerName.endsWith(".xlsx")) {
      if (typeof ClientXlsx === "undefined") {
        showToast("XLSX parser unavailable.", "error");
        return;
      }
      try {
        const buf = await file.arrayBuffer();
        const sheets = await ClientXlsx.parseWorkbook(buf, cleanName);
        if (!sheets || sheets.length === 0) {
          showToast("No non-empty worksheets found inside this .xlsx workbook.", "error");
          return;
        }
        sheets.slice(1).forEach((extraSheet) => saveToWarehouse(extraSheet));
        loadDataset(sheets[0], true);
        showToast(
          sheets.length > 1
            ? `Loaded "${sheets[0].title}" (${sheets[0].rowCount} rows). Saved ${sheets.length - 1} other sheet(s) to Warehouse.`
            : `Loaded Excel workbook "${sheets[0].title}" (${sheets[0].rowCount} rows × ${sheets[0].colCount} cols).`,
          "success"
        );
        switchToTab("tab-analytics");
      } catch (err) {
        showToast(`XLSX Parse Error: ${err.message}`, "error");
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target.result;
      let parsed = null;
      if (lowerName.endsWith(".json")) {
        try {
          const json = JSON.parse(text);
          if (Array.isArray(json) && json.length > 0 && typeof json[0] === "object") {
            const cols = Object.keys(json[0]);
            const rows = json.map((obj) => cols.map((c) => obj[c] ?? ""));
            parsed = { id: `json_${Date.now()}`, title: cleanName, columns: cols, rows, rowCount: rows.length, colCount: cols.length, sample: rows.slice(0, 5) };
          }
        } catch (err) { showToast("Invalid JSON array.", "error"); return; }
      } else {
        parsed = parseDelimitedOrMarkdownText(text, cleanName);
      }

      if (parsed) {
        loadDataset(parsed, true);
        switchToTab("tab-analytics");
      } else {
        showToast("Could not parse uploaded file into rows and columns.", "error");
      }
    };
    reader.readAsText(file);
  }

  function parseDelimitedOrMarkdownText(text, defaultTitle = "Pasted Table") {
    if (!text || !text.trim()) return null;
    const rawLines = text.trim().split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (rawLines.length < 2) return null;

    if (rawLines[0].startsWith("|") && rawLines[0].endsWith("|")) {
      const headers = rawLines[0].split("|").slice(1, -1).map((h) => h.trim());
      let startIdx = (rawLines[1] && rawLines[1].includes("---")) ? 2 : 1;
      const rows = [];
      for (let i = startIdx; i < rawLines.length; i++) {
        if (!rawLines[i].startsWith("|")) continue;
        const parts = rawLines[i].split("|").slice(1, -1).map((c) => c.trim());
        while (parts.length < headers.length) parts.push("");
        if (parts.some((p) => p !== "")) rows.push(parts);
      }
      if (headers.length >= 2 && rows.length >= 1) {
        return { id: `ds_${Date.now()}`, title: defaultTitle, columns: headers, rows, rowCount: rows.length, colCount: headers.length, sample: rows.slice(0, 5) };
      }
    }

    const first = rawLines[0];
    const delim = first.includes("\t") ? "\t" : (first.includes(";") ? ";" : ",");
    const parseLine = (line) => {
      if (delim === "\t") return line.split("\t").map((s) => s.trim().replace(/^["']|["']$/g, ""));
      const res = []; let cur = ""; let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') inQ = !inQ;
        else if (c === delim && !inQ) { res.push(cur.trim()); cur = ""; }
        else cur += c;
      }
      res.push(cur.trim());
      return res;
    };

    const headers = parseLine(rawLines[0]);
    const rows = rawLines.slice(1).map(parseLine);
    if (headers.length >= 2 && rows.length >= 1) {
      return { id: `ds_${Date.now()}`, title: defaultTitle, columns: headers, rows, rowCount: rows.length, colCount: headers.length, sample: rows.slice(0, 5) };
    }
    return null;
  }

  function saveToWarehouse(dataset) {
    chrome.storage.local.get(["history_datasets"], (res) => {
      let history = res.history_datasets || [];
      history = [dataset, ...history.filter((d) => d.id !== dataset.id)].slice(0, 15);
      chrome.storage.local.set({ history_datasets: history }, renderWarehouseList);
    });
  }

  function renderWarehouseList() {
    chrome.storage.local.get(["history_datasets"], (res) => {
      const list = res.history_datasets || [];
      warehouseCount.textContent = `${list.length} saved`;
      if (list.length === 0) {
        warehouseList.innerHTML = `<div class="state-card"><span>No saved datasets yet.</span></div>`;
        return;
      }
      warehouseList.innerHTML = "";
      list.forEach((ds) => {
        const card = document.createElement("div");
        card.className = "table-card";
        card.innerHTML = `
          <div class="table-card-top">
            <div>
              <div class="table-card-title">${escapeHtml(ds.title)}</div>
              <div class="table-card-meta">${ds.rowCount} rows × ${ds.colCount} cols</div>
            </div>
            <button class="btn btn-ghost btn-xs btn-del-ds" title="Delete">🗑</button>
          </div>
          <div class="table-card-actions">
            <button class="btn btn-primary btn-sm btn-open-ds">Load Workspace</button>
            <button class="btn btn-secondary btn-sm btn-dl-ds">⬇ CSV</button>
          </div>
        `;
        card.querySelector(".btn-open-ds").addEventListener("click", () => {
          loadDataset(ds, false);
          switchToTab("tab-analytics");
        });
        card.querySelector(".btn-dl-ds").addEventListener("click", () => {
          ClientAnalytics.exportCsv(ds.columns, ds.rows, `${ds.title}.csv`);
        });
        card.querySelector(".btn-del-ds").addEventListener("click", () => {
          const filtered = list.filter((item) => item.id !== ds.id);
          chrome.storage.local.set({ history_datasets: filtered }, renderWarehouseList);
        });
        warehouseList.appendChild(card);
      });
    });
  }
  renderWarehouseList();

  // ─────────────────────────────────────────────
  // 4. Master Dataset Loader across All Tabs
  // ─────────────────────────────────────────────
  function loadDataset(dataset, persistToWarehouse = true) {
    currentDataset = dataset;
    lastPythonMlReport = null;
    chrome.storage.local.set({ current_dataset: dataset });
    if (persistToWarehouse) {
      ClientCleaner.resetHistory();
      saveToWarehouse(dataset);
    }

    $("active-dataset-badge").textContent = `${dataset.title} (${dataset.rowCount} × ${dataset.colCount})`;
    currentProfile = ClientAnalytics.profileDataset(dataset.columns, dataset.rows);

    // Reveal content in all tabs
    $("cleaner-empty").style.display = "none";
    $("cleaner-content").style.display = "flex";
    $("cleaner-content").style.flexDirection = "column";
    $("cleaner-content").style.gap = "10px";

    $("analytics-empty-state").style.display = "none";
    $("analytics-content").style.display = "flex";
    $("analytics-content").style.flexDirection = "column";
    $("analytics-content").style.gap = "10px";

    $("builder-empty").style.display = "none";
    $("builder-content").style.display = "block";

    refreshCleanerUI();
    refreshSmartAnalyticsUI();
    refreshGraphBuilderUI();
    setupAiPredictionFields();
    refreshAiWorkspaceUI();
  }

  // ─────────────────────────────────────────────
  // 5. Data Cleaner Tab Controller
  // ─────────────────────────────────────────────
  function refreshCleanerUI() {
    if (!currentDataset) return;
    $("btn-cleaner-undo").disabled = !ClientCleaner.canUndo();
    $("btn-cleaner-redo").disabled = !ClientCleaner.canRedo();
    $("cleaner-shape-badge").textContent = `${currentDataset.rowCount} rows × ${currentDataset.colCount} cols`;

    const fillSelect = (el, includeAll = false, numericOnly = false) => {
      el.innerHTML = "";
      if (includeAll) {
        const opt = document.createElement("option");
        opt.value = "__ALL__"; opt.textContent = "All Columns";
        el.appendChild(opt);
      }
      const cols = numericOnly && currentProfile ? currentProfile.numericCols.map((c) => c.name) : currentDataset.columns;
      cols.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c; opt.textContent = c;
        el.appendChild(opt);
      });
    };

    fillSelect($("clean-missing-col"), true, false);
    fillSelect($("clean-outlier-col"), false, true);
    fillSelect($("clean-text-col"), false, false);

    $("cleaner-thead").innerHTML = "";
    renderInteractiveGrid();
  }

  function renderInteractiveGrid() {
    if (!currentDataset) return;
    const thead = $("cleaner-thead");
    const tbody = $("cleaner-tbody");

    // 1. Filter by search query keeping original row indices for inline edit
    const q = gridSearchQuery.trim().toLowerCase();
    let indexedRows = currentDataset.rows.map((r, origIdx) => ({ r, origIdx }));
    if (q) {
      indexedRows = indexedRows.filter(({ r }) => r.some((cell) => String(cell ?? "").toLowerCase().includes(q)));
    }

    // 2. Sort if column selected
    if (gridSortCol >= 0 && gridSortCol < currentDataset.columns.length) {
      indexedRows.sort((a, b) => {
        const va = a.r[gridSortCol] ?? "";
        const vb = b.r[gridSortCol] ?? "";
        const na = Number(String(va).replace(/[$,€£,\s%]/g, ""));
        const nb = Number(String(vb).replace(/[$,€£,\s%]/g, ""));
        let cmp = (!isNaN(na) && !isNaN(nb) && String(va).trim() !== "" && String(vb).trim() !== "")
          ? na - nb
          : String(va).localeCompare(String(vb));
        return gridSortDir === "asc" ? cmp : -cmp;
      });
    }

    // 3. Paginate
    const totalPages = Math.max(1, Math.ceil(indexedRows.length / GRID_PAGE_SIZE));
    if (gridPage > totalPages) gridPage = totalPages;
    const start = (gridPage - 1) * GRID_PAGE_SIZE;
    const pageRows = indexedRows.slice(start, start + GRID_PAGE_SIZE);
    $("grid-page-label").textContent = `${gridPage} / ${totalPages}`;
    $("btn-grid-prev").disabled = gridPage <= 1;
    $("btn-grid-next").disabled = gridPage >= totalPages;

    // Headers with sort click handlers
    thead.innerHTML = "";
    const trH = document.createElement("tr");
    currentDataset.columns.forEach((c, ci) => {
      const th = document.createElement("th");
      th.className = "sortable";
      const arrow = gridSortCol === ci ? (gridSortDir === "asc" ? " ▲" : " ▼") : "";
      th.textContent = `${c}${arrow}`;
      th.addEventListener("click", () => {
        if (gridSortCol === ci) gridSortDir = gridSortDir === "asc" ? "desc" : "asc";
        else { gridSortCol = ci; gridSortDir = "asc"; }
        renderInteractiveGrid();
      });
      trH.appendChild(th);
    });
    thead.appendChild(trH);

    // Rows with inline click-to-edit cells
    tbody.innerHTML = "";
    pageRows.forEach(({ r, origIdx }) => {
      const tr = document.createElement("tr");
      currentDataset.columns.forEach((_, ci) => {
        const td = document.createElement("td");
        td.className = "editable-cell";
        const val = r[ci] ?? "";
        td.textContent = String(val);
        td.title = "Click to edit cell value";
        td.addEventListener("click", () => {
          if (td.querySelector("input")) return;
          const inp = document.createElement("input");
          inp.type = "text";
          inp.className = "cell-inline-edit";
          inp.value = String(val);
          td.textContent = "";
          td.appendChild(inp);
          inp.focus();
          const commitEdit = () => {
            const nextVal = inp.value;
            if (nextVal !== String(val)) {
              const updatedRows = currentDataset.rows.map((row, ri) => ri === origIdx ? row.map((v, k) => k === ci ? nextVal : v) : [...row]);
              const nextDs = { ...currentDataset, rows: updatedRows, sample: updatedRows.slice(0, 5) };
              applyCleanerResult({ dataset: nextDs, summary: `Edited Row #${origIdx + 1}, Col "${currentDataset.columns[ci]}"` });
            } else {
              td.textContent = String(val);
            }
          };
          inp.addEventListener("blur", commitEdit);
          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") inp.blur();
            if (ev.key === "Escape") { td.textContent = String(val); }
          });
        });
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  $("grid-search-input").addEventListener("input", (e) => {
    gridSearchQuery = e.target.value;
    gridPage = 1;
    renderInteractiveGrid();
  });
  $("btn-grid-prev").addEventListener("click", () => { if (gridPage > 1) { gridPage--; renderInteractiveGrid(); } });
  $("btn-grid-next").addEventListener("click", () => { gridPage++; renderInteractiveGrid(); });

  function applyCleanerResult(res) {
    if (!res) return;
    currentDataset = res.dataset;
    chrome.storage.local.set({ current_dataset: currentDataset });
    saveToWarehouse(currentDataset);
    currentProfile = ClientAnalytics.profileDataset(currentDataset.columns, currentDataset.rows);
    $("active-dataset-badge").textContent = `${currentDataset.title} (${currentDataset.rowCount} × ${currentDataset.colCount})`;
    showStatusMsg($("cleaner-feedback"), `✓ ${res.summary}`, true);
    refreshCleanerUI();
    refreshSmartAnalyticsUI();
    refreshGraphBuilderUI();
    setupAiPredictionFields();
  }

  $("btn-cleaner-undo").addEventListener("click", () => {
    const prev = ClientCleaner.undo(currentDataset);
    if (prev) applyCleanerResult({ dataset: prev, summary: "Undid last transformation." });
  });

  $("btn-cleaner-redo").addEventListener("click", () => {
    const nxt = ClientCleaner.redo(currentDataset);
    if (nxt) applyCleanerResult({ dataset: nxt, summary: "Redid transformation." });
  });

  $("btn-cleaner-dedup").addEventListener("click", () => {
    if (currentDataset) applyCleanerResult(ClientCleaner.removeDuplicates(currentDataset));
  });

  $("btn-cleaner-export").addEventListener("click", () => {
    if (currentDataset) ClientAnalytics.exportCsv(currentDataset.columns, currentDataset.rows, `${currentDataset.title}_cleaned.csv`);
  });

  $("btn-apply-missing").addEventListener("click", () => {
    if (currentDataset) applyCleanerResult(ClientCleaner.handleMissing(currentDataset, $("clean-missing-col").value, $("clean-missing-strategy").value));
  });

  $("btn-apply-outliers").addEventListener("click", () => {
    if (currentDataset) applyCleanerResult(ClientCleaner.removeOutliers(currentDataset, $("clean-outlier-col").value, $("clean-outlier-method").value));
  });

  $("btn-apply-text").addEventListener("click", () => {
    if (currentDataset) applyCleanerResult(ClientCleaner.transformText(currentDataset, $("clean-text-col").value, $("clean-text-op").value));
  });

  $("btn-drop-col").addEventListener("click", () => {
    if (currentDataset) applyCleanerResult(ClientCleaner.dropColumn(currentDataset, $("clean-text-col").value));
  });

  $("btn-apply-formula").addEventListener("click", () => {
    if (currentDataset) applyCleanerResult(ClientCleaner.addFormulaColumn(currentDataset, $("formula-col-name").value, $("formula-expr").value));
  });

  $("btn-run-ai-clean").addEventListener("click", async () => {
    const cmd = $("input-ai-clean-cmd").value.trim();
    if (!cmd || !currentDataset) return;
    const btn = $("btn-run-ai-clean");
    btn.disabled = true; btn.textContent = "...";
    try {
      const plan = await AiEngine.generateCleaningPlan(currentDataset.columns, currentDataset.rows, cmd);
      const res = ClientCleaner.applyAiPlan(currentDataset, plan.actions);
      applyCleanerResult({ dataset: res.dataset, summary: res.logs.join(" | ") || plan.summary });
    } catch (err) {
      showStatusMsg($("cleaner-feedback"), `AI Cleaner Error: ${err.message}`, false);
    } finally {
      btn.disabled = false; btn.textContent = "Apply";
    }
  });

  // ─────────────────────────────────────────────
  // 6. Smart Analytics Tab (Stats, Correlation, Pivot, Forecast, Anomalies)
  // ─────────────────────────────────────────────
  function refreshSmartAnalyticsUI() {
    if (!currentProfile) return;

    $("kpi-rows").textContent = currentProfile.rowCount.toLocaleString();
    $("kpi-cols").textContent = currentProfile.colCount;
    $("kpi-health").textContent = `${currentProfile.overallHealth}%`;
    $("kpi-missing").textContent = currentProfile.totalMissing.toLocaleString();

    // Insights
    const insights = ClientAnalytics.generateAutoInsights(currentProfile);
    $("insights-list").innerHTML = insights.map((i) => `
      <div class="insight-item">
        <span>${i.icon}</span>
        <div class="insight-item-content"><strong>${escapeHtml(i.title)}</strong><span>${escapeHtml(i.text)}</span></div>
      </div>
    `).join("");

    // Stats summary table (clickable rows to inspect column distribution)
    const statsTbody = $("stats-summary-tbody");
    statsTbody.innerHTML = "";
    currentProfile.columns.forEach((c) => {
      const mVal = c.type === "Numeric" ? c.stats.mean : (c.stats.topCategory || "N/A");
      const rVal = c.type === "Numeric" ? `${c.stats.min} – ${c.stats.max}` : `${c.stats.uniqueCount} unique`;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${escapeHtml(c.name)}</strong></td>
        <td><span class="badge">${c.type}</span></td>
        <td>${c.stats.missing} (${c.stats.missingPct}%)</td>
        <td>${escapeHtml(String(mVal))}</td>
        <td>${escapeHtml(String(rVal))}</td>
      `;
      tr.addEventListener("click", () => {
        statsTbody.querySelectorAll("tr").forEach((row) => row.classList.remove("selected-row"));
        tr.classList.add("selected-row");
        $("col-inspector-box").style.display = "block";
        $("col-inspector-title").textContent = `Distribution: ${c.name} (${c.type})`;
        ClientAnalytics.renderChart(
          $("col-inspector-canvas"),
          { type: c.type === "Numeric" ? "bar" : "doughnut", xCol: c.name, yCol: "count", agg: "count", palette: "ocean", showLegend: c.type !== "Numeric", title: "" },
          currentDataset.columns,
          currentDataset.rows
        );
      });
      statsTbody.appendChild(tr);
    });

    $("btn-close-col-inspector").onclick = () => { $("col-inspector-box").style.display = "none"; };

    // Correlation Matrix
    const corr = ClientAnalytics.computeCorrelationMatrix(currentProfile, currentDataset.rows);
    const corrBox = $("correlation-matrix-box");
    if (!corr) {
      corrBox.innerHTML = `<div class="empty-state">Need at least 2 numeric columns for correlation matrix.</div>`;
    } else {
      let html = `<table class="data-table"><thead><tr><th>Variable</th>${corr.columns.map((c) => `<th>${escapeHtml(c.slice(0, 12))}</th>`).join("")}</tr></thead><tbody>`;
      corr.matrix.forEach((row, rIdx) => {
        html += `<tr><td><strong>${escapeHtml(corr.columns[rIdx].slice(0, 14))}</strong></td>`;
        row.forEach((val) => {
          const alpha = Math.min(0.65, Math.abs(val) * 0.65);
          const bg = val >= 0 ? `rgba(6, 182, 212, ${alpha})` : `rgba(244, 63, 94, ${alpha})`;
          html += `<td style="background:${bg}; text-align:center; font-weight:600;">${val}</td>`;
        });
        html += `</tr>`;
      });
      html += `</tbody></table>`;
      corrBox.innerHTML = html;
    }

    // Populate Pivot & Forecast Selectors
    const populateSelect = (el, cols, optNone = false, optCount = false) => {
      el.innerHTML = "";
      if (optNone) el.innerHTML += `<option value="__NONE__">None</option>`;
      if (optCount) el.innerHTML += `<option value="count">Count of Records</option>`;
      cols.forEach((c) => { el.innerHTML += `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`; });
    };

    populateSelect($("pivot-row-col"), currentDataset.columns);
    populateSelect($("pivot-col-col"), currentDataset.columns, true, false);
    populateSelect($("pivot-val-col"), currentProfile.numericCols.map((c) => c.name), false, true);

    populateSelect($("forecast-x-col"), currentDataset.columns);
    populateSelect($("forecast-y-col"), currentProfile.numericCols.map((c) => c.name));

    const numColNames = currentProfile.numericCols.map((c) => c.name);
    populateSelect($("kmeans-x-col"), numColNames);
    populateSelect($("kmeans-y-col"), numColNames);
    if (numColNames.length >= 2) {
      $("kmeans-x-col").value = numColNames[0];
      $("kmeans-y-col").value = numColNames[1];
    }

    // Anomaly Audit
    const anomalies = ClientAnalytics.detectAnomalies(currentProfile, currentDataset.rows);
    $("anomaly-count-badge").textContent = `${anomalies.length} flags`;
    const anomList = $("anomaly-list");
    if (anomalies.length === 0) {
      anomList.innerHTML = `<div class="insight-item"><span>✅</span><div class="insight-item-content"><strong>No Extreme Anomalies</strong><span>All numeric values sit within ±2.5σ standard deviations.</span></div></div>`;
    } else {
      anomList.innerHTML = anomalies.slice(0, 8).map((a) => `
        <div class="insight-item">
          <span>🚨</span>
          <div class="insight-item-content">
            <strong>Row #${a.rowIndex} • ${escapeHtml(a.column)} = ${a.value} (${a.direction})</strong>
            <span>Z-Score: ${a.zScore}σ (Dataset Mean: ${a.mean})</span>
          </div>
        </div>
      `).join("");
    }
  }

  $("btn-build-pivot").addEventListener("click", () => {
    if (!currentDataset) return;
    const pivot = ClientAnalytics.buildPivotTable(
      currentDataset.columns,
      currentDataset.rows,
      $("pivot-row-col").value,
      $("pivot-col-col").value,
      $("pivot-val-col").value,
      $("pivot-agg").value
    );
    const box = $("pivot-result-box");
    if (!pivot) { box.innerHTML = `<div class="empty-state">Unable to build pivot table.</div>`; return; }

    const span = Math.max(1, pivot.maxVal - pivot.minVal);
    let html = `<table class="data-table"><thead><tr><th>${escapeHtml(pivot.rowDim)}</th>${pivot.colKeys.map((k) => `<th>${escapeHtml(k)}</th>`).join("")}</tr></thead><tbody>`;
    pivot.matrix.forEach((row) => {
      html += `<tr><td><strong>${escapeHtml(row.rowKey)}</strong></td>`;
      row.cells.forEach((val) => {
        const intensity = Math.round(((val - pivot.minVal) / span) * 55) / 100;
        html += `<td style="background:rgba(99, 102, 241, ${intensity});">${val}</td>`;
      });
      html += `</tr>`;
    });
    html += `</tbody></table>`;
    box.innerHTML = html;
  });

  $("btn-run-forecast").addEventListener("click", () => {
    if (!currentDataset) return;
    const xCol = $("forecast-x-col").value;
    const yCol = $("forecast-y-col").value;
    const steps = Math.max(1, Math.min(20, Number($("forecast-steps").value) || 5));
    const fc = ClientAnalytics.computeForecast(currentDataset.columns, currentDataset.rows, xCol, yCol, steps);
    if (!fc) return showToast("Need at least 3 numeric rows in Y-Axis to forecast.", "info");
    $("forecast-r2-badge").textContent = `R² = ${fc.r2} • ${fc.direction}`;
    ClientAnalytics.renderForecastChart($("forecast-chart-canvas"), fc, yCol);
  });

  function renderKMeansOutput(km, xFeat, yFeat) {
    $("kmeans-inertia-badge").textContent = `${km.algorithm ? "Python" : "JS"} Inertia = ${km.inertia} • ${km.iterations} iters`;
    const featCols = km.features.slice(0, 4);
    let html = `<table class="data-table"><thead><tr><th>Cluster</th><th>Rows</th>${featCols.map((f) => `<th>Avg ${escapeHtml(f)}</th>`).join("")}</tr></thead><tbody>`;
    km.clusterProfiles.forEach((cp) => {
      html += `<tr><td><strong>Cluster ${cp.clusterId}</strong></td><td>${cp.size} (${cp.pct}%)</td>${featCols.map((f) => `<td>${cp.centroidMeans[f]}</td>`).join("")}</tr>`;
    });
    html += `</tbody></table>`;
    $("kmeans-centroids-box").innerHTML = html;

    if (xFeat && yFeat && km.features.includes(xFeat) && km.features.includes(yFeat)) {
      $("kmeans-chart-wrap").style.display = "block";
      ClientAnalytics.renderClusterScatterChart($("kmeans-chart-canvas"), km, xFeat, yFeat);
    }
  }

  $("btn-run-kmeans").addEventListener("click", () => {
    if (!currentDataset) return;
    try {
      const k = Number($("kmeans-k-select").value) || 3;
      const xFeat = $("kmeans-x-col").value;
      const yFeat = $("kmeans-y-col").value;
      const km = ClientML.runKMeans(currentDataset, k);
      renderKMeansOutput(km, xFeat, yFeat);
    } catch (err) {
      showToast(`K-Means Error: ${err.message}`, "error");
    }
  });

  $("btn-run-python-kmeans").addEventListener("click", async () => {
    if (!currentDataset) return;
    const btn = $("btn-run-python-kmeans");
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⏳ Running Python...";
    try {
      const k = Number($("kmeans-k-select").value) || 3;
      const xFeat = $("kmeans-x-col").value;
      const yFeat = $("kmeans-y-col").value;
      const activeUrl = ($("input-server-url")?.value || serverUrl).trim().replace(/\/$/, "");
      const res = await fetch(`${activeUrl}/api/predict/kmeans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columns: currentDataset.columns, rows: currentDataset.rows, k })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || `HTTP ${res.status}`);
      renderKMeansOutput(json.data, xFeat, yFeat);
      showToast(`Python K-Means (K=${json.data.k}) clustered cleanly on Render!`, "success");
    } catch (err) {
      showToast(`Python K-Means Error: ${err.message}`, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });

  // ─────────────────────────────────────────────
  // 7. Graph Builder Tab & Pin to Dashboard
  // ─────────────────────────────────────────────
  function refreshGraphBuilderUI() {
    if (!currentDataset || !currentProfile) return;
    const xSel = $("select-x-col");
    const ySel = $("select-y-col");
    const gSel = $("select-group-col");

    xSel.innerHTML = currentDataset.columns.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    ySel.innerHTML = `<option value="count">Count of Records</option>` + currentProfile.columns.map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)} (${c.type})</option>`).join("");
    gSel.innerHTML = `<option value="__NONE__">None</option>` + currentDataset.columns.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

    const recs = ClientAnalytics.recommendCharts(currentProfile);
    if (recs.length > 0) {
      xSel.value = recs[0].xCol;
      ySel.value = recs[0].yCol;
      currentChartType = recs[0].type;
    } else if (currentProfile.numericCols.length > 0) {
      ySel.value = currentProfile.numericCols[0].name;
    }
    syncChartTypePills();
    updateBuilderChart();
  }

  function syncChartTypePills() {
    document.querySelectorAll("#chart-type-selector .pill-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.type === currentChartType);
    });
  }

  document.querySelectorAll("#chart-type-selector .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentChartType = btn.dataset.type;
      syncChartTypePills();
      updateBuilderChart();
    });
  });

  ["select-x-col", "select-y-col", "select-group-col", "select-agg-fn", "select-palette", "input-chart-title", "chk-chart-grid", "chk-chart-legend"].forEach((id) => {
    $(id).addEventListener("change", updateBuilderChart);
  });

  $("btn-auto-pick-chart").addEventListener("click", () => {
    if (!currentProfile) return;
    const recs = ClientAnalytics.recommendCharts(currentProfile);
    if (recs.length === 0) return showToast("No chart recommendations available.", "info");
    const pick = recs[autoPickIdx % recs.length];
    autoPickIdx++;
    $("select-x-col").value = pick.xCol;
    $("select-y-col").value = pick.yCol;
    currentChartType = pick.type;
    $("input-chart-title").value = "";
    syncChartTypePills();
    updateBuilderChart();
    showToast(`Applied suggestion: ${pick.title}`, "info");
  });

  function getCurrentChartConfig() {
    const xCol = $("select-x-col").value;
    const yCol = $("select-y-col").value;
    const agg = $("select-agg-fn").value;
    const customTitle = $("input-chart-title").value.trim();
    return {
      type: currentChartType,
      xCol,
      yCol,
      groupCol: $("select-group-col").value,
      agg,
      palette: $("select-palette").value,
      showGrid: $("chk-chart-grid").checked,
      showLegend: $("chk-chart-legend").checked,
      title: customTitle || (yCol === "count" ? `${xCol} Frequency` : `${agg.toUpperCase()}(${yCol}) by ${xCol}`)
    };
  }

  function updateBuilderChart() {
    if (!currentDataset) return;
    ClientAnalytics.renderChart($("sidepanel-chart-canvas"), getCurrentChartConfig(), currentDataset.columns, currentDataset.rows);
  }

  $("btn-export-chart-png").addEventListener("click", () => {
    ClientAnalytics.exportCanvasAsPng($("sidepanel-chart-canvas"), getCurrentChartConfig().title);
  });

  $("btn-pin-chart").addEventListener("click", () => {
    if (!currentDataset) return;
    const cfg = getCurrentChartConfig();
    pinnedCharts.push({
      id: `pin_${Date.now()}`,
      canvasId: `pinned_canvas_${Date.now()}`,
      config: cfg
    });
    $("report-pinned-count").textContent = `${pinnedCharts.length} pinned visual(s)`;
    switchToTab("tab-report");
  });

  // ─────────────────────────────────────────────
  // 8. Dashboard Report Tab Controller
  // ─────────────────────────────────────────────
  function renderPinnedDashboard() {
    const grid = $("pinned-charts-grid");
    const empty = $("report-empty");
    $("report-pinned-count").textContent = `${pinnedCharts.length} pinned visual(s)`;

    if (pinnedCharts.length === 0) {
      empty.style.display = "flex";
      grid.innerHTML = "";
      return;
    }
    empty.style.display = "none";
    grid.innerHTML = "";

    pinnedCharts.forEach((pc) => {
      const card = document.createElement("div");
      card.className = "studio-card";
      card.innerHTML = `
        <div class="studio-header">
          <h4>${escapeHtml(pc.config.title)}</h4>
          <div class="meta-actions">
            <button class="btn btn-ghost btn-xs btn-dl-pin">⬇ PNG</button>
            <button class="btn btn-ghost btn-xs btn-rm-pin" style="color:#fca5a5;">✕</button>
          </div>
        </div>
        <div class="chart-canvas-box"><canvas id="${pc.canvasId}"></canvas></div>
      `;
      grid.appendChild(card);
      ClientAnalytics.renderChart($(pc.canvasId), pc.config, currentDataset.columns, currentDataset.rows);

      card.querySelector(".btn-dl-pin").addEventListener("click", () => {
        ClientAnalytics.exportCanvasAsPng($(pc.canvasId), pc.config.title);
      });
      card.querySelector(".btn-rm-pin").addEventListener("click", () => {
        pinnedCharts = pinnedCharts.filter((item) => item.id !== pc.id);
        renderPinnedDashboard();
      });
    });
  }

  $("btn-generate-report-narrative").addEventListener("click", async () => {
    if (!currentDataset || pinnedCharts.length === 0) return showToast("Pin at least 1 chart first.", "info");
    const btn = $("btn-generate-report-narrative");
    btn.disabled = true; btn.textContent = "⏳ Writing...";
    try {
      const res = await AiEngine.generateDashboardNarrative(pinnedCharts, currentProfile, currentDataset.title);
      $("report-narrative-headline").textContent = res.headline || "Executive Briefing";
      $("report-narrative-body").textContent = res.narrative || "";
      $("report-narrative-steps").innerHTML = (res.next_steps || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("");
      $("report-narrative-box").style.display = "flex";
      lastAiNarrativeHtml = `<p><strong>${escapeHtml(res.headline)}</strong></p><p>${escapeHtml(res.narrative)}</p>`;
    } catch (err) {
      showToast(`AI Briefing Error: ${err.message}`, "error");
    } finally {
      btn.disabled = false; btn.textContent = "✨ AI Briefing";
    }
  });

  $("btn-export-html-report").addEventListener("click", () => {
    if (!currentDataset || pinnedCharts.length === 0) return showToast("Pin at least 1 chart before exporting.", "info");
    ClientAnalytics.exportDashboardHtml(currentDataset.title, currentProfile, pinnedCharts, lastAiNarrativeHtml);
  });

  $("btn-print-pdf-report").addEventListener("click", () => window.print());

  $("btn-python-pdf-report").addEventListener("click", async () => {
    if (!currentDataset) return showToast("Load a dataset first.", "info");
    const btn = $("btn-python-pdf-report");
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⏳ Building PDF...";
    try {
      let reportData = lastPythonMlReport;
      if (!reportData) {
        const target = $("select-predict-target").value || (currentProfile?.numericCols?.[currentProfile.numericCols.length - 1]?.name) || currentDataset.columns[currentDataset.columns.length - 1];
        reportData = await syncAndTrainPythonMl(target, collectFeatureInputs());
      }
      const activeUrl = ($("input-server-url")?.value || serverUrl).trim().replace(/\/$/, "");
      const pdfRes = await fetch(`${activeUrl}/api/predict/report/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report_data: reportData, format: "pdf" })
      });
      if (!pdfRes.ok) {
        const errJson = await pdfRes.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${pdfRes.status}`);
      }
      const blob = await pdfRes.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `AetherBI_Python_ML_${currentDataset.title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 28)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Downloaded formal PDF report generated by Python ReportLab!", "success");
    } catch (err) {
      showToast(`Python PDF Error: ${err.message} (Check Settings → Ping first)`, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });

  // ─────────────────────────────────────────────
  // 9. Predictive AI (BYO Key) Controller
  // ─────────────────────────────────────────────
  function refreshAiWorkspaceUI() {
    if (!currentDataset) {
      $("ai-dataset-missing-notice").style.display = "flex";
      $("ai-workspace-content").style.display = "none";
    } else {
      $("ai-dataset-missing-notice").style.display = "none";
      $("ai-workspace-content").style.display = "flex";
      $("ai-workspace-content").style.flexDirection = "column";
      $("ai-workspace-content").style.gap = "10px";
    }
    checkAiKeyStatus();
  }

  function setupAiPredictionFields() {
    if (!currentDataset) return;
    const targetSel = $("select-predict-target");
    targetSel.innerHTML = currentDataset.columns.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    if (currentProfile && currentProfile.numericCols.length > 0) {
      targetSel.value = currentProfile.numericCols[currentProfile.numericCols.length - 1].name;
    }
    renderDynamicFeatureInputs();
  }

  $("select-predict-target").addEventListener("change", renderDynamicFeatureInputs);

  function renderDynamicFeatureInputs() {
    if (!currentDataset || !currentProfile) return;
    const target = $("select-predict-target").value;
    const firstRow = currentDataset.rows[0] || [];
    const container = $("dynamic-feature-inputs");
    container.innerHTML = "";

    currentDataset.columns.forEach((col, idx) => {
      if (col === target) return;
      const colProf = currentProfile.columns.find((c) => c.name === col);
      const rawVal = firstRow[idx] ?? "";
      const wrap = document.createElement("div");
      wrap.className = "feature-input-item";

      if (colProf && colProf.type === "Numeric" && colProf.stats.max > colProf.stats.min) {
        const minV = colProf.stats.min;
        const maxV = colProf.stats.max;
        const step = (maxV - minV) >= 20 ? 1 : Math.round(((maxV - minV) / 50) * 100) / 100 || 0.1;
        const cleanNum = Number(String(rawVal).replace(/[$,€£,\s%]/g, ""));
        const initV = isNaN(cleanNum) ? colProf.stats.mean : cleanNum;

        wrap.innerHTML = `
          <div class="feature-slider-wrap">
            <div class="feature-slider-head">
              <label title="${escapeHtml(col)}">${escapeHtml(col)}</label>
              <span class="slider-val-badge">${initV}</span>
            </div>
            <input type="range" class="feature-range" data-feature="${escapeHtml(col)}" min="${minV}" max="${maxV}" step="${step}" value="${initV}">
          </div>`;
        const rng = wrap.querySelector("input");
        const badge = wrap.querySelector(".slider-val-badge");
        rng.addEventListener("input", () => {
          badge.textContent = rng.value;
          if ($("chk-live-ml").checked && $("select-ml-algo").value !== "llm") {
            runLocalMlFast();
          }
        });
      } else {
        // Unique categories dropdown if <= 25 unique values, else text input
        const uniq = Array.from(new Set(currentDataset.rows.map((r) => String(r[idx] ?? "").trim()).filter(Boolean))).slice(0, 25);
        if (uniq.length >= 2) {
          const lbl = document.createElement("label");
          lbl.textContent = col;
          lbl.title = col;
          const sel = document.createElement("select");
          sel.className = "form-select";
          sel.dataset.feature = col;
          uniq.forEach((u) => {
            const opt = document.createElement("option");
            opt.value = u; opt.textContent = u;
            if (u === String(rawVal).trim()) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.addEventListener("change", () => {
            if ($("chk-live-ml").checked && $("select-ml-algo").value !== "llm") runLocalMlFast();
          });
          wrap.appendChild(lbl);
          wrap.appendChild(sel);
        } else {
          wrap.innerHTML = `
            <label title="${escapeHtml(col)}">${escapeHtml(col)}</label>
            <input type="text" data-feature="${escapeHtml(col)}" value="${escapeHtml(String(rawVal))}">`;
        }
      }
      container.appendChild(wrap);
    });
  }

  function collectFeatureInputs() {
    const inputs = {};
    $("dynamic-feature-inputs").querySelectorAll("input, select").forEach((el) => {
      if (el.dataset.feature) inputs[el.dataset.feature] = String(el.value).trim();
    });
    return inputs;
  }

  function runLocalMlFast() {
    if (!currentDataset) return;
    const target = $("select-predict-target").value;
    let algo = $("select-ml-algo").value;
    if (algo === "auto") algo = ClientML.detectTaskType(currentDataset, target) === "regression" ? "linear_regression" : "knn";
    if (algo === "llm") return;
    const inputs = collectFeatureInputs();
    try {
      let mlRes, predictedValue, metricLabel, factorsHtml = "";
      if (algo === "linear_regression") {
        mlRes = ClientML.trainLinearRegression(currentDataset, target);
        predictedValue = mlRes.predict(inputs);
        metricLabel = `R² = ${mlRes.metrics.r2} • RMSE = ${mlRes.metrics.rmse}`;
        $("pred-explanation").textContent = `Live Linear Regression (${mlRes.trainCount} train / ${mlRes.testCount} test rows, MAE = ${mlRes.metrics.mae}).`;
        factorsHtml = mlRes.featureImportance.slice(0, 6).map((f) => {
          const isPos = f.impact === "POSITIVE";
          return `<div class="factor-item"><span><strong>${escapeHtml(f.feature)}</strong> (β = ${f.weight})</span><span class="${isPos ? "factor-positive" : "factor-negative"}">${isPos ? "▲ +" : "▼ -"}${f.weight_percentage}%</span></div>`;
        }).join("");
      } else {
        mlRes = ClientML.trainKNN(currentDataset, target, 5);
        const knnOut = mlRes.predict(inputs);
        predictedValue = `${knnOut.predictedLabel} (${knnOut.confidencePct}%)`;
        metricLabel = `Test Accuracy = ${mlRes.metrics.accuracyPct}%`;
        $("pred-explanation").textContent = `Live KNN (K=${mlRes.k}) across ${mlRes.trainCount} train / ${mlRes.testCount} test records.`;
        factorsHtml = knnOut.neighbors.map((nb) => `<div class="factor-item"><span><strong>Nearest Row #${nb.rowNumber}</strong> (${escapeHtml(nb.label)})</span><span class="factor-positive">dist = ${nb.distance}</span></div>`).join("");
      }
      $("pred-value").textContent = String(predictedValue);
      $("pred-confidence").textContent = metricLabel;
      $("pred-type").textContent = mlRes.algorithm;
      $("pred-factors-list").innerHTML = factorsHtml;
      $("prediction-result-box").style.display = "block";
    } catch (_) { /* silent during slider drag */ }
  }

  $("btn-random-sample").addEventListener("click", () => {
    if (!currentDataset || currentDataset.rows.length === 0) return;
    const randRow = currentDataset.rows[Math.floor(Math.random() * currentDataset.rows.length)];
    $("dynamic-feature-inputs").querySelectorAll("input, select").forEach((el) => {
      const col = el.dataset.feature;
      const idx = currentDataset.columns.indexOf(col);
      if (idx === -1) return;
      const raw = randRow[idx] ?? "";
      if (el.type === "range") {
        const n = Number(String(raw).replace(/[$,€£,\s%]/g, ""));
        if (!isNaN(n)) {
          el.value = n;
          const badge = el.parentElement.querySelector(".slider-val-badge");
          if (badge) badge.textContent = n;
        }
      } else {
        el.value = String(raw).trim();
      }
    });
    runLocalMlFast();
    showToast("Loaded random record into What-If simulator", "info");
  });

  async function syncAndTrainPythonMl(target, inputs = {}) {
    const activeUrl = ($("input-server-url")?.value || serverUrl).trim().replace(/\/$/, "");
    serverUrl = activeUrl;
    chrome.storage.local.set({ serverUrl });

    const importRes = await fetch(`${activeUrl}/api/datasets/import_extracted`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: currentDataset.title || "Extension_Dataset",
        columns: currentDataset.columns,
        rows: currentDataset.rows
      })
    });
    const importJson = await importRes.json();
    if (!importRes.ok || !importJson.success) {
      throw new Error(importJson.error || `Dataset sync failed (HTTP ${importRes.status})`);
    }

    const featureCols = currentDataset.columns.filter((c) => c !== target);
    const trainRes = await fetch(`${activeUrl}/api/predict/train`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        file: importJson.filename,
        target_col: target,
        feature_cols: featureCols,
        whatif_inputs: inputs
      })
    });
    const trainJson = await trainRes.json();
    if (!trainRes.ok || !trainJson.success) {
      throw new Error(trainJson.error || `Python training failed (HTTP ${trainRes.status})`);
    }
    lastPythonMlReport = trainJson.data;
    return trainJson.data;
  }

  $("btn-run-prediction").addEventListener("click", async () => {
    if (!currentDataset) return;
    const target = $("select-predict-target").value;
    let algo = $("select-ml-algo").value;
    if (algo === "auto") {
      algo = ClientML.detectTaskType(currentDataset, target) === "regression" ? "linear_regression" : "knn";
    }

    const inputs = collectFeatureInputs();

    const btn = $("btn-run-prediction");
    btn.disabled = true;
    btn.textContent = algo === "python_cloud"
      ? "⏳ Running Python Scikit-learn API..."
      : (algo === "llm" ? "⏳ Querying AI..." : "⏳ Training Local JS ML...");

    try {
      if (algo === "python_cloud") {
        const py = await syncAndTrainPythonMl(target, inputs);
        const bestName = py.best_model || "Random Forest";
        const bestMetrics = (py.eval_results && py.eval_results[bestName]) || {};
        const wi = py.whatif_prediction || {};
        let predOut = "--";
        if (wi.predicted_class !== undefined) {
          const conf = wi.confidence ? ` (${Math.round(wi.confidence * 100)}%)` : "";
          predOut = `${wi.predicted_class}${conf}`;
        } else if (typeof wi.raw_prediction === "number") {
          predOut = String(Math.round(wi.raw_prediction * 100) / 100);
        } else if (py.actual_vs_predicted && py.actual_vs_predicted[0]) {
          predOut = String(Math.round(py.actual_vs_predicted[0].predicted * 100) / 100);
        }

        const metricStr = py.problem_type === "regression"
          ? `R² = ${bestMetrics.r2 !== undefined ? Number(bestMetrics.r2).toFixed(3) : "N/A"} • RMSE = ${bestMetrics.rmse !== undefined ? Number(bestMetrics.rmse).toFixed(2) : "N/A"}`
          : `Accuracy = ${bestMetrics.accuracy !== undefined ? Math.round(bestMetrics.accuracy * 100) + "%" : "N/A"} • F1 = ${bestMetrics.f1 !== undefined ? Number(bestMetrics.f1).toFixed(3) : "N/A"}`;

        $("pred-value").textContent = predOut;
        $("pred-confidence").textContent = metricStr;
        $("pred-type").textContent = `Python Cloud (${bestName})`;
        const kmNote = py.kmeans_summary
          ? ` • K-Means (K=${py.kmeans_summary.k}, inertia=${py.kmeans_summary.inertia})`
          : "";
        $("pred-explanation").textContent = `Trained in Python Scikit-learn on Render (${py.dataset_shape?.[0] || currentDataset.rowCount} rows × ${py.dataset_shape?.[1] || currentDataset.colCount} cols${kmNote}).`;

        const fiList = Array.isArray(py.feature_importance) ? py.feature_importance : [];
        const totalImp = fiList.reduce((s, item) => s + Math.abs(Number(item[1]) || 0), 0) || 1;
        $("pred-factors-list").innerHTML = fiList.slice(0, 6).map(([feat, score]) => {
          const pct = Math.round((Math.abs(Number(score) || 0) / totalImp) * 100);
          return `<div class="factor-item">
            <span><strong>${escapeHtml(String(feat))}</strong> (Scikit-learn score: ${Number(score).toFixed(3)})</span>
            <span class="factor-positive">${pct}% weight</span>
          </div>`;
        }).join("") || `<div class="factor-item"><span>No feature importance returned</span></div>`;

        const topRec = Array.isArray(py.recommendations) && py.recommendations[0]
          ? `${py.recommendations[0].title}: ${py.recommendations[0].description}`
          : "Use ☁️ Python PDF in the Report tab to download the full ReportLab predictive PDF report.";
        $("pred-advice-text").textContent = topRec;
        $("prediction-result-box").style.display = "block";
        showToast(`Python ${bestName} trained cleanly on Render!`, "success");
        return;
      }

      if (algo === "llm") {
        const res = await AiEngine.predictOutcome(currentDataset.columns, currentDataset.rows, target, inputs);
        $("pred-value").textContent = String(res.predicted_value || "N/A");
        $("pred-confidence").textContent = `Confidence: ${res.confidence_percentage || 85}%`;
        $("pred-type").textContent = `Model: LLM (${res.prediction_type || "BYO Key"})`;
        $("pred-explanation").textContent = res.explanation || "";
        $("pred-factors-list").innerHTML = (res.top_driving_factors || []).map((f) => {
          const isPos = String(f.impact).toUpperCase() === "POSITIVE";
          return `<div class="factor-item">
            <span><strong>${escapeHtml(f.feature)}</strong>: ${escapeHtml(f.reason || "")}</span>
            <span class="${isPos ? "factor-positive" : "factor-negative"}">${isPos ? "▲ +" : "▼ -"}${f.weight_percentage || 20}%</span>
          </div>`;
        }).join("");
        $("pred-advice-text").textContent = res.what_if_scenario_advice || "";
        $("prediction-result-box").style.display = "block";
        return;
      }

      // Local Pure-JS ML Execution (Linear Regression or KNN)
      let mlRes;
      let predictedValue;
      let metricLabel;
      let factorsHtml = "";

      if (algo === "linear_regression") {
        mlRes = ClientML.trainLinearRegression(currentDataset, target);
        predictedValue = mlRes.predict(inputs);
        metricLabel = `R² = ${mlRes.metrics.r2} • RMSE = ${mlRes.metrics.rmse}`;
        $("pred-explanation").textContent = `Trained Multiple Linear Regression on ${mlRes.trainCount} rows (${mlRes.testCount} test rows, MAE = ${mlRes.metrics.mae}).`;
        factorsHtml = mlRes.featureImportance.slice(0, 6).map((f) => {
          const isPos = f.impact === "POSITIVE";
          return `<div class="factor-item">
            <span><strong>${escapeHtml(f.feature)}</strong> (β = ${f.weight})</span>
            <span class="${isPos ? "factor-positive" : "factor-negative"}">${isPos ? "▲ +" : "▼ -"}${f.weight_percentage}%</span>
          </div>`;
        }).join("");
      } else {
        mlRes = ClientML.trainKNN(currentDataset, target, 5);
        const knnOut = mlRes.predict(inputs);
        predictedValue = `${knnOut.predictedLabel} (${knnOut.confidencePct}%)`;
        metricLabel = `Test Accuracy = ${mlRes.metrics.accuracyPct}%`;
        $("pred-explanation").textContent = `Evaluated K-Nearest Neighbors (K=${mlRes.k}) across ${mlRes.trainCount} train / ${mlRes.testCount} test records.`;
        factorsHtml = knnOut.neighbors.map((nb) => `<div class="factor-item">
          <span><strong>Nearest Row #${nb.rowNumber}</strong> (Class: ${escapeHtml(nb.label)})</span>
          <span class="factor-positive">dist = ${nb.distance}</span>
        </div>`).join("");
      }

      $("pred-value").textContent = String(predictedValue);
      $("pred-confidence").textContent = metricLabel;
      $("pred-type").textContent = mlRes.algorithm;
      $("pred-factors-list").innerHTML = factorsHtml;
      $("pred-advice-text").textContent = "Computed locally in <20ms using pure JavaScript ML. Add an API key in Settings to append AI business commentary.";
      $("prediction-result-box").style.display = "block";

      // Optional Hybrid BYO-API-Key strategic commentary if key is saved
      const aiCfg = await AiEngine.getStoredConfig();
      if (aiCfg.apiKey) {
        $("pred-advice-text").textContent = "Generating AI business interpretation from your local ML metrics...";
        try {
          const aiNote = await AiEngine.explainMlPrediction({
            algorithm: mlRes.algorithm,
            targetCol: target,
            predictedValue,
            metrics: mlRes.metrics,
            featureImportance: mlRes.featureImportance
          }, inputs);
          if (aiNote.executive_explanation) {
            $("pred-explanation").textContent += ` ${aiNote.executive_explanation}`;
          }
          if (aiNote.what_if_advice) {
            $("pred-advice-text").textContent = aiNote.what_if_advice;
          }
        } catch (aiErr) {
          $("pred-advice-text").textContent = `Local ML completed cleanly (AI commentary skipped: ${aiErr.message}).`;
        }
      }
    } catch (err) {
      showToast(`ML Prediction Error: ${err.message}`, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "⚡ Train ML & Predict";
    }
  });

  $("btn-generate-ai-dossier").addEventListener("click", async () => {
    if (!currentDataset) return;
    const btn = $("btn-generate-ai-dossier");
    btn.disabled = true; btn.textContent = "⏳ Analyzing with AI...";
    try {
      const data = await AiEngine.analyzeDataset(currentDataset.columns, currentDataset.rows, currentDataset.title);
      $("dossier-domain").textContent = data.industry_domain || "Domain";
      $("dossier-confidence").textContent = `${data.confidence_score || 95}% Confidence`;
      $("dossier-summary").textContent = data.executive_summary || "";
      $("dossier-findings").innerHTML = (data.key_findings || []).map((f) => `<li>${escapeHtml(f)}</li>`).join("");
      $("dossier-risks").innerHTML = (data.anomalies_or_risks || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("");
      $("dossier-recommendations").innerHTML = (data.strategic_recommendations || []).map((rec) => `
        <div class="rec-item">
          <div><span class="rec-priority ${(rec.priority || "medium").toLowerCase()}">${escapeHtml(rec.priority || "ACTION")}</span><span class="rec-title">${escapeHtml(rec.action || "")}</span></div>
          <div class="rec-detail">${escapeHtml(rec.detail || "")}</div>
        </div>
      `).join("");
      $("ai-dossier-result").style.display = "block";
    } catch (err) {
      showToast(`AI Analysis Error: ${err.message}`, "error");
    } finally {
      btn.disabled = false; btn.textContent = "✨ Generate AI Analysis & Recommendations";
    }
  });

  async function submitQaQuestion(qText) {
    const q = (qText || $("input-dataset-question").value).trim();
    if (!q || !currentDataset) return;
    const thread = $("qa-chat-thread");
    const uBubble = document.createElement("div");
    uBubble.className = "chat-msg user";
    uBubble.textContent = q;
    thread.appendChild(uBubble);
    $("input-dataset-question").value = "";
    thread.scrollTop = thread.scrollHeight;

    const btn = $("btn-ask-data-question");
    btn.disabled = true; btn.textContent = "...";
    try {
      const res = await AiEngine.askQuestion(currentDataset.columns, currentDataset.rows, q);
      const aBubble = document.createElement("div");
      aBubble.className = "chat-msg ai";
      aBubble.innerHTML = `<strong>AI:</strong> ${escapeHtml(res.answer || "")}`;
      thread.appendChild(aBubble);
      thread.scrollTop = thread.scrollHeight;
    } catch (err) {
      showToast(`Q&A Error: ${err.message}`, "error");
    } finally {
      btn.disabled = false; btn.textContent = "Ask";
    }
  }

  $("btn-ask-data-question").addEventListener("click", () => submitQaQuestion());
  $("input-dataset-question").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitQaQuestion();
  });
  $("btn-clear-qa-chat").addEventListener("click", () => { $("qa-chat-thread").innerHTML = ""; });
  document.querySelectorAll("#qa-suggestion-chips .chip-btn").forEach((chip) => {
    chip.addEventListener("click", () => submitQaQuestion(chip.dataset.q));
  });

  // Built-In 1-Click Sample Datasets
  document.querySelectorAll("#sample-dataset-chips .chip-btn").forEach((chip) => {
    chip.addEventListener("click", () => {
      const kind = chip.dataset.sample;
      let ds;
      if (kind === "sales") {
        const regions = ["North", "South", "East", "West"];
        const cats = ["Electronics", "Appliances", "Furniture", "Office"];
        const rows = Array.from({ length: 40 }, (_, i) => {
          const u = 5 + ((i * 7) % 45);
          const p = 50 + ((i * 35) % 400);
          const d = [0, 5, 10, 15][i % 4];
          const rev = Math.round(u * p * (1 - d / 100));
          return [regions[i % 4], cats[(i + 1) % 4], u, p, d, rev];
        });
        ds = { id: "sample_sales", title: "Demo Retail Sales", columns: ["Region", "Category", "Units_Sold", "Unit_Price", "Discount_Pct", "Total_Revenue"], rows, rowCount: rows.length, colCount: 6, sample: rows.slice(0, 5) };
      } else if (kind === "students") {
        const rows = Array.from({ length: 30 }, (_, i) => {
          const hrs = Math.round((2 + (i % 10) * 0.9) * 10) / 10;
          const att = 65 + ((i * 5) % 35);
          const mid = 50 + ((i * 9) % 48);
          const fin = Math.min(100, Math.round(hrs * 3.1 + att * 0.35 + mid * 0.4));
          return [`STU_${101 + i}`, hrs, att, mid, fin];
        });
        ds = { id: "sample_students", title: "Demo Student Scores", columns: ["Student_ID", "Study_Hours", "Attendance_Pct", "Midterm_Score", "Final_Score"], rows, rowCount: rows.length, colCount: 5, sample: rows.slice(0, 5) };
      } else {
        const contracts = ["Month-to-Month", "One Year", "Two Year"];
        const rows = Array.from({ length: 30 }, (_, i) => {
          const ten = 1 + ((i * 3) % 48);
          const chg = 35 + ((i * 11) % 85);
          const tix = (i * 2) % 7;
          const ctr = contracts[i % 3];
          const churned = (ctr === "Month-to-Month" && tix >= 3) || ten < 6 ? "Yes" : "No";
          return [`CUST_${201 + i}`, ten, chg, tix, ctr, churned];
        });
        ds = { id: "sample_churn", title: "Demo Customer Churn", columns: ["Customer_ID", "Tenure_Months", "Monthly_Charge", "Support_Tickets", "Contract", "Churned"], rows, rowCount: rows.length, colCount: 6, sample: rows.slice(0, 5) };
      }
      loadDataset(ds, true);
      showToast(`Loaded "${ds.title}" (${ds.rowCount} rows)`, "success");
      switchToTab("tab-analytics");
    });
  });

  // ─────────────────────────────────────────────
  // 10. Optional Server Bridge
  // ─────────────────────────────────────────────
  $("btn-ping-server").addEventListener("click", () => {
    serverUrl = $("input-server-url").value.trim().replace(/\/$/, "");
    chrome.storage.local.set({ serverUrl });
    $("bridge-status-text").textContent = "⏳ Waking cloud server...";
    fetch(`${serverUrl}/health`).then((r) => r.json()).then(() => {
      $("bridge-status-text").textContent = `🟢 Connected to ${serverUrl}`;
    }).catch(() => {
      $("bridge-status-text").textContent = `🟡 Offline (Running Standalone in Extension)`;
    });
  });

  $("btn-sync-to-server").addEventListener("click", () => {
    if (!currentDataset) return showToast("Load a dataset first.", "info");
    serverUrl = $("input-server-url").value.trim().replace(/\/$/, "");
    chrome.storage.local.set({ serverUrl });
    fetch(`${serverUrl}/api/datasets/import_extracted`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: currentDataset.title, columns: currentDataset.columns, rows: currentDataset.rows })
    }).then((r) => r.json()).then((d) => {
      if (d.success) showStatusMsg($("sync-result"), `✓ Synced to server as ${d.filename}`, true);
      else showStatusMsg($("sync-result"), `Sync Error: ${d.error}`, false);
    }).catch((e) => showStatusMsg($("sync-result"), `Server unreachable (${e.message})`, false));
  });

  // ─────────────────────────────────────────────
  // 11. Boot & Live Auto-Sync from Downloads
  // ─────────────────────────────────────────────
  async function consumePendingXlsxDownload() {
    chrome.storage.local.get(["pending_xlsx_download"], async (res) => {
      const pending = res.pending_xlsx_download;
      if (!pending || !pending.base64 || typeof ClientXlsx === "undefined") return;
      chrome.storage.local.remove("pending_xlsx_download");
      try {
        const bin = atob(pending.base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const sheets = await ClientXlsx.parseWorkbook(bytes.buffer, pending.title || "Downloaded Excel");
        if (sheets && sheets.length > 0) {
          sheets.slice(1).forEach((sh) => saveToWarehouse(sh));
          loadDataset(sheets[0], true);
          showToast(`Auto-loaded downloaded Excel "${sheets[0].title}" (${sheets[0].rowCount} rows)!`, "success");
          switchToTab("tab-analytics");
        }
      } catch (err) {
        showToast(`Could not auto-parse downloaded .xlsx: ${err.message}`, "error");
      }
    });
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (changes.pending_xlsx_download && changes.pending_xlsx_download.newValue) {
      consumePendingXlsxDownload();
    }
    if (changes.current_dataset && changes.current_dataset.newValue) {
      const incoming = changes.current_dataset.newValue;
      if (!currentDataset || incoming.id !== currentDataset.id) {
        loadDataset(incoming, false);
        renderWarehouseList();
        showToast(`Auto-loaded "${incoming.title}" (${incoming.rowCount} rows × ${incoming.colCount} cols) in AetherBI!`, "success");
        switchToTab("tab-analytics");
      }
    }
  });

  chrome.storage.local.get(["current_dataset", "serverUrl"], (res) => {
    if (res.serverUrl && res.serverUrl !== "http://127.0.0.1:5000") {
      serverUrl = res.serverUrl;
    }
    if ($("input-server-url")) $("input-server-url").value = serverUrl;
    if (res.current_dataset) loadDataset(res.current_dataset, false);
    consumePendingXlsxDownload();
  });
  initActiveTab();

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }
});
