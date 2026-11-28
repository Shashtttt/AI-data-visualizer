/**
 * AetherBI Content Script - Universal Web Table Scraper & Inspector
 * Capable of detecting:
 * 1. Standard HTML <table> tags (including split scrollHead+scrollBody tables, Shadow DOM & nested frames)
 * 2. ARIA Grids & Modern Framework Tables (Angular Material mat-table, PrimeNG, AG-Grid, Handsontable, Tabulator, AntD, MUI)
 * 3. Visual CSS display:table / Flex / Grid ERP Tables
 * 4. ChatGPT & Claude Markdown Tables (| Col1 | Col2 | ... |---|---|...)
 */

(() => {
  if (window.__aetherbiContentLoaded) return;
  window.__aetherbiContentLoaded = true;

  let inspectorActive = false;
  let highlightedElement = null;
  let inspectorBadge = null;
  let scanDebounceTimer = null;

// ─────────────────────────────────────────────
// 1. Recursive Shadow DOM & Frame Query Helpers
// ─────────────────────────────────────────────

function queryAllDeep(selector, root = document) {
  let results = [];
  try {
    results = Array.from(root.querySelectorAll(selector));
  } catch (e) {
    results = [];
  }

  // Traverse into open Shadow Roots
  try {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node && node.shadowRoot) {
        results = results.concat(queryAllDeep(selector, node.shadowRoot));
      }
    }
  } catch (e) {
    // TreeWalker fallback
  }

  return results;
}

// ─────────────────────────────────────────────
// 2. Comprehensive Table Scanner
// ─────────────────────────────────────────────

function scanPageTables() {
  const discoveredTables = [];
  const seenSignatures = new Set();

  function registerTable(tbl) {
    if (!tbl || !tbl.columns || tbl.columns.length < 2 || !tbl.rows || tbl.rows.length < 1) {
      return;
    }
    // Signature to prevent duplicate counting (e.g. nested or shadow-replicated tables)
    const sig = `${tbl.columns.join("|")}::${tbl.rows.slice(0, 3).map(r => r.join("|")).join(";;")}`;
    if (seenSignatures.has(sig)) return;
    seenSignatures.add(sig);
    discoveredTables.push(tbl);
  }

  // ── A. Standard HTML <table> Elements (Deep DOM + Shadow DOM + Split Header/Body) ──
  const htmlTables = queryAllDeep("table");
  const consumedIndices = new Set();

  for (let i = 0; i < htmlTables.length; i++) {
    if (consumedIndices.has(i)) continue;
    const tableEl = htmlTables[i];
    const directRows = getDirectTableRows(tableEl);

    // Check for split fixed-header + scrollable-body table pairs (DataTables, PrimeNG, Bootstrap, Angular ERP)
    if (directRows.length === 1 && i + 1 < htmlTables.length) {
      const nextTableEl = htmlTables[i + 1];
      const nextRows = getDirectTableRows(nextTableEl);
      const headerCells = Array.from(directRows[0].cells || []);
      const nextHasOwnThead = nextTableEl.querySelector(":scope > thead tr") !== null;
      const nextFirstCells = nextRows.length > 0 ? Array.from(nextRows[0].cells || []) : [];

      if (
        headerCells.length >= 2 &&
        nextRows.length >= 1 &&
        !nextHasOwnThead &&
        Math.abs(headerCells.length - nextFirstCells.length) <= 2
      ) {
        const merged = parseSplitStandardTable(tableEl, nextTableEl, i);
        if (merged) {
          consumedIndices.add(i);
          consumedIndices.add(i + 1);
          registerTable(merged);
          continue;
        }
      }
    }

    if (directRows.length >= 2) {
      const parsed = parseStandardTable(tableEl, i);
      if (parsed) registerTable(parsed);
    }
  }

  // ── B. ARIA Grids, Angular Material, PrimeNG, Spreadsheets & Modern Web Tables ──
  const gridSelectors = [
    "[role='grid']",
    "[role='table']",
    "[role='treegrid']",
    "mat-table",
    ".mat-table",
    ".mat-mdc-table",
    ".p-datatable-table",
    ".ant-table",
    ".MuiTable-root",
    ".v-data-table",
    ".k-grid",
    ".htCore",
    ".ht_master table",
    ".ag-root",
    ".ag-body-viewport",
    ".tabulator-table",
    ".dataTable",
    "[data-testid*='canvas'] table",
    "[data-testid*='canvas'] [role='grid']",
    "aside table",
    "aside [role='grid']"
  ];

  const gridElements = queryAllDeep(gridSelectors.join(", "));
  gridElements.forEach((gridEl, idx) => {
    if (gridEl.tagName === "TABLE" && htmlTables.includes(gridEl)) return;
    const parsed = parseAriaOrDivGrid(gridEl, idx + htmlTables.length);
    if (parsed) registerTable(parsed);
  });

  // ── B2. Visual CSS display:table / Flexbox / Grid ERP Tables Fallback ──
  const visualDivTables = scanVisualDivTables(htmlTables.length + gridElements.length);
  visualDivTables.forEach(registerTable);

  // ── C. ChatGPT & Claude Markdown Tables + Pre/Code CSV/TSV Blocks ──
  const markdownContainers = queryAllDeep(
    ".markdown, [data-message-author-role='assistant'], [data-testid*='canvas'], aside, article, .prose, pre, code"
  );
  markdownContainers.forEach((container, idx) => {
    const mdTables = parseMarkdownTablesFromText(container, idx + 100);
    mdTables.forEach(registerTable);
  });

  const codeBlocks = queryAllDeep("pre, code");
  codeBlocks.forEach((block, idx) => {
    const codeTables = parseDelimitedCodeBlock(block, idx + 300);
    codeTables.forEach(registerTable);
  });

  // Notify background service worker of updated table count
  try {
    chrome.runtime.sendMessage({
      action: "TABLES_DETECTED",
      count: discoveredTables.length,
      url: window.location.href,
      title: document.title
    });
  } catch (e) {
    // Extension context might be reloaded
  }

  return discoveredTables;
}

// ─────────────────────────────────────────────
// 3. Parser A: Standard HTML <table> & Split Header/Body Pairs
// ─────────────────────────────────────────────

function getDirectTableRows(table) {
  try {
    if (table.rows && table.rows.length > 0) {
      return Array.from(table.rows);
    }
  } catch (e) {}
  return Array.from(table.querySelectorAll(":scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr, :scope > tr"));
}

function getRowCells(row) {
  try {
    if (row.cells && row.cells.length > 0) {
      return Array.from(row.cells);
    }
  } catch (e) {}
  return Array.from(row.querySelectorAll(":scope > th, :scope > td"));
}

function parseSplitStandardTable(headerTable, bodyTable, index = 0) {
  const headerRows = getDirectTableRows(headerTable);
  const bodyRows = getDirectTableRows(bodyTable);
  if (headerRows.length === 0 || bodyRows.length === 0) return null;

  let headers = getRowCells(headerRows[0]).map((c, i) => cleanCellText(c.innerText) || `Col_${i + 1}`);
  const dataRows = [];

  for (let r = 0; r < bodyRows.length; r++) {
    const cells = getRowCells(bodyRows[r]);
    if (cells.length === 0) continue;
    const rowData = cells.map((cell) => cleanCellText(cell.innerText));
    while (rowData.length < headers.length) rowData.push("");
    while (rowData.length > headers.length) headers.push(`Col_${headers.length + 1}`);
    if (rowData.some((v) => v !== "")) {
      dataRows.push(rowData);
    }
  }

  if (headers.length < 2 || dataRows.length < 1) return null;
  headers = deduplicateHeaders(headers);
  const title = extractTableTitle(headerTable, index);

  return {
    id: `table_split_${Date.now()}_${index}`,
    type: "HTML Table (Fixed Header)",
    title: sanitizeTitle(title),
    sourceUrl: window.location.href,
    columns: headers,
    rows: dataRows,
    rowCount: dataRows.length,
    colCount: headers.length,
    sample: dataRows.slice(0, 5),
    csvText: datasetToCsv({ columns: headers, rows: dataRows })
  };
}

function parseStandardTable(table, index = 0) {
  const rows = getDirectTableRows(table);
  if (rows.length < 2) return null;

  let headers = [];
  let dataRows = [];

  // Look for <thead> direct headers or first <tr> with <th>
  const theadRows = Array.from(table.querySelectorAll(":scope > thead > tr"));
  if (theadRows.length > 0) {
    const theadCells = getRowCells(theadRows[theadRows.length - 1]);
    if (theadCells.length > 0) {
      headers = theadCells.map((th, i) => getCellText(th) || `Col_${i + 1}`);
    }
  }

  let startRowIdx = theadRows.length;
  if (headers.length === 0 && rows.length > 0) {
    const firstRowCells = getRowCells(rows[0]);
    headers = firstRowCells.map((c, i) => getCellText(c) || `Col_${i + 1}`);
    startRowIdx = 1;
  }

  for (let r = startRowIdx; r < rows.length; r++) {
    const cells = getRowCells(rows[r]);
    if (cells.length === 0) continue;

    const rowData = cells.map((cell) => getCellText(cell));

    // Align length with headers
    while (rowData.length < headers.length) rowData.push("");
    while (rowData.length > headers.length) headers.push(`Col_${headers.length + 1}`);

    if (rowData.some((v) => v !== "")) {
      dataRows.push(rowData);
    }
  }

  headers = deduplicateHeaders(headers);
  const title = extractTableTitle(table, index);

  return {
    id: `table_html_${Date.now()}_${index}`,
    type: "HTML Table",
    title: sanitizeTitle(title),
    sourceUrl: window.location.href,
    columns: headers,
    rows: dataRows,
    rowCount: dataRows.length,
    colCount: headers.length,
    sample: dataRows.slice(0, 5),
    csvText: datasetToCsv({ columns: headers, rows: dataRows })
  };
}

// ─────────────────────────────────────────────
// 4. Parser B: ARIA Grids, Angular Material, PrimeNG & Div-based Grids
// ─────────────────────────────────────────────

function parseAriaOrDivGrid(container, index = 0) {
  let rowEls = Array.from(
    container.querySelectorAll("[role='row'], mat-row, .mat-row, .mat-mdc-row, .ag-row, .tabulator-row, .ht_master tbody tr")
  );
  if (rowEls.length < 2) {
    const directChildren = Array.from(container.children).filter((el) => el.children && el.children.length >= 2);
    if (directChildren.length >= 2) {
      rowEls = directChildren;
    }
  }

  if (rowEls.length < 2) return null;

  let headers = [];
  let dataRows = [];

  const headerCells = container.querySelectorAll(
    "[role='columnheader'], mat-header-cell, .mat-header-cell, .mat-mdc-header-cell, .ag-header-cell, thead th"
  );
  if (headerCells.length > 0) {
    headers = Array.from(headerCells).map((c, i) => getCellText(c) || `Col_${i + 1}`);
  }

  // Exclude header rows already consumed by columnheader lookup
  const bodyRowEls = headers.length > 0
    ? rowEls.filter((r) => !r.matches("mat-header-row, .mat-header-row, .mat-mdc-header-row") && !r.querySelector("[role='columnheader']"))
    : rowEls;

  let startIdx = 0;
  if (headers.length === 0 && bodyRowEls.length > 0) {
    const firstCells = Array.from(bodyRowEls[0].querySelectorAll("[role='gridcell'], [role='cell'], mat-cell, .mat-cell, .mat-mdc-cell, .ag-cell, td"));
    const cellList = firstCells.length >= 2 ? firstCells : Array.from(bodyRowEls[0].children);
    if (cellList.length >= 2) {
      headers = cellList.map((c, i) => getCellText(c) || `Col_${i + 1}`);
      startIdx = 1;
    }
  }

  for (let r = startIdx; r < bodyRowEls.length; r++) {
    const cells = Array.from(bodyRowEls[r].querySelectorAll("[role='gridcell'], [role='cell'], mat-cell, .mat-cell, .mat-mdc-cell, .ag-cell, td, [class*='cell']"));
    const cellList = cells.length >= 2 ? cells : Array.from(bodyRowEls[r].children);
    if (cellList.length === 0) continue;

    const rowData = cellList.map((c) => getCellText(c));
    while (rowData.length < headers.length) rowData.push("");
    while (rowData.length > headers.length) headers.push(`Col_${headers.length + 1}`);

    if (rowData.some((v) => v !== "")) {
      dataRows.push(rowData);
    }
  }

  if (headers.length < 2 || dataRows.length < 1) return null;

  headers = deduplicateHeaders(headers);
  const title = extractTableTitle(container, index, "Spreadsheet Grid");

  return {
    id: `table_grid_${Date.now()}_${index}`,
    type: "Spreadsheet Grid",
    title: sanitizeTitle(title),
    sourceUrl: window.location.href,
    columns: headers,
    rows: dataRows,
    rowCount: dataRows.length,
    colCount: headers.length,
    sample: dataRows.slice(0, 5),
    csvText: datasetToCsv({ columns: headers, rows: dataRows })
  };
}

function scanVisualDivTables(baseIdx = 0) {
  const results = [];
  const candidates = queryAllDeep("div, section, ul, tbody").filter((el) => {
    if (el.closest("nav, header, footer")) return false;
    if (!el.children || el.children.length < 3 || el.children.length > 250) return false;
    return true;
  });

  candidates.forEach((container, idx) => {
    const rows = Array.from(container.children).filter((ch) => {
      const style = window.getComputedStyle(ch);
      return style.display !== "none" && ch.children && ch.children.length >= 3;
    });
    if (rows.length < 3) return;

    const firstCount = rows[0].children.length;
    const matchingRows = rows.filter((r) => Math.abs(r.children.length - firstCount) <= 1);
    if (matchingRows.length < Math.max(3, Math.floor(rows.length * 0.75))) return;

    // Ensure children actually look like horizontal table cells (multiple non-empty text cells)
    const headers = Array.from(rows[0].children).map((c, i) => cleanCellText(c.innerText) || `Col_${i + 1}`);
    const dataRows = [];
    for (let r = 1; r < rows.length; r++) {
      const rowData = Array.from(rows[r].children).slice(0, headers.length).map((c) => cleanCellText(c.innerText));
      while (rowData.length < headers.length) rowData.push("");
      if (rowData.filter((v) => v !== "").length >= 2) {
        dataRows.push(rowData);
      }
    }
    if (headers.length >= 3 && dataRows.length >= 2) {
      results.push({
        id: `table_visual_${Date.now()}_${baseIdx + idx}`,
        type: "Visual Grid",
        title: sanitizeTitle(extractTableTitle(container, baseIdx + idx, "Portal Grid")),
        sourceUrl: window.location.href,
        columns: deduplicateHeaders(headers),
        rows: dataRows,
        rowCount: dataRows.length,
        colCount: headers.length,
        sample: dataRows.slice(0, 5),
        csvText: datasetToCsv({ columns: headers, rows: dataRows })
      });
    }
  });

  return results;
}

// ─────────────────────────────────────────────
// 5. Parser C: ChatGPT / Claude Markdown Tables & Pre/Code CSVs
// ─────────────────────────────────────────────

function parseMarkdownTablesFromText(element, baseIdx = 0) {
  const text = element.innerText || "";
  if (!text || text.length < 20 || !text.includes("|")) return [];

  const tables = [];
  const lines = text.split(/\r?\n/);
  let inTable = false;
  let currentHeaders = [];
  let currentRows = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Check if line is a pipe-delimited table line
    if (line.startsWith("|") && line.endsWith("|") && line.split("|").length >= 3) {
      const parts = line.split("|").slice(1, -1).map(cleanCellText);

      // Check if this is the separator line (e.g. |---|:---|---:|)
      const isSeparator = parts.every(p => /^:?-+:?$/.test(p.trim()));

      if (isSeparator && currentHeaders.length === 0 && i > 0) {
        // Previous line was the header!
        const prevLine = lines[i - 1].trim();
        if (prevLine.startsWith("|") && prevLine.endsWith("|")) {
          currentHeaders = prevLine.split("|").slice(1, -1).map((p, idx) => cleanCellText(p) || `Col_${idx + 1}`);
          inTable = true;
          continue;
        }
      }

      if (inTable && !isSeparator) {
        while (parts.length < currentHeaders.length) parts.push("");
        if (parts.some(p => p !== "")) {
          currentRows.push(parts);
        }
      }
    } else {
      // End of table block
      if (inTable && currentHeaders.length >= 2 && currentRows.length >= 2) {
        const title = `AI Generated Table ${tables.length + 1} (${document.title.slice(0, 25)})`;
        tables.push({
          id: `table_md_${Date.now()}_${baseIdx}_${tables.length}`,
          type: "Markdown Table",
          title: sanitizeTitle(title),
          sourceUrl: window.location.href,
          columns: deduplicateHeaders(currentHeaders),
          rows: currentRows,
          rowCount: currentRows.length,
          colCount: currentHeaders.length,
          sample: currentRows.slice(0, 5),
          csvText: datasetToCsv({ columns: currentHeaders, rows: currentRows })
        });
      }
      inTable = false;
      currentHeaders = [];
      currentRows = [];
    }
  }

  // Handle table ending at the last line
  if (inTable && currentHeaders.length >= 2 && currentRows.length >= 2) {
    const title = `AI Generated Table ${tables.length + 1} (${document.title.slice(0, 25)})`;
    tables.push({
      id: `table_md_${Date.now()}_${baseIdx}_${tables.length}`,
      type: "Markdown Table",
      title: sanitizeTitle(title),
      sourceUrl: window.location.href,
      columns: deduplicateHeaders(currentHeaders),
      rows: currentRows,
      rowCount: currentRows.length,
      colCount: currentHeaders.length,
      sample: currentRows.slice(0, 5),
      csvText: datasetToCsv({ columns: currentHeaders, rows: currentRows })
    });
  }

  return tables;
}

// ─────────────────────────────────────────────
// 6. Utility Functions
// ─────────────────────────────────────────────

function getCellText(el) {
  if (!el) return "";
  // Prefer innerText when visible, fallback to textContent for offscreen/sr-only canvas grids
  const visible = el.innerText;
  if (visible && visible.trim()) return cleanCellText(visible);
  return cleanCellText(el.textContent || "");
}

function cleanCellText(text) {
  if (!text) return "";
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1") // Remove bold markdown **
    .replace(/\*([^*]+)\*/g, "$1")     // Remove italic markdown *
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // Remove markdown links [text](url)
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function deduplicateHeaders(headers) {
  const counts = {};
  return headers.map((h, i) => {
    let name = h || `Col_${i + 1}`;
    if (counts[name]) {
      counts[name]++;
      return `${name}_${counts[name]}`;
    }
    counts[name] = 1;
    return name;
  });
}

function extractTableTitle(el, index, defaultPrefix = "Table") {
  // Check caption
  const caption = el.querySelector("caption");
  if (caption && caption.innerText.trim()) {
    return caption.innerText.trim();
  }

  // Check aria-label or title attribute
  if (el.getAttribute("aria-label")) return el.getAttribute("aria-label").trim();
  if (el.getAttribute("title")) return el.getAttribute("title").trim();

  // Check container title in ChatGPT Canvas or sidepanel
  const sidepanel = el.closest("aside, [data-testid*='canvas'], [role='dialog'], [aria-modal='true']");
  if (sidepanel) {
    const heading = sidepanel.querySelector("h1, h2, h3, h4, [data-testid*='title']");
    if (heading && heading.innerText.trim()) {
      return `Sidepanel: ${heading.innerText.trim()}`;
    }
  }

  // Look for preceding heading tag
  let prev = el.previousElementSibling;
  while (prev) {
    if (/^H[1-6]$/.test(prev.tagName) && prev.innerText.trim()) {
      return prev.innerText.trim();
    }
    prev = prev.previousElementSibling;
  }

  return `${defaultPrefix} ${index + 1} (${document.title.slice(0, 30)})`;
}

function sanitizeTitle(str) {
  return str.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

function datasetToCsv(dataset) {
  const escapeCsvVal = (val) => {
    const s = String(val ?? "").replace(/"/g, '""');
    return /[",\n\r]/.test(s) ? `"${s}"` : s;
  };
  const headerLine = dataset.columns.map(escapeCsvVal).join(",");
  const rowLines = dataset.rows.map((row) => row.map(escapeCsvVal).join(","));
  return [headerLine, ...rowLines].join("\n");
}

// ─────────────────────────────────────────────
// 7. Interactive Table Inspector Mode
// ─────────────────────────────────────────────

function startTableInspector() {
  if (inspectorActive) return;
  inspectorActive = true;

  document.body.classList.add("aetherbi-inspecting");

  inspectorBadge = document.createElement("div");
  inspectorBadge.className = "aetherbi-inspector-badge";
  inspectorBadge.innerHTML = `
    <span class="aetherbi-pulse-dot"></span>
    <strong>AetherBI Table Selector:</strong> Click any table, spreadsheet, or side-panel data to extract.
    <button id="aetherbi-cancel-inspect" class="aetherbi-btn-close">Cancel (ESC)</button>
  `;
  document.body.appendChild(inspectorBadge);

  document.getElementById("aetherbi-cancel-inspect").addEventListener("click", stopTableInspector);

  document.addEventListener("mouseover", handleInspectorHover, true);
  document.addEventListener("click", handleInspectorClick, true);
  document.addEventListener("keydown", handleInspectorKeydown, true);
}

function stopTableInspector() {
  if (!inspectorActive) return;
  inspectorActive = false;

  document.body.classList.remove("aetherbi-inspecting");
  if (highlightedElement) {
    highlightedElement.classList.remove("aetherbi-table-highlighted");
    highlightedElement = null;
  }
  if (inspectorBadge) {
    inspectorBadge.remove();
    inspectorBadge = null;
  }

  document.removeEventListener("mouseover", handleInspectorHover, true);
  document.removeEventListener("click", handleInspectorClick, true);
  document.removeEventListener("keydown", handleInspectorKeydown, true);
}

function findBestTabularTarget(element) {
  if (!element || element === document.body || element === document.documentElement) return null;

  // Direct table or grid match
  const directMatch = element.closest(
    "table, [role='grid'], [role='table'], [role='treegrid'], .htCore, .ag-root, .tabulator-table, pre, code, .markdown"
  );
  if (directMatch) return directMatch;

  // Walk up up to 8 parent levels looking for a container with multiple row-like children
  let cur = element;
  let depth = 0;
  while (cur && cur !== document.body && depth < 8) {
    if (cur.children && cur.children.length >= 2) {
      const firstChildCells = cur.children[0].children ? cur.children[0].children.length : 0;
      const secondChildCells = cur.children[1].children ? cur.children[1].children.length : 0;
      if (firstChildCells >= 2 && secondChildCells >= 2) {
        return cur;
      }
    }
    cur = cur.parentElement;
    depth++;
  }

  return element.closest("aside, [data-testid*='canvas'], [role='dialog']") || element;
}

function handleInspectorHover(e) {
  if (!inspectorActive) return;
  const target = findBestTabularTarget(e.target);
  if (target && target !== highlightedElement) {
    if (highlightedElement) highlightedElement.classList.remove("aetherbi-table-highlighted");
    highlightedElement = target;
    highlightedElement.classList.add("aetherbi-table-highlighted");
  }
}

function handleInspectorClick(e) {
  if (!inspectorActive) return;
  e.preventDefault();
  e.stopPropagation();

  const target = findBestTabularTarget(e.target);
  let parsed = null;

  if (target) {
    if (target.tagName === "TABLE") {
      parsed = parseStandardTable(target, 0);
    } else {
      parsed = parseAriaOrDivGrid(target, 0);
      if (!parsed) {
        const mdList = parseMarkdownTablesFromText(target, 0);
        if (mdList.length > 0) parsed = mdList[0];
      }
    }
  }

  if (parsed && parsed.rows.length >= 2) {
    chrome.runtime.sendMessage({
      action: "SAVE_EXTRACTED_DATASET",
      dataset: parsed
    }, () => {
      showSuccessNotification(`Extracted "${parsed.title}" (${parsed.rowCount} rows, ${parsed.colCount} cols)`);
      chrome.runtime.sendMessage({ action: "OPEN_SIDE_PANEL" });
    });
  } else {
    // Fallback: If clicked inside ChatGPT canvas or sidepanel, scan the entire sidepanel/dialog
    const sideContainer = e.target.closest("aside, [data-testid*='canvas'], [role='dialog'], [aria-modal='true']");
    if (sideContainer) {
      const sideTables = queryAllDeep("table", sideContainer);
      if (sideTables.length > 0) {
        parsed = parseStandardTable(sideTables[0], 0);
      }
    }

    if (parsed && parsed.rows.length >= 2) {
      chrome.runtime.sendMessage({
        action: "SAVE_EXTRACTED_DATASET",
        dataset: parsed
      }, () => {
        showSuccessNotification(`Extracted "${parsed.title}" (${parsed.rowCount} rows, ${parsed.colCount} cols)`);
        chrome.runtime.sendMessage({ action: "OPEN_SIDE_PANEL" });
      });
    } else {
      showSuccessNotification("No structured rows found in that selection. Try clicking directly inside a table row or use Paste Table.");
    }
  }

  stopTableInspector();
}

function handleInspectorKeydown(e) {
  if (e.key === "Escape") stopTableInspector();
}

function showSuccessNotification(message) {
  const toast = document.createElement("div");
  toast.className = "aetherbi-toast-notification";
  toast.innerHTML = `
    <div class="aetherbi-toast-icon">✓</div>
    <div class="aetherbi-toast-body">
      <strong>AetherBI Table Extracted</strong>
      <div>${message}</div>
    </div>
  `;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("aetherbi-toast-fadeout");
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// ─────────────────────────────────────────────
// 8. Message Listeners & Real-Time Observer
// ─────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "GET_PAGE_TABLES") {
    const tables = scanPageTables();
    sendResponse({
      count: tables.length,
      tables: tables,
      pageTitle: document.title,
      url: window.location.href
    });
    return true;
  }

  if (message.action === "START_TABLE_INSPECTOR") {
    startTableInspector();
    sendResponse({ status: "inspector_started" });
    return true;
  }
});

// Real-time MutationObserver: Detects ChatGPT streamed tables & Canvas slide-ins
try {
  const observer = new MutationObserver(() => {
    clearTimeout(scanDebounceTimer);
    scanDebounceTimer = setTimeout(scanPageTables, 500);
  });
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true
  });
} catch (e) {
  // Safe fallback
}

function parseDelimitedCodeBlock(element, baseIdx = 0) {
  const text = (element.innerText || element.textContent || "").trim();
  if (!text || text.length < 20 || !text.includes("\n")) return [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 3 || lines.length > 5000) return [];
  // Skip Markdown pipe tables already handled
  if (lines[0].startsWith("|") && lines[0].endsWith("|")) return [];

  const first = lines[0];
  const delim = first.includes("\t") ? "\t" : (first.includes(",") ? "," : null);
  if (!delim) return [];

  const splitRow = (line) => line.split(delim).map((v) => cleanCellText(v.replace(/^["']|["']$/g, "")));
  const headers = splitRow(lines[0]);
  if (headers.length < 2 || headers.length > 40) return [];

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = splitRow(lines[i]);
    if (Math.abs(parts.length - headers.length) > 1) continue;
    while (parts.length < headers.length) parts.push("");
    if (parts.some((p) => p !== "")) rows.push(parts.slice(0, headers.length));
  }

  if (rows.length < 2 || rows.length < Math.floor((lines.length - 1) * 0.6)) return [];
  return [{
    id: `table_csv_${Date.now()}_${baseIdx}`,
    type: "CSV Code Block",
    title: sanitizeTitle(`Code Data Block (${document.title.slice(0, 25)})`),
    sourceUrl: window.location.href,
    columns: deduplicateHeaders(headers),
    rows,
    rowCount: rows.length,
    colCount: headers.length,
    sample: rows.slice(0, 5),
    csvText: datasetToCsv({ columns: headers, rows })
  }];
}

function detectCanvasSpreadsheet() {
  try {
    const canvases = queryAllDeep("canvas");
    return canvases.some((cv) => {
      const rect = cv.getBoundingClientRect();
      return rect.width >= 260 && rect.height >= 160;
    });
  } catch (e) {
    return false;
  }
}

// Listen for blob/CSV/XLSX downloads captured by MAIN-world download_hook.js
window.addEventListener("message", (event) => {
  if (event.source !== window || !event.data || event.data.source !== "aetherbi-download-hook") return;
  try {
    chrome.runtime.sendMessage({
      action: "SAVE_DOWNLOADED_FILE",
      filename: event.data.filename,
      mime: event.data.mime,
      dataUrl: event.data.dataUrl,
      pageTitle: document.title,
      pageUrl: window.location.href
    });
  } catch (_e) {}
});

function showDownloadCapturedBanner(payload) {
  const existing = document.getElementById("aetherbi-dl-banner");
  if (existing) existing.remove();

  const banner = document.createElement("div");
  banner.id = "aetherbi-dl-banner";
  banner.className = "aetherbi-download-banner";

  const titleSafe = document.createElement("div");
  titleSafe.style.cssText = "flex:1; min-width:0;";
  const strong = document.createElement("strong");
  strong.style.cssText = "display:block; font-size:12px; color:#0f2447; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;";
  strong.textContent = `✓ Saved "${payload.title || payload.filename || "Dataset"}" to AetherBI`;
  const sub = document.createElement("span");
  sub.style.cssText = "display:block; font-size:11px; color:#475569; margin-top:2px;";
  sub.textContent = payload.subtitle || "Stored in Warehouse & ready for charts/ML";
  titleSafe.appendChild(strong);
  titleSafe.appendChild(sub);

  const openBtn = document.createElement("button");
  openBtn.className = "aetherbi-dl-open-btn";
  openBtn.textContent = "Show in AetherBI →";
  openBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "OPEN_STUDIO_WORKSPACE" });
    banner.remove();
  });

  const closeBtn = document.createElement("button");
  closeBtn.className = "aetherbi-dl-close-btn";
  closeBtn.textContent = "✕";
  closeBtn.addEventListener("click", () => banner.remove());

  banner.appendChild(titleSafe);
  banner.appendChild(openBtn);
  banner.appendChild(closeBtn);
  (document.body || document.documentElement).appendChild(banner);

  setTimeout(() => {
    if (banner.parentNode) banner.remove();
  }, 12000);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === "SHOW_DOWNLOAD_SAVED_BANNER") {
    showDownloadCapturedBanner(message);
    sendResponse({ ok: true });
    return true;
  }

  if (message.action === "FETCH_AUTH_URL_AS_TEXT") {
    fetch(message.url, { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        sendResponse({ ok: true, base64: btoa(binary) });
      })
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});

// Expose global hooks for programmatic allFrames scanning from extension background/sidepanel
window.__aetherbiScanTables = scanPageTables;
window.__aetherbiStartInspector = startTableInspector;
window.__aetherbiDetectCanvasSheet = detectCanvasSpreadsheet;

// Initial Scan on load
setTimeout(scanPageTables, 1200);
})();
