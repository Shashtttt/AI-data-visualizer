/**
 * AetherBI Client-Side Data Cleaning & Transformation Engine
 * Provides in-browser dataset cleaning, formula columns, outlier filtering,
 * and Undo/Redo history without requiring a Python backend.
 */

const ClientCleaner = (() => {
  const undoStack = [];
  const redoStack = [];

  function cloneDataset(ds) {
    return {
      ...ds,
      columns: [...ds.columns],
      rows: ds.rows.map((r) => [...r]),
      sample: ds.rows.slice(0, 5).map((r) => [...r]),
      rowCount: ds.rows.length,
      colCount: ds.columns.length
    };
  }

  function pushUndo(dataset) {
    if (!dataset) return;
    undoStack.push(cloneDataset(dataset));
    if (undoStack.length > 20) undoStack.shift();
    redoStack.length = 0;
  }

  function canUndo() {
    return undoStack.length > 0;
  }

  function canRedo() {
    return redoStack.length > 0;
  }

  function undo(currentDataset) {
    if (!canUndo()) return null;
    if (currentDataset) redoStack.push(cloneDataset(currentDataset));
    return undoStack.pop();
  }

  function redo(currentDataset) {
    if (!canRedo()) return null;
    if (currentDataset) undoStack.push(cloneDataset(currentDataset));
    return redoStack.pop();
  }

  function resetHistory() {
    undoStack.length = 0;
    redoStack.length = 0;
  }

  function isEmptyVal(v) {
    return v === null || v === undefined || String(v).trim() === "" || String(v).toLowerCase() === "nan" || String(v).toLowerCase() === "null";
  }

  function parseNumeric(v) {
    if (isEmptyVal(v)) return NaN;
    const cleaned = String(v).replace(/[$,€£\s%]/g, "").replace(/,/g, "");
    const n = Number(cleaned);
    return isNaN(n) || cleaned === "" ? NaN : n;
  }

  /**
   * 1. Remove Duplicate Rows
   */
  function removeDuplicates(dataset) {
    pushUndo(dataset);
    const seen = new Set();
    const uniqueRows = [];
    dataset.rows.forEach((row) => {
      const key = JSON.stringify(row.map((c) => String(c ?? "").trim()));
      if (!seen.has(key)) {
        seen.add(key);
        uniqueRows.push([...row]);
      }
    });
    const removed = dataset.rows.length - uniqueRows.length;
    const next = cloneDataset({ ...dataset, rows: uniqueRows });
    return { dataset: next, summary: `Removed ${removed} duplicate row(s).` };
  }

  /**
   * 2. Handle Missing Values (drop, mean, median, mode, ffill, bfill, zero)
   */
  function handleMissing(dataset, colName, strategy = "median") {
    pushUndo(dataset);
    const targetCols = colName === "__ALL__" ? dataset.columns : [colName];
    let changedCount = 0;
    let rows = dataset.rows.map((r) => [...r]);

    if (strategy === "drop") {
      const indices = targetCols.map((c) => dataset.columns.indexOf(c)).filter((i) => i !== -1);
      const before = rows.length;
      rows = rows.filter((r) => indices.every((idx) => !isEmptyVal(r[idx])));
      changedCount = before - rows.length;
      const next = cloneDataset({ ...dataset, rows });
      return { dataset: next, summary: `Dropped ${changedCount} row(s) with missing values.` };
    }

    targetCols.forEach((cName) => {
      const idx = dataset.columns.indexOf(cName);
      if (idx === -1) return;

      const validNums = rows.map((r) => parseNumeric(r[idx])).filter((n) => !isNaN(n));
      const validStrs = rows.map((r) => r[idx]).filter((v) => !isEmptyVal(v));

      let fillVal = "";
      if (strategy === "zero") {
        fillVal = 0;
      } else if (strategy === "mean" && validNums.length > 0) {
        fillVal = Math.round((validNums.reduce((a, b) => a + b, 0) / validNums.length) * 100) / 100;
      } else if (strategy === "median" && validNums.length > 0) {
        const sorted = [...validNums].sort((a, b) => a - b);
        fillVal = sorted[Math.floor(sorted.length / 2)];
      } else if (strategy === "mode" && validStrs.length > 0) {
        const freq = {};
        validStrs.forEach((v) => {
          const k = String(v);
          freq[k] = (freq[k] || 0) + 1;
        });
        fillVal = Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
      }

      if (strategy === "ffill") {
        let last = validStrs[0] ?? "";
        rows.forEach((r) => {
          if (isEmptyVal(r[idx])) { r[idx] = last; changedCount++; }
          else last = r[idx];
        });
      } else if (strategy === "bfill") {
        let nextVal = validStrs[validStrs.length - 1] ?? "";
        for (let i = rows.length - 1; i >= 0; i--) {
          if (isEmptyVal(rows[i][idx])) { rows[i][idx] = nextVal; changedCount++; }
          else nextVal = rows[i][idx];
        }
      } else if (fillVal !== "") {
        rows.forEach((r) => {
          if (isEmptyVal(r[idx])) {
            r[idx] = fillVal;
            changedCount++;
          }
        });
      }
    });

    const next = cloneDataset({ ...dataset, rows });
    return { dataset: next, summary: `Imputed ${changedCount} missing cell(s) using ${strategy}.` };
  }

  /**
   * 3. Remove Outliers (IQR or Z-score)
   */
  function removeOutliers(dataset, colName, method = "iqr", threshold = 1.5) {
    const idx = dataset.columns.indexOf(colName);
    if (idx === -1) return { dataset, summary: "Column not found." };

    const nums = dataset.rows.map((r) => parseNumeric(r[idx])).filter((n) => !isNaN(n));
    if (nums.length < 4) return { dataset, summary: "Not enough numeric values for outlier detection." };

    pushUndo(dataset);
    let low = -Infinity;
    let high = Infinity;

    if (method === "iqr") {
      const sorted = [...nums].sort((a, b) => a - b);
      const q1 = sorted[Math.floor(sorted.length * 0.25)];
      const q3 = sorted[Math.floor(sorted.length * 0.75)];
      const iqr = q3 - q1;
      low = q1 - threshold * iqr;
      high = q3 + threshold * iqr;
    } else {
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const std = Math.sqrt(nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / nums.length) || 1;
      const z = threshold > 2 ? threshold : 3;
      low = mean - z * std;
      high = mean + z * std;
    }

    const before = dataset.rows.length;
    const filtered = dataset.rows.filter((r) => {
      const val = parseNumeric(r[idx]);
      return isNaN(val) || (val >= low && val <= high);
    });
    const removed = before - filtered.length;
    const next = cloneDataset({ ...dataset, rows: filtered });
    return { dataset: next, summary: `Removed ${removed} outlier row(s) from "${colName}" (${method.toUpperCase()}).` };
  }

  /**
   * 4. Text Standardization
   */
  function transformText(dataset, colName, op = "trim") {
    const idx = dataset.columns.indexOf(colName);
    if (idx === -1) return { dataset, summary: "Column not found." };
    pushUndo(dataset);
    let count = 0;
    const rows = dataset.rows.map((r) => {
      const copy = [...r];
      if (!isEmptyVal(copy[idx])) {
        const str = String(copy[idx]);
        if (op === "trim") copy[idx] = str.replace(/\s+/g, " ").trim();
        else if (op === "upper") copy[idx] = str.toUpperCase();
        else if (op === "lower") copy[idx] = str.toLowerCase();
        else if (op === "title") copy[idx] = str.replace(/\w\S*/g, (t) => t.charAt(0).toUpperCase() + t.substr(1).toLowerCase());
        count++;
      }
      return copy;
    });
    const next = cloneDataset({ ...dataset, rows });
    return { dataset: next, summary: `Applied "${op}" formatting to ${count} value(s) in "${colName}".` };
  }

  /**
   * 5. Drop / Rename Column
   */
  function dropColumn(dataset, colName) {
    const idx = dataset.columns.indexOf(colName);
    if (idx === -1 || dataset.columns.length <= 1) return { dataset, summary: "Cannot drop last remaining column." };
    pushUndo(dataset);
    const columns = dataset.columns.filter((_, i) => i !== idx);
    const rows = dataset.rows.map((r) => r.filter((_, i) => i !== idx));
    const next = cloneDataset({ ...dataset, columns, rows });
    return { dataset: next, summary: `Dropped column "${colName}".` };
  }

  function renameColumn(dataset, oldName, newName) {
    const idx = dataset.columns.indexOf(oldName);
    const cleanNew = String(newName || "").trim();
    if (idx === -1 || !cleanNew) return { dataset, summary: "Invalid column name." };
    pushUndo(dataset);
    const columns = [...dataset.columns];
    columns[idx] = cleanNew;
    const next = cloneDataset({ ...dataset, columns });
    return { dataset: next, summary: `Renamed "${oldName}" → "${cleanNew}".` };
  }

  /**
   * 6. Safe Arithmetic Formula Parser (CSP-Safe, NO eval!)
   * Supports [ColName] or bare ColName with +, -, *, /, (, )
   */
  function safeEvalArithmetic(expr) {
    const tokens = expr.match(/(\d+\.?\d*|\.\d+|[+\-*/()])/g);
    if (!tokens) return NaN;
    let pos = 0;

    function parseExpr() {
      let left = parseTerm();
      while (tokens[pos] === "+" || tokens[pos] === "-") {
        const op = tokens[pos++];
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parseFactor();
      while (tokens[pos] === "*" || tokens[pos] === "/") {
        const op = tokens[pos++];
        const right = parseFactor();
        left = op === "*" ? left * right : (right !== 0 ? left / right : NaN);
      }
      return left;
    }

    function parseFactor() {
      if (tokens[pos] === "(") {
        pos++;
        const val = parseExpr();
        if (tokens[pos] === ")") pos++;
        return val;
      }
      if (tokens[pos] === "-") {
        pos++;
        return -parseFactor();
      }
      const num = parseFloat(tokens[pos++]);
      return isNaN(num) ? NaN : num;
    }

    const result = parseExpr();
    return pos === tokens.length ? result : NaN;
  }

  function addFormulaColumn(dataset, newColName, expression) {
    const cleanName = String(newColName || "").trim();
    if (!cleanName || !expression) return { dataset, summary: "Column name and formula are required." };
    pushUndo(dataset);

    // Sort columns longest-first to avoid partial substring replacement
    const colPairs = dataset.columns
      .map((name, idx) => ({ name, idx }))
      .sort((a, b) => b.name.length - a.name.length);

    const rows = dataset.rows.map((r) => {
      let exprStr = expression;
      colPairs.forEach(({ name, idx }) => {
        const val = parseNumeric(r[idx]);
        const safeVal = isNaN(val) ? "0" : String(val);
        // Replace [ColName] first, then bare ColName
        exprStr = exprStr.split(`[${name}]`).join(safeVal);
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        exprStr = exprStr.replace(new RegExp(`\\b${escaped}\\b`, "g"), safeVal);
      });
      const res = safeEvalArithmetic(exprStr);
      const formatted = isNaN(res) ? "" : Math.round(res * 100) / 100;
      return [...r, formatted];
    });

    const columns = [...dataset.columns, cleanName];
    const next = cloneDataset({ ...dataset, columns, rows });
    return { dataset: next, summary: `Created calculated column "${cleanName}" = ${expression}.` };
  }

  /**
   * 7. Apply AI-Generated Cleaning Plan (array of action objects)
   */
  function applyAiPlan(dataset, actions) {
    let cur = dataset;
    const logs = [];
    if (!Array.isArray(actions)) return { dataset: cur, logs };

    actions.forEach((act) => {
      const op = String(act.action || "").toLowerCase();
      if (op === "remove_duplicates") {
        const res = removeDuplicates(cur);
        cur = res.dataset;
        logs.push(res.summary);
      } else if (op === "impute_missing") {
        const res = handleMissing(cur, act.column || "__ALL__", act.strategy || "median");
        cur = res.dataset;
        logs.push(res.summary);
      } else if (op === "remove_outliers") {
        const res = removeOutliers(cur, act.column, act.method || "iqr");
        cur = res.dataset;
        logs.push(res.summary);
      } else if (op === "transform_text") {
        const res = transformText(cur, act.column, act.operation || "trim");
        cur = res.dataset;
        logs.push(res.summary);
      } else if (op === "drop_column") {
        const res = dropColumn(cur, act.column);
        cur = res.dataset;
        logs.push(res.summary);
      } else if (op === "formula_column") {
        const res = addFormulaColumn(cur, act.new_column, act.expression);
        cur = res.dataset;
        logs.push(res.summary);
      }
    });

    return { dataset: cur, logs };
  }

  return {
    removeDuplicates,
    handleMissing,
    removeOutliers,
    transformText,
    dropColumn,
    renameColumn,
    addFormulaColumn,
    applyAiPlan,
    undo,
    redo,
    canUndo,
    canRedo,
    resetHistory
  };
})();
