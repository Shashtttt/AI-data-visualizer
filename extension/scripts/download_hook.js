/**
 * AetherBI MAIN-World Download Hook
 * Captures client-side Blob CSV/TSV/XLSX exports (such as ChatGPT's interactive
 * spreadsheet viewer Download button) before the temporary blob URL is revoked.
 */
(() => {
  if (window.__aetherbiDownloadHookLoaded) return;
  window.__aetherbiDownloadHookLoaded = true;

  const MAX_BYTES = 15 * 1024 * 1024;
  const blobRegistry = new Map();

  function isTabularFile(filename = "", mime = "") {
    const f = String(filename).toLowerCase();
    const m = String(mime).toLowerCase();
    if (/\.(csv|tsv|xlsx)(\?|$)/.test(f)) return true;
    if (
      m.includes("csv") ||
      m.includes("tab-separated") ||
      m.includes("spreadsheetml") ||
      m.includes("ms-excel")
    ) {
      return true;
    }
    return false;
  }

  function emitBlobCapture(blob, filename) {
    if (!blob || blob.size === 0 || blob.size > MAX_BYTES) return;
    try {
      const reader = new FileReader();
      reader.onload = () => {
        window.postMessage(
          {
            source: "aetherbi-download-hook",
            filename: filename || "chatgpt_dataset.csv",
            mime: blob.type || "",
            dataUrl: reader.result
          },
          "*"
        );
      };
      reader.readAsDataURL(blob);
    } catch (_e) {
      // Safe fallback
    }
  }

  // Track URL.createObjectURL(blob)
  const origCreateObjectURL = URL.createObjectURL;
  URL.createObjectURL = function (obj) {
    const url = origCreateObjectURL.apply(this, arguments);
    try {
      if (obj instanceof Blob && obj.size > 0 && obj.size <= MAX_BYTES) {
        blobRegistry.set(url, { blob: obj, ts: Date.now() });
        if (blobRegistry.size > 15) {
          const oldestKey = blobRegistry.keys().next().value;
          blobRegistry.delete(oldestKey);
        }
      }
    } catch (_e) {}
    return url;
  };

  function inspectAnchor(a) {
    if (!a || typeof a.getAttribute !== "function") return;
    const href = a.getAttribute("href") || a.href || "";
    const downloadName = a.getAttribute("download") || a.download || "";
    const rec = href.startsWith("blob:") ? blobRegistry.get(href) : null;
    if (rec && isTabularFile(downloadName || a.textContent || "", rec.blob.type)) {
      const safeName = downloadName || (rec.blob.type.includes("spreadsheetml") ? "chatgpt_sheet.xlsx" : "chatgpt_sheet.csv");
      emitBlobCapture(rec.blob, safeName);
    }
  }

  document.addEventListener(
    "click",
    (e) => {
      const a = e.target && typeof e.target.closest === "function" ? e.target.closest("a") : null;
      if (a) inspectAnchor(a);
    },
    true
  );

  const origAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    try {
      inspectAnchor(this);
    } catch (_e) {}
    return origAnchorClick.apply(this, arguments);
  };
})();
