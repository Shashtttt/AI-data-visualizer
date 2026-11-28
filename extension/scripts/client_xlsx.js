/**
 * AetherBI Pure-JS Offline XLSX Reader (Zero Dependencies • MV3 CSP Safe)
 * Uses browser-native DecompressionStream("deflate-raw") + DOMParser
 * to parse Microsoft Excel (.xlsx) workbooks directly in the Chrome Extension.
 */

const ClientXlsx = (() => {
  const decoder = new TextDecoder("utf-8");

  function findEocdOffset(bytes) {
    const minPos = Math.max(0, bytes.length - 65558);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (
        bytes[i] === 0x50 &&
        bytes[i + 1] === 0x4b &&
        bytes[i + 2] === 0x05 &&
        bytes[i + 3] === 0x06
      ) {
        return i;
      }
    }
    return -1;
  }

  async function decompressEntry(slice, method) {
    if (method === 0) return slice;
    if (method === 8) {
      if (typeof DecompressionStream === "undefined") {
        throw new Error("Chrome 103+ DecompressionStream is required for .xlsx files.");
      }
      const stream = new Blob([slice]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      const buf = await new Response(stream).arrayBuffer();
      return new Uint8Array(buf);
    }
    throw new Error(`Unsupported ZIP compression method (${method}) in .xlsx file.`);
  }

  async function unzipXlsx(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    const eocdPos = findEocdOffset(bytes);
    if (eocdPos === -1) {
      throw new Error("Invalid .xlsx file (ZIP Central Directory not found).");
    }

    const totalEntries = dv.getUint16(eocdPos + 10, true);
    const cdOffset = dv.getUint32(eocdPos + 16, true);

    const entries = new Map();
    let pos = cdOffset;
    for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.length; idx++) {
      if (dv.getUint32(pos, true) !== 0x02014b50) break;

      const method = dv.getUint16(pos + 10, true);
      const compSize = dv.getUint32(pos + 20, true);
      const nameLen = dv.getUint16(pos + 28, true);
      const extraLen = dv.getUint16(pos + 30, true);
      const commentLen = dv.getUint16(pos + 32, true);
      const localOffset = dv.getUint32(pos + 42, true);

      const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commentLen;

      // Skip directories or irrelevant media files to stay fast
      if (name.endsWith("/") || !name.toLowerCase().endsWith(".xml") && !name.toLowerCase().endsWith(".rels")) {
        continue;
      }

      const lNameLen = dv.getUint16(localOffset + 26, true);
      const lExtraLen = dv.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      const raw = await decompressEntry(slice, method);
      entries.set(name, decoder.decode(raw));
    }

    return entries;
  }

  function parseXml(xmlText) {
    return new DOMParser().parseFromString(xmlText, "text/xml");
  }

  function colRefToIndex(ref = "") {
    const letters = ref.replace(/[0-9$]/g, "").toUpperCase();
    let col = 0;
    for (let i = 0; i < letters.length; i++) {
      col = col * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, col - 1);
  }

  function deduplicateHeaders(headers) {
    const counts = {};
    return headers.map((h, i) => {
      const base = String(h ?? "").trim() || `Col_${i + 1}`;
      if (counts[base]) {
        counts[base]++;
        return `${base}_${counts[base]}`;
      }
      counts[base] = 1;
      return base;
    });
  }

  function parseSharedStrings(xmlText) {
    if (!xmlText) return [];
    const doc = parseXml(xmlText);
    const sis = doc.getElementsByTagName("si");
    const strings = [];
    for (let i = 0; i < sis.length; i++) {
      const tNodes = sis[i].getElementsByTagName("t");
      let combined = "";
      for (let j = 0; j < tNodes.length; j++) {
        combined += tNodes[j].textContent || "";
      }
      strings.push(combined.trim());
    }
    return strings;
  }

  function parseWorksheet(xmlText, sharedStrings, sheetTitle) {
    const doc = parseXml(xmlText);
    const rowEls = doc.getElementsByTagName("row");
    const rawRows = [];
    let maxCols = 0;

    for (let r = 0; r < rowEls.length; r++) {
      const cells = rowEls[r].getElementsByTagName("c");
      const rowArr = [];
      let nextColFallback = 0;

      for (let c = 0; c < cells.length; c++) {
        const cell = cells[c];
        const ref = cell.getAttribute("r");
        const colIdx = ref ? colRefToIndex(ref) : nextColFallback;
        nextColFallback = colIdx + 1;

        const type = cell.getAttribute("t") || "";
        let val = "";

        if (type === "inlineStr") {
          const isNode = cell.getElementsByTagName("is")[0];
          val = isNode ? (isNode.textContent || "").trim() : "";
        } else {
          const vNode = cell.getElementsByTagName("v")[0];
          const rawVal = vNode ? (vNode.textContent || "") : "";
          if (type === "s") {
            const sIdx = parseInt(rawVal, 10);
            val = !isNaN(sIdx) && sharedStrings[sIdx] !== undefined ? sharedStrings[sIdx] : rawVal;
          } else if (type === "b") {
            val = rawVal === "1" ? "TRUE" : "FALSE";
          } else {
            val = rawVal.trim();
          }
        }

        while (rowArr.length <= colIdx) rowArr.push("");
        rowArr[colIdx] = val;
        if (colIdx + 1 > maxCols) maxCols = colIdx + 1;
      }

      if (rowArr.some((v) => v !== "")) {
        rawRows.push(rowArr);
      }
    }

    if (rawRows.length < 2 || maxCols < 1) return null;

    const headerRow = rawRows[0];
    while (headerRow.length < maxCols) headerRow.push("");
    const columns = deduplicateHeaders(headerRow);

    const dataRows = rawRows.slice(1).map((r) => {
      const copy = r.slice(0, maxCols);
      while (copy.length < maxCols) copy.push("");
      return copy;
    });

    return {
      id: `xlsx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: "Excel Workbook (.xlsx)",
      title: sheetTitle,
      columns,
      rows: dataRows,
      rowCount: dataRows.length,
      colCount: columns.length,
      sample: dataRows.slice(0, 5)
    };
  }

  async function parseWorkbook(arrayBuffer, baseTitle = "Excel Workbook") {
    const entries = await unzipXlsx(arrayBuffer);
    const sharedStrings = parseSharedStrings(entries.get("xl/sharedStrings.xml"));

    // Resolve sheet names -> zip paths via workbook.xml + workbook.xml.rels
    const relMap = new Map();
    const relsXml = entries.get("xl/_rels/workbook.xml.rels");
    if (relsXml) {
      const relDoc = parseXml(relsXml);
      const rels = relDoc.getElementsByTagName("Relationship");
      for (let i = 0; i < rels.length; i++) {
        const id = rels[i].getAttribute("Id");
        let target = rels[i].getAttribute("Target") || "";
        target = target.replace(/^\/+/, "");
        if (!target.startsWith("xl/")) target = `xl/${target}`;
        if (id) relMap.set(id, target);
      }
    }

    const sheetsToParse = [];
    const wbXml = entries.get("xl/workbook.xml");
    if (wbXml) {
      const wbDoc = parseXml(wbXml);
      const sheetEls = wbDoc.getElementsByTagName("sheet");
      for (let i = 0; i < sheetEls.length; i++) {
        const name = sheetEls[i].getAttribute("name") || `Sheet${i + 1}`;
        const rId =
          sheetEls[i].getAttribute("r:id") ||
          sheetEls[i].getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
        const path = (rId && relMap.get(rId)) || `xl/worksheets/sheet${i + 1}.xml`;
        if (entries.has(path)) {
          sheetsToParse.push({ name, path });
        }
      }
    }

    if (sheetsToParse.length === 0) {
      for (const path of entries.keys()) {
        if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(path)) {
          sheetsToParse.push({ name: path.split("/").pop().replace(".xml", ""), path });
        }
      }
    }

    const datasets = [];
    for (const sh of sheetsToParse) {
      const ds = parseWorksheet(
        entries.get(sh.path),
        sharedStrings,
        sheetsToParse.length > 1 ? `${baseTitle} [${sh.name}]` : baseTitle
      );
      if (ds) datasets.push(ds);
    }

    return datasets;
  }

  return { parseWorkbook };
})();
