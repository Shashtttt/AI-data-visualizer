/**
 * AetherBI Chrome Extension - Background Service Worker (Manifest V3)
 */

const DEFAULT_SERVER_URL = "https://ai-data-visualizer-1.onrender.com";

function isRestrictedTabUrl(url = "") {
  return (
    !url ||
    url.startsWith("chrome://") ||
    url.startsWith("chrome-extension://") ||
    url.startsWith("edge://") ||
    url.startsWith("about:") ||
    url.startsWith("devtools://") ||
    url.startsWith("view-source:") ||
    url.startsWith("https://chrome.google.com/webstore") ||
    url.startsWith("https://chromewebstore.google.com")
  );
}

async function scanAllFramesOnTab(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (!tab || isRestrictedTabUrl(tab.url || "")) {
    return { restricted: true, count: 0, tables: [], pageTitle: tab?.title || "", url: tab?.url || "" };
  }

  // Inject content script & styles into any frames where it isn't loaded yet (e.g., already-open tabs after extension reload)
  let needsInject = false;
  try {
    const probes = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: () => typeof window.__aetherbiScanTables === "function"
    });
    needsInject = !probes || probes.some((p) => !p.result);
  } catch (e) {
    needsInject = true;
  }

  if (needsInject) {
    await chrome.scripting.insertCSS({
      target: { tabId, allFrames: true },
      files: ["scripts/content.css"]
    }).catch(() => {});
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ["scripts/content.js"]
    });
  }

  const results = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: () => ({
      tables: typeof window.__aetherbiScanTables === "function" ? window.__aetherbiScanTables() : [],
      hasCanvasSheet: typeof window.__aetherbiDetectCanvasSheet === "function" ? window.__aetherbiDetectCanvasSheet() : false
    })
  });

  const seen = new Set();
  const merged = [];
  let hasCanvasSheet = false;
  for (const frameRes of results || []) {
    const payload = frameRes.result || {};
    if (payload.hasCanvasSheet) hasCanvasSheet = true;
    const list = Array.isArray(payload.tables) ? payload.tables : [];
    for (const tbl of list) {
      if (!tbl || !tbl.columns || !tbl.rows) continue;
      const sig = `${tbl.columns.join("|")}::${(tbl.rows || []).slice(0, 3).map((r) => r.join("|")).join(";;")}`;
      if (!seen.has(sig)) {
        seen.add(sig);
        merged.push(tbl);
      }
    }
  }

  // Prioritize richest data tables (more cells) first
  merged.sort((a, b) => (b.rowCount * b.colCount) - (a.rowCount * a.colCount));

  if (merged.length > 0) {
    chrome.action.setBadgeText({ tabId, text: String(merged.length) });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#1d6fe8" });
  } else {
    chrome.action.setBadgeText({ tabId, text: "" });
  }

  return {
    restricted: false,
    count: merged.length,
    tables: merged,
    hasCanvasSheet,
    pageTitle: tab.title || "",
    url: tab.url || ""
  };
}

async function startInspectorOnTab(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (!tab || isRestrictedTabUrl(tab.url || "")) {
    return { status: "restricted" };
  }
  await chrome.scripting.insertCSS({
    target: { tabId, allFrames: true },
    files: ["scripts/content.css"]
  }).catch(() => {});
  await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    files: ["scripts/content.js"]
  }).catch(() => {});
  await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: () => {
      if (typeof window.__aetherbiStartInspector === "function") {
        window.__aetherbiStartInspector();
      }
    }
  });
  return { status: "inspector_started" };
}

// Initialize extension settings and context menus
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["serverUrl", "history_datasets"], (res) => {
    if (!res.serverUrl || res.serverUrl === "http://127.0.0.1:5000") {
      chrome.storage.local.set({ serverUrl: DEFAULT_SERVER_URL });
    }
    if (!res.history_datasets) {
      chrome.storage.local.set({ history_datasets: [] });
    }
  });

  // Create Context Menus
  chrome.contextMenus.create({
    id: "aetherbi-inspect-table",
    title: "AetherBI: Inspect & Extract Table",
    contexts: ["page", "selection"]
  });

  chrome.contextMenus.create({
    id: "aetherbi-open-sidepanel",
    title: "AetherBI: Open Side Panel Workspace",
    contexts: ["all"]
  });
});

// Handle Context Menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "aetherbi-open-sidepanel") {
    if (tab && tab.id) {
      chrome.sidePanel.open({ tabId: tab.id });
    }
  } else if (info.menuItemId === "aetherbi-inspect-table") {
    if (tab && tab.id) {
      chrome.tabs.sendMessage(tab.id, { action: "START_TABLE_INSPECTOR" });
    }
  }
});

// Message hub between Content Scripts, Popup, and Side Panel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // 1. Table count detected by content script -> update badge
  if (message.action === "TABLES_DETECTED") {
    const tabId = sender.tab ? sender.tab.id : null;
    const count = message.count || 0;
    if (tabId) {
      if (count > 0) {
        chrome.action.setBadgeText({ tabId, text: String(count) });
        chrome.action.setBadgeBackgroundColor({ tabId, color: "#6366f1" });
      } else {
        chrome.action.setBadgeText({ tabId, text: "" });
      }
    }
    sendResponse({ status: "ok" });
    return true;
  }

  // 2. Open Side Panel request from popup or content script
  if (message.action === "OPEN_SIDE_PANEL") {
    const targetTabId = message.tabId || (sender.tab ? sender.tab.id : null);
    if (targetTabId) {
      chrome.sidePanel.open({ tabId: targetTabId })
        .then(() => sendResponse({ status: "success" }))
        .catch((err) => sendResponse({ status: "error", error: err.message }));
      return true;
    }
    sendResponse({ status: "error", error: "No active tab found" });
    return true;
  }

  // 3. Save extracted dataset into storage
  if (message.action === "SAVE_EXTRACTED_DATASET") {
    const dataset = message.dataset;
    chrome.storage.local.get(["history_datasets"], (res) => {
      let history = res.history_datasets || [];
      // Prepend and limit to 15 items
      history = [dataset, ...history.filter(item => item.id !== dataset.id)].slice(0, 15);
      chrome.storage.local.set({
        current_dataset: dataset,
        history_datasets: history
      }, () => {
        sendResponse({ status: "saved", count: history.length });
      });
    });
    return true;
  }

  // 4. Scan all frames of active tab (auto-injects if already-open tab missed extension reload)
  if (message.action === "SCAN_TAB_TABLES_ALL_FRAMES") {
    const targetTabId = message.tabId || (sender.tab ? sender.tab.id : null);
    if (!targetTabId) {
      sendResponse({ count: 0, tables: [], restricted: true });
      return true;
    }
    scanAllFramesOnTab(targetTabId)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ count: 0, tables: [], error: err.message }));
    return true;
  }

  // 5. Start Point & Click Inspector across all frames (with auto-inject)
  if (message.action === "START_TAB_INSPECTOR") {
    const targetTabId = message.tabId || (sender.tab ? sender.tab.id : null);
    if (!targetTabId) {
      sendResponse({ status: "error" });
      return true;
    }
    startInspectorOnTab(targetTabId)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ status: "error", error: err.message }));
    return true;
  }

  // 6. Save downloaded CSV/TSV/XLSX captured by download hook or browser downloads
  if (message.action === "SAVE_DOWNLOADED_FILE") {
    handleCapturedDownloadDataUrl(
      message.filename,
      message.dataUrl,
      sender.tab ? sender.tab.id : null
    )
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ status: "error", error: err.message }));
    return true;
  }

  // 7. Open Side Panel or Full-Tab Studio when user clicks "Show in AetherBI" banner
  if (message.action === "OPEN_STUDIO_WORKSPACE") {
    const targetTabId = message.tabId || (sender.tab ? sender.tab.id : null);
    const openFullTab = () => {
      chrome.tabs.create({ url: chrome.runtime.getURL("sidepanel/sidepanel.html?full=1") });
    };
    if (targetTabId && chrome.sidePanel && chrome.sidePanel.open) {
      chrome.sidePanel
        .open({ tabId: targetTabId })
        .then(() => sendResponse({ status: "sidepanel_opened" }))
        .catch(() => {
          openFullTab();
          sendResponse({ status: "tab_opened" });
        });
    } else {
      openFullTab();
      sendResponse({ status: "tab_opened" });
    }
    return true;
  }

  // 8. Ping AetherBI server health
  if (message.action === "CHECK_SERVER_HEALTH") {
    chrome.storage.local.get(["serverUrl"], (res) => {
      const serverUrl = res.serverUrl || DEFAULT_SERVER_URL;
      fetch(`${serverUrl}/health`, { method: "GET" })
        .then((res) => res.json())
        .then((data) => {
          sendResponse({ online: true, serverUrl, data });
        })
        .catch((err) => {
          sendResponse({ online: false, serverUrl, error: err.message });
        });
    });
    return true; // Keep channel open for async response
  }
});

// ─────────────────────────────────────────────
// Automatic CSV/TSV/XLSX Download Capture (ChatGPT & Web Downloads)
// ─────────────────────────────────────────────
const recentCapturedFiles = new Map();

function markCapturedFile(name = "") {
  const key = String(name).split(/[/\\]/).pop().toLowerCase();
  if (!key) return;
  recentCapturedFiles.set(key, Date.now());
  for (const [k, ts] of recentCapturedFiles.entries()) {
    if (Date.now() - ts > 15000) recentCapturedFiles.delete(k);
  }
}

function wasRecentlyCaptured(name = "") {
  const key = String(name).split(/[/\\]/).pop().toLowerCase();
  const ts = recentCapturedFiles.get(key);
  return ts && (Date.now() - ts < 10000);
}

function parseCsvOrTsvText(text, defaultTitle = "Downloaded Dataset") {
  if (!text || !text.trim()) return null;
  const cleanText = text.replace(/^\uFEFF/, "");
  const lines = [];
  let curRow = [];
  let curVal = "";
  let inQuotes = false;

  // Detect delimiter on first line
  const firstLine = cleanText.split(/\r?\n/)[0] || "";
  const delim = firstLine.includes("\t") ? "\t" : (firstLine.includes(";") && !firstLine.includes(",") ? ";" : ",");

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];
    if (ch === '"') {
      if (inQuotes && next === '"') {
        curVal += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delim && !inQuotes) {
      curRow.push(curVal.trim());
      curVal = "";
    } else if ((ch === "\r" || ch === "\n") && !inQuotes) {
      if (ch === "\r" && next === "\n") i++;
      curRow.push(curVal.trim());
      if (curRow.some((v) => v !== "")) lines.push(curRow);
      curRow = [];
      curVal = "";
    } else {
      curVal += ch;
    }
  }
  curRow.push(curVal.trim());
  if (curRow.some((v) => v !== "")) lines.push(curRow);

  if (lines.length < 2 || lines[0].length < 2) return null;

  const counts = {};
  const headers = lines[0].map((h, idx) => {
    const base = h || `Col_${idx + 1}`;
    if (counts[base]) {
      counts[base]++;
      return `${base}_${counts[base]}`;
    }
    counts[base] = 1;
    return base;
  });

  const rows = lines.slice(1).map((r) => {
    const out = r.slice(0, headers.length);
    while (out.length < headers.length) out.push("");
    return out;
  });

  return {
    id: `dl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: "Downloaded CSV/TSV",
    title: defaultTitle,
    columns: headers,
    rows,
    rowCount: rows.length,
    colCount: headers.length,
    sample: rows.slice(0, 5)
  };
}

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function saveParsedDownloadAndNotify(dataset, filename, tabId) {
  await new Promise((resolve) => {
    chrome.storage.local.get(["history_datasets"], (res) => {
      let history = res.history_datasets || [];
      history = [dataset, ...history.filter((item) => item.title !== dataset.title)].slice(0, 15);
      chrome.storage.local.set({ current_dataset: dataset, history_datasets: history }, resolve);
    });
  });

  if (tabId) {
    chrome.action.setBadgeText({ tabId, text: "NEW" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#15803d" });
    chrome.tabs.sendMessage(tabId, {
      action: "SHOW_DOWNLOAD_SAVED_BANNER",
      filename,
      title: dataset.title,
      subtitle: `${dataset.rowCount.toLocaleString()} rows × ${dataset.colCount} cols saved in AetherBI`
    }).catch(() => {});
  }
}

async function processDownloadedBase64(filename, b64, tabId) {
  const cleanName = String(filename || "Downloaded_Dataset")
    .split(/[/\\]/).pop()
    .replace(/\.[^/.]+$/, "");
  markCapturedFile(filename);

  if (String(filename).toLowerCase().endsWith(".xlsx")) {
    await new Promise((resolve) => {
      chrome.storage.local.set(
        {
          pending_xlsx_download: {
            filename: String(filename).split(/[/\\]/).pop(),
            title: cleanName,
            base64: b64,
            ts: Date.now()
          }
        },
        resolve
      );
    });
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        action: "SHOW_DOWNLOAD_SAVED_BANNER",
        filename,
        title: cleanName,
        subtitle: "Excel .xlsx captured — click to open & parse in AetherBI"
      }).catch(() => {});
    }
    return { status: "xlsx_queued" };
  }

  const text = new TextDecoder("utf-8").decode(base64ToUint8Array(b64));
  const dataset = parseCsvOrTsvText(text, cleanName);
  if (!dataset) return { status: "ignored_not_tabular" };

  await saveParsedDownloadAndNotify(dataset, filename, tabId);
  return { status: "saved", rows: dataset.rowCount, cols: dataset.colCount };
}

async function handleCapturedDownloadDataUrl(filename, dataUrl = "", tabId) {
  const idx = dataUrl.indexOf(",");
  if (idx === -1) return { status: "invalid_data_url" };
  const b64 = dataUrl.slice(idx + 1);
  return processDownloadedBase64(filename, b64, tabId);
}

if (chrome.downloads && chrome.downloads.onChanged) {
  chrome.downloads.onChanged.addListener(async (delta) => {
    if (!delta.state || delta.state.current !== "complete") return;
    try {
      const items = await chrome.downloads.search({ id: delta.id });
      const item = items && items[0];
      if (!item || !item.filename) return;
      if (!/\.(csv|tsv|xlsx)$/i.test(item.filename)) return;
      if (item.fileSize && item.fileSize > 15 * 1024 * 1024) return;
      if (wasRecentlyCaptured(item.filename)) return;

      const dlUrl = item.finalUrl || item.url || "";
      if (!/^https?:\/\//i.test(dlUrl)) return;

      const tabs = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
      const activeTabId = tabs && tabs[0] ? tabs[0].id : null;

      let b64 = null;
      try {
        const res = await fetch(dlUrl);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let binary = "";
          const chunk = 0x8000;
          for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
          }
          b64 = btoa(binary);
        }
      } catch (_e) {}

      // Retry via originating tab's authenticated browser session if direct fetch needed cookies
      if (!b64 && activeTabId) {
        const tabRes = await chrome.tabs
          .sendMessage(activeTabId, { action: "FETCH_AUTH_URL_AS_TEXT", url: dlUrl })
          .catch(() => null);
        if (tabRes && tabRes.ok && tabRes.base64) {
          b64 = tabRes.base64;
        }
      }

      if (b64) {
        await processDownloadedBase64(item.filename, b64, activeTabId);
      }
    } catch (_err) {}
  });
}
