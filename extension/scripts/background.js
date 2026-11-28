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

  // 6. Ping AetherBI server health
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
