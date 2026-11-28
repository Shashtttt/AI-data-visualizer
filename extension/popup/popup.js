/**
 * AetherBI Popup Controller — Light Whitish-Blue UI + Front-Page Extracted DOM Table Preview
 */

document.addEventListener("DOMContentLoaded", async () => {
  const statusBadge = document.getElementById("server-status-badge");
  const statusText = statusBadge.querySelector(".status-text");
  const pageTableCount = document.getElementById("page-table-count");
  const pageTableSummary = document.getElementById("page-table-summary");
  const previewBox = document.getElementById("popup-dom-preview-box");
  const previewThead = document.getElementById("popup-dom-thead");
  const previewTbody = document.getElementById("popup-dom-tbody");
  const btnDownloadCsv = document.getElementById("btn-popup-download-csv");
  const popupAiStatus = document.getElementById("popup-ai-status");
  const btnInspect = document.getElementById("btn-inspect-table");
  const btnPopupPaste = document.getElementById("btn-popup-paste");
  const btnOpenSidepanel = document.getElementById("btn-open-sidepanel");
  const btnOpenFullStudio = document.getElementById("btn-open-full-studio");
  const btnOpenWebapp = document.getElementById("btn-open-webapp");
  const historyList = document.getElementById("history-list");
  const historyCount = document.getElementById("history-count");
  const linkOptions = document.getElementById("link-options");

  let activeTab = null;
  let serverUrl = "https://ai-data-visualizer-1.onrender.com";
  let topExtractedTable = null;

  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) activeTab = tabs[0];
  } catch (err) {
    console.error("Tab query failed:", err);
  }

  // AI Engine Key Status
  if (typeof AiEngine !== "undefined") {
    AiEngine.getStoredConfig().then((cfg) => {
      if (cfg.apiKey) {
        popupAiStatus.textContent = cfg.provider === "openai" ? "ML + OpenAI Ready ✓" : "ML + Gemini Ready ✓";
      } else {
        popupAiStatus.textContent = "Local JS ML Ready";
      }
    });
  }

  // Server Health Pill
  chrome.runtime.sendMessage({ action: "CHECK_SERVER_HEALTH" }, (res) => {
    if (res && res.online) {
      serverUrl = res.serverUrl || serverUrl;
      statusBadge.className = "status-badge online";
      statusText.textContent = "Live • Server Sync";
    } else {
      statusBadge.className = "status-badge online";
      statusText.textContent = "Live Preview";
    }
  });

  // Render Live Extracted DOM Table right on the Popup Front Page
  function renderPopupTablePreview(tbl) {
    if (!tbl || !tbl.columns || !tbl.rows) return;
    topExtractedTable = tbl;
    previewBox.style.display = "block";
    btnDownloadCsv.style.display = "inline-flex";

    previewThead.innerHTML = `<tr>${tbl.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`;
    previewTbody.innerHTML = tbl.rows.slice(0, 5).map((r) =>
      `<tr>${tbl.columns.map((_, ci) => `<td>${escapeHtml(String(r[ci] ?? ""))}</td>`).join("")}</tr>`
    ).join("");
  }

  if (activeTab && activeTab.id) {
    chrome.runtime.sendMessage({ action: "SCAN_TAB_TABLES_ALL_FRAMES", tabId: activeTab.id }, (response) => {
      if (chrome.runtime.lastError || !response) {
        pageTableCount.textContent = "0 Tables";
        pageTableSummary.textContent = "Could not scan this page. Try Pick Table or Paste Table.";
        return;
      }

      if (response.restricted) {
        pageTableCount.textContent = "0 Tables";
        pageTableSummary.textContent = "Browser internal page — open any website or ERP tab to extract tables.";
        if (btnInspect) btnInspect.disabled = true;
        return;
      }

      const count = response.count || 0;
      pageTableCount.textContent = `${count} Table${count === 1 ? "" : "s"}`;

      if (count > 0) {
        const topTable = response.tables[0];
        pageTableSummary.textContent = response.hasCanvasSheet
          ? `${topTable.title} (${topTable.rowCount}×${topTable.colCount}) • Canvas sheet open: Download CSV/XLSX & drop in Studio`
          : `${topTable.title} (${topTable.rowCount} rows × ${topTable.colCount} cols)`;
        renderPopupTablePreview(topTable);
        chrome.runtime.sendMessage({ action: "SAVE_EXTRACTED_DATASET", dataset: topTable });
      } else {
        pageTableSummary.textContent = response.hasCanvasSheet
          ? "Canvas spreadsheet detected: Click ⬇ Download on page and drop .CSV/.XLSX in Studio, or Ctrl+C → Paste."
          : "No tables auto-detected. Click Pick Table or Paste Table.";
      }
    });
  }

  btnDownloadCsv.addEventListener("click", () => {
    if (!topExtractedTable) return;
    const esc = (v) => {
      const s = String(v ?? "").replace(/"/g, '""');
      return /[",\n\r]/.test(s) ? `"${s}"` : s;
    };
    const csv = [
      topExtractedTable.columns.map(esc).join(","),
      ...topExtractedTable.rows.map((r) => r.map(esc).join(","))
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(topExtractedTable.title || "extracted_table").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 35)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  btnInspect.addEventListener("click", () => {
    if (activeTab && activeTab.id) {
      chrome.runtime.sendMessage({ action: "START_TAB_INSPECTOR", tabId: activeTab.id }, () => window.close());
    }
  });

  if (btnPopupPaste) {
    btnPopupPaste.addEventListener("click", async () => {
      try {
        const text = await navigator.clipboard.readText();
        const parsed = parseDelimitedOrMarkdownText(text, "Pasted Table");
        if (parsed && parsed.rows.length >= 1) {
          chrome.storage.local.set({ current_dataset: parsed }, () => {
            if (activeTab && activeTab.id) {
              chrome.sidePanel.open({ tabId: activeTab.id }).then(() => window.close());
            }
          });
        } else {
          pageTableSummary.textContent = "Clipboard did not contain a CSV, TSV, or Markdown table.";
        }
      } catch (err) {
        const manual = prompt("Paste your table text (Markdown, TSV, or CSV) here:");
        if (manual) {
          const parsed = parseDelimitedOrMarkdownText(manual, "Pasted Table");
          if (parsed && parsed.rows.length >= 1) {
            chrome.storage.local.set({ current_dataset: parsed }, () => {
              if (activeTab && activeTab.id) {
                chrome.sidePanel.open({ tabId: activeTab.id }).then(() => window.close());
              }
            });
          }
        }
      }
    });
  }

  function parseDelimitedOrMarkdownText(text, defaultTitle = "Pasted Table") {
    if (!text || text.trim().length === 0) return null;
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
        return { id: `pasted_${Date.now()}`, title: defaultTitle, columns: headers, rows, rowCount: rows.length, colCount: headers.length, sample: rows.slice(0, 5) };
      }
    }

    const firstLine = rawLines[0];
    const delimiter = firstLine.includes("\t") ? "\t" : (firstLine.includes(";") ? ";" : ",");
    const parseLine = (line, delim) => {
      if (delim === "\t") return line.split("\t").map((s) => s.trim().replace(/^["']|["']$/g, ""));
      const result = []; let cur = ""; let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') inQuotes = !inQuotes;
        else if (c === delim && !inQuotes) { result.push(cur.trim()); cur = ""; }
        else cur += c;
      }
      result.push(cur.trim());
      return result;
    };

    const headers = parseLine(rawLines[0], delimiter);
    const rows = rawLines.slice(1).map((l) => parseLine(l, delimiter));
    if (headers.length >= 2 && rows.length >= 1) {
      return { id: `pasted_${Date.now()}`, title: defaultTitle, columns: headers, rows, rowCount: rows.length, colCount: headers.length, sample: rows.slice(0, 5) };
    }
    return null;
  }

  btnOpenSidepanel.addEventListener("click", () => {
    if (activeTab && activeTab.id) {
      chrome.sidePanel.open({ tabId: activeTab.id }).then(() => window.close());
    }
  });

  if (btnOpenFullStudio) {
    btnOpenFullStudio.addEventListener("click", () => {
      chrome.tabs.create({ url: chrome.runtime.getURL("sidepanel/sidepanel.html?full=1") });
    });
  }

  if (linkOptions) {
    linkOptions.addEventListener("click", (e) => {
      e.preventDefault();
      if (activeTab && activeTab.id) {
        chrome.sidePanel.open({ tabId: activeTab.id }).then(() => window.close());
      }
    });
  }

  btnOpenWebapp.addEventListener("click", () => {
    chrome.tabs.create({ url: serverUrl });
  });

  chrome.storage.local.get(["history_datasets"], (res) => {
    const history = res.history_datasets || [];
    historyCount.textContent = history.length;

    if (history.length > 0) {
      historyList.innerHTML = "";
      history.slice(0, 3).forEach((item) => {
        const itemEl = document.createElement("div");
        itemEl.className = "history-item";
        itemEl.innerHTML = `
          <div class="history-info">
            <span class="history-title">${escapeHtml(item.title || "Web Table")}</span>
            <span class="history-meta">${item.rowCount || 0} rows × ${item.colCount || 0} cols</span>
          </div>
          <span class="history-action">Open →</span>
        `;
        itemEl.addEventListener("click", () => {
          chrome.storage.local.set({ current_dataset: item }, () => {
            if (activeTab && activeTab.id) {
              chrome.sidePanel.open({ tabId: activeTab.id }).then(() => window.close());
            }
          });
        });
        historyList.appendChild(itemEl);
      });
    }
  });

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
});
