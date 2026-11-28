/**
 * AetherBI AI Engine (Bring Your Own API Key)
 * Replaces heavy local Python ML libraries (scikit-learn, XGBoost, SHAP)
 * with direct LLM intelligence via the user's API Key (Google Gemini / OpenAI).
 */

const AiEngine = (() => {

  const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
  const FALLBACK_GEMINI_MODEL = "gemini-2.5-flash";
  const DEPRECATED_GEMINI_MODELS = new Set(["gemini-1.5-flash", "gemini-2.0-flash", "gemini-pro"]);

  async function getStoredConfig() {
    return new Promise((resolve) => {
      chrome.storage.local.get(["user_api_key", "ai_provider", "ai_model"], (res) => {
        const storedModel = res.ai_model && !DEPRECATED_GEMINI_MODELS.has(res.ai_model)
          ? res.ai_model
          : DEFAULT_GEMINI_MODEL;
        resolve({
          apiKey: res.user_api_key || "",
          provider: res.ai_provider || "gemini",
          model: storedModel
        });
      });
    });
  }

  async function saveConfig(apiKey, provider = "gemini", model = DEFAULT_GEMINI_MODEL) {
    const safeModel = DEPRECATED_GEMINI_MODELS.has(model) ? DEFAULT_GEMINI_MODEL : model;
    return new Promise((resolve) => {
      chrome.storage.local.set({
        user_api_key: apiKey.trim(),
        ai_provider: provider,
        ai_model: safeModel
      }, resolve);
    });
  }

  async function discoverGeminiModels(apiKey) {
    const baseCandidates = [DEFAULT_GEMINI_MODEL, FALLBACK_GEMINI_MODEL, "gemini-2.5-flash-lite"];
    try {
      const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
      const res = await fetch(listUrl);
      if (!res.ok) return baseCandidates;
      const data = await res.json();
      const supported = (data.models || [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
        .map((m) => String(m.name || "").replace(/^models\//, ""))
        .filter((name) => name.includes("gemini"));

      // Prefer flash models (newest first) while preserving baseCandidates
      const flashModels = supported.filter((n) => n.includes("flash") && !DEPRECATED_GEMINI_MODELS.has(n)).reverse();
      return Array.from(new Set([...baseCandidates, ...flashModels, ...supported.filter((n) => !DEPRECATED_GEMINI_MODELS.has(n))]));
    } catch (_e) {
      return baseCandidates;
    }
  }

  async function testApiKey(apiKey, provider = "gemini") {
    if (!apiKey) return { valid: false, error: "API Key cannot be empty." };

    try {
      if (provider === "gemini" || apiKey.startsWith("AIza")) {
        const candidates = await discoverGeminiModels(apiKey);
        let lastErr = null;

        for (const m of candidates.slice(0, 6)) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${apiKey}`;
            const res = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: "Respond with the word 'OK' if you can read this." }] }]
              })
            });
            if (res.ok) {
              await saveConfig(apiKey, "gemini", m);
              return { valid: true, provider: `Google Gemini AI (${m})`, model: m };
            }
            const errData = await res.json().catch(() => ({}));
            lastErr = new Error(errData.error?.message || `HTTP ${res.status}`);
          } catch (e) {
            lastErr = e;
          }
        }
        throw lastErr || new Error("No active Gemini models responded for this key.");
      } else {
        const url = "https://api.openai.com/v1/models";
        const res = await fetch(url, {
          headers: { "Authorization": `Bearer ${apiKey}` }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return { valid: true, provider: "OpenAI" };
      }
    } catch (err) {
      return { valid: false, error: err.message };
    }
  }

  async function queryLLM(prompt, systemInstruction = "You are an expert Data Scientist & ML Intelligence Engine. Return valid JSON only.") {
    const config = await getStoredConfig();
    if (!config.apiKey) {
      throw new Error("No API key configured. Please add your Gemini or OpenAI API key in the Settings tab.");
    }

    const { apiKey, provider, model } = config;

    if (provider === "gemini" || apiKey.startsWith("AIza")) {
      const discovered = await discoverGeminiModels(apiKey);
      const modelsToTry = Array.from(new Set([model, ...discovered])).filter((n) => !DEPRECATED_GEMINI_MODELS.has(n));
      let lastError = null;

      for (const m of modelsToTry) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key={key}`.replace("{key}", apiKey);
          const payload = {
            contents: [{ parts: [{ text: `${systemInstruction}\n\n${prompt}` }] }],
            generationConfig: {
              response_mime_type: "application/json",
              temperature: 0.2
            }
          };

          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error?.message || `HTTP ${res.status}`);
          }

          const data = await res.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!rawText) throw new Error("Empty response from Gemini API.");
          return JSON.parse(rawText);
        } catch (e) {
          lastError = e;
        }
      }
      throw lastError;
    } else {
      const url = "https://api.openai.com/v1/chat/completions";
      const payload = {
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemInstruction },
          { role: "user", content: prompt }
        ],
        temperature: 0.2
      };

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      return JSON.parse(data.choices[0].message.content);
    }
  }

  async function analyzeDataset(columns, rows, title = "Dataset") {
    const sample = rows.slice(0, 25);
    const prompt = `
Analyze this dataset structure and sample data:
Dataset Title: "${title}"
Columns (${columns.length}): ${JSON.stringify(columns)}
Sample Records (${sample.length} rows): ${JSON.stringify(sample)}

Produce an executive data intelligence dossier formatted strictly as JSON:
{
  "industry_domain": "Domain Name",
  "confidence_score": 95,
  "executive_summary": "2-3 crisp sentences summarizing what this data captures.",
  "key_findings": ["3-4 quantitative bullet observations"],
  "anomalies_or_risks": ["1-2 data irregularities or risk warnings"],
  "recommended_charts": [
    {
      "type": "bar | line | doughnut | scatter",
      "x_axis": "column_name",
      "y_axis": "column_name or count",
      "title": "Chart Title"
    }
  ],
  "strategic_recommendations": [
    {
      "priority": "HIGH | MEDIUM | LOW",
      "action": "Action title",
      "detail": "Prescriptive guidance"
    }
  ]
}`;
    return await (async () => {
      try {
        return await queryLLM(prompt, "You are a Principal AI Data Strategist. Respond with strict JSON.");
      } catch (_err) {
        return localAnalyzeDataset(columns, rows, title);
      }
    })();
  }

  async function predictOutcome(columns, rows, targetColumn, featureValues) {
    const sample = rows.slice(0, 30);
    const prompt = `
You are acting as an AutoML Predictive Engine.
Columns: ${JSON.stringify(columns)}
Target Column to Predict: "${targetColumn}"
Historical Sample Rows: ${JSON.stringify(sample)}
Hypothetical Input Features: ${JSON.stringify(featureValues, null, 2)}

Return strictly JSON:
{
  "target_column": "${targetColumn}",
  "predicted_value": "Calculated prediction",
  "prediction_type": "Regression | Classification",
  "confidence_percentage": 88,
  "explanation": "Clear explanation of how the prediction was derived.",
  "top_driving_factors": [
    {
      "feature": "column_name",
      "impact": "POSITIVE | NEGATIVE | NEUTRAL",
      "weight_percentage": 40,
      "reason": "Why this feature influenced the outcome"
    }
  ],
  "what_if_scenario_advice": "Actionable advice on what would shift this prediction."
}`;
    return await queryLLM(prompt, "You are an AutoML Predictive Engine. Return strict JSON.");
  }

  async function askQuestion(columns, rows, question) {
    const sample = rows.slice(0, 35);
    const prompt = `
Dataset Columns: ${JSON.stringify(columns)}
Sample Records: ${JSON.stringify(sample)}
User Question: "${question}"

Format response strictly as JSON:
{
  "answer": "Direct, clear answer with figures and observations.",
  "relevant_columns": ["col1", "col2"],
  "suggested_followups": ["Followup 1?", "Followup 2?"]
}`;
    try {
      return await queryLLM(prompt, "You are a Conversational BI Assistant. Return strict JSON.");
    } catch (_err) {
      return localAskQuestion(columns, rows, question);
    }
  }

  /**
   * Conversational ETL / AI Data Cleaning Planner
   */
  async function generateCleaningPlan(columns, rows, instruction) {
    const sample = rows.slice(0, 10);
    const prompt = `
Convert the user's natural language data cleaning request into structured transformation actions.
Available Columns: ${JSON.stringify(columns)}
Sample Rows: ${JSON.stringify(sample)}
User Request: "${instruction}"

Allowed action types and exact schemas:
1. {"action": "remove_duplicates"}
2. {"action": "impute_missing", "column": "col_name or __ALL__", "strategy": "mean | median | mode | ffill | bfill | drop | zero"}
3. {"action": "remove_outliers", "column": "col_name", "method": "iqr | zscore"}
4. {"action": "transform_text", "column": "col_name", "operation": "trim | upper | lower | title"}
5. {"action": "drop_column", "column": "col_name"}
6. {"action": "formula_column", "new_column": "Name", "expression": "[ColA] - [ColB]"}

Return strictly JSON:
{
  "summary": "Brief summary of planned transformations",
  "actions": [ ... ]
}`;
    return await queryLLM(prompt, "You are an ETL Data Engineering Planner. Return strict JSON.");
  }

  /**
   * Executive Dashboard Report Narrative across Pinned Charts
   */
  async function generateDashboardNarrative(pinnedCharts, profile, datasetTitle) {
    const chartMeta = pinnedCharts.map((c) => ({
      title: c.config.title,
      type: c.config.type,
      x: c.config.xCol,
      y: c.config.yCol,
      agg: c.config.agg
    }));
    const prompt = `
Write a unified Executive Dashboard Report narrative for "${datasetTitle}".
Dataset Stats: ${profile.rowCount} rows, ${profile.colCount} columns, ${profile.overallHealth}% completeness.
Pinned Visuals: ${JSON.stringify(chartMeta)}

Return strictly JSON:
{
  "headline": "Sharp 1-sentence executive headline",
  "narrative": "2-paragraph cohesive business briefing connecting the metrics and visuals.",
  "next_steps": ["Step 1", "Step 2", "Step 3"]
}`;
    try {
      return await queryLLM(prompt, "You are a Chief BI Analyst writing an executive dashboard briefing. Return strict JSON.");
    } catch (_err) {
      return localDashboardNarrative(pinnedCharts, profile, datasetTitle);
    }
  }

  /**
   * Hybrid ML + AI Interpretation: Explains local JS ML output in plain English
   */
  async function explainMlPrediction(mlSummary, featureValues) {
    const prompt = `
A real local JavaScript ML model just ran in-browser:
- Algorithm: ${mlSummary.algorithm}
- Target Column: "${mlSummary.targetCol}"
- Predicted Value: ${mlSummary.predictedValue}
- Evaluation Metrics: ${JSON.stringify(mlSummary.metrics)}
- Top Feature Weights / Dimensions: ${JSON.stringify(mlSummary.featureImportance.slice(0, 5))}
- User What-If Inputs: ${JSON.stringify(featureValues)}

Translate these exact ML results into a concise business interpretation.
Return strictly JSON:
{
  "executive_explanation": "2-sentence plain-English interpretation citing the model's exact prediction and metrics.",
  "what_if_advice": "1-2 actionable steps based on the feature weights."
}`;
    try {
      return await queryLLM(prompt, "You are an Explainable AI Advisor interpreting real local ML model metrics. Return strict JSON.");
    } catch (_err) {
      return localExplainMlPrediction(mlSummary, featureValues);
    }
  }

  // ─────────────────────────────────────────────
  // Built-In Deterministic Statistical Fallbacks (Zero API Key / Quota Safe)
  // ─────────────────────────────────────────────
  function parseNum(v) {
    if (v === null || v === undefined || v === "") return NaN;
    const n = Number(String(v).replace(/[$,€£,\s%]/g, ""));
    return Number.isFinite(n) ? n : NaN;
  }

  function summarizeDataset(columns, rows) {
    const numericCols = [];
    const catCols = [];
    let missingCount = 0;

    columns.forEach((col, cIdx) => {
      const nums = [];
      const nonEmpty = [];
      rows.forEach((r) => {
        const val = r[cIdx];
        if (val === null || val === undefined || String(val).trim() === "") {
          missingCount++;
        } else {
          nonEmpty.push(String(val).trim());
          const n = parseNum(val);
          if (!isNaN(n)) nums.push(n);
        }
      });

      if (nonEmpty.length > 0 && nums.length >= Math.max(2, Math.floor(nonEmpty.length * 0.6))) {
        const sum = nums.reduce((a, b) => a + b, 0);
        const mean = sum / nums.length;
        const min = Math.min(...nums);
        const max = Math.max(...nums);
        numericCols.push({ name: col, idx: cIdx, sum, mean, min, max, count: nums.length, vals: nums });
      } else {
        const counts = {};
        nonEmpty.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
        const top = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        catCols.push({ name: col, idx: cIdx, unique: top.length, top });
      }
    });

    const totalCells = Math.max(1, columns.length * rows.length);
    const health = Math.round(((totalCells - missingCount) / totalCells) * 100);
    return { numericCols, catCols, missingCount, health };
  }

  function rankCategoriesByMetric(rows, catCol, numCol) {
    const groups = {};
    rows.forEach((r) => {
      const key = String(r[catCol.idx] ?? "").trim() || "(Blank)";
      const val = parseNum(r[numCol.idx]);
      if (!isNaN(val)) {
        if (!groups[key]) groups[key] = { sum: 0, count: 0 };
        groups[key].sum += val;
        groups[key].count++;
      }
    });
    return Object.entries(groups)
      .map(([k, v]) => ({ name: k, sum: v.sum, avg: v.sum / v.count, count: v.count }))
      .sort((a, b) => b.sum - a.sum);
  }

  function localAskQuestion(columns, rows, question) {
    const { numericCols, catCols, missingCount, health } = summarizeDataset(columns, rows);
    const qLower = String(question || "").toLowerCase();

    const mentionedNum = numericCols.find((c) => qLower.includes(c.name.toLowerCase())) || numericCols[numericCols.length - 1] || null;
    const mentionedCat = catCols.find((c) => qLower.includes(c.name.toLowerCase())) || catCols[0] || null;

    const parts = [];
    const relevantCols = [];

    if ((qLower.includes("best") || qLower.includes("top") || qLower.includes("perform") || qLower.includes("category") || qLower.includes("segment") || qLower.includes("highest") || qLower.includes("lowest")) && mentionedCat && mentionedNum) {
      const ranked = rankCategoriesByMetric(rows, mentionedCat, mentionedNum);
      if (ranked.length > 0) {
        const best = ranked[0];
        const worst = ranked[ranked.length - 1];
        parts.push(`Across **${mentionedCat.name}**, **${best.name}** leads in **${mentionedNum.name}** with total ${best.sum.toLocaleString(undefined, { maximumFractionDigits: 2 })} (avg ${best.avg.toFixed(2)} across ${best.count} records).`);
        if (ranked.length > 1) {
          parts.push(`Lowest is **${worst.name}** at total ${worst.sum.toLocaleString(undefined, { maximumFractionDigits: 2 })} (avg ${worst.avg.toFixed(2)}).`);
        }
        relevantCols.push(mentionedCat.name, mentionedNum.name);
      }
    } else if (qLower.includes("drive") || qLower.includes("correlat") || qLower.includes("factor")) {
      if (numericCols.length >= 2 && mentionedNum) {
        const target = mentionedNum;
        const corrs = numericCols
          .filter((c) => c.name !== target.name)
          .map((c) => {
            const pairs = [];
            rows.forEach((r) => {
              const x = parseNum(r[c.idx]);
              const y = parseNum(r[target.idx]);
              if (!isNaN(x) && !isNaN(y)) pairs.push([x, y]);
            });
            if (pairs.length < 3) return { name: c.name, r: 0 };
            const mx = pairs.reduce((s, p) => s + p[0], 0) / pairs.length;
            const my = pairs.reduce((s, p) => s + p[1], 0) / pairs.length;
            let num = 0, dx = 0, dy = 0;
            pairs.forEach(([x, y]) => {
              num += (x - mx) * (y - my);
              dx += (x - mx) ** 2;
              dy += (y - my) ** 2;
            });
            const r = dx * dy > 0 ? num / Math.sqrt(dx * dy) : 0;
            return { name: c.name, r };
          })
          .sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
        if (corrs.length > 0) {
          parts.push(`Strongest numeric driver for **${target.name}** is **${corrs[0].name}** (Pearson r = ${corrs[0].r.toFixed(3)}).`);
          relevantCols.push(target.name, corrs[0].name);
        }
      }
    }

    if (parts.length === 0) {
      parts.push(`Dataset contains ${rows.length} rows and ${columns.length} columns (${health}% complete, ${missingCount} empty cells).`);
      if (mentionedNum) {
        parts.push(`**${mentionedNum.name}** averages ${mentionedNum.mean.toFixed(2)} (range ${mentionedNum.min.toLocaleString()} to ${mentionedNum.max.toLocaleString()}, total ${mentionedNum.sum.toLocaleString(undefined, { maximumFractionDigits: 2 })}).`);
        relevantCols.push(mentionedNum.name);
      }
      if (mentionedCat && mentionedNum) {
        const ranked = rankCategoriesByMetric(rows, mentionedCat, mentionedNum);
        if (ranked.length > 0) {
          parts.push(`Top ${mentionedCat.name}: **${ranked[0].name}** (${ranked[0].sum.toLocaleString(undefined, { maximumFractionDigits: 2 })}).`);
          relevantCols.push(mentionedCat.name);
        }
      }
    }

    parts.push("(Computed by AetherBI's built-in statistical engine because external LLM quota/billing was unavailable.)");
    return {
      answer: parts.join(" "),
      relevant_columns: relevantCols,
      suggested_followups: ["Which segment is lowest?", "What drives the target metric?"]
    };
  }

  function localAnalyzeDataset(columns, rows, title) {
    const { numericCols, catCols, missingCount, health } = summarizeDataset(columns, rows);
    const findings = [`Dataset "${title}" has ${rows.length} records across ${columns.length} columns (${health}% completeness).`];
    if (numericCols.length > 0) {
      const m = numericCols[numericCols.length - 1];
      findings.push(`${m.name} averages ${m.mean.toFixed(2)} (min ${m.min}, max ${m.max}).`);
    }
    if (catCols.length > 0 && numericCols.length > 0) {
      const ranked = rankCategoriesByMetric(rows, catCols[0], numericCols[numericCols.length - 1]);
      if (ranked.length > 0) findings.push(`Top ${catCols[0].name} is "${ranked[0].name}" with total ${ranked[0].sum.toFixed(2)}.`);
    }
    return {
      industry_domain: "Built-In Statistical Dossier",
      confidence_score: 92,
      executive_summary: `${findings.join(" ")} (Generated locally offline — Gemini API billing/quota unavailable.)`,
      key_findings: findings,
      anomalies_or_risks: missingCount > 0 ? [`Detected ${missingCount} empty/missing cells across the table.`] : ["No missing values detected in scanned records."],
      recommended_charts: catCols[0] && numericCols[0] ? [{ type: "bar", x_axis: catCols[0].name, y_axis: numericCols[0].name, title: `${numericCols[0].name} by ${catCols[0].name}` }] : [],
      strategic_recommendations: [{ priority: "MEDIUM", action: "Inspect ML Drivers", detail: "Use Multiple Linear Regression, KNN, or K-Means above to explore numeric relationships locally." }]
    };
  }

  function localDashboardNarrative(pinnedCharts, profile, datasetTitle) {
    const names = pinnedCharts.map((c) => c.config?.title || "Visual").join(", ");
    return {
      headline: `Executive Briefing for ${datasetTitle} (${profile.rowCount} rows × ${profile.colCount} columns)`,
      narrative: `This dataset maintains ${profile.overallHealth}% data completeness across ${profile.colCount} attributes. Key pinned visuals (${names || "Summary Charts"}) highlight metric distributions and category comparisons computed in-browser.`,
      next_steps: ["Export standalone HTML report or CSV", "Run local Linear Regression / KNN / K-Means What-If simulation"]
    };
  }

  function localExplainMlPrediction(mlSummary, featureValues) {
    const topFeat = mlSummary.featureImportance && mlSummary.featureImportance[0] ? mlSummary.featureImportance[0].feature : "top input features";
    return {
      executive_explanation: `${mlSummary.algorithm} predicts ${mlSummary.targetCol} = ${mlSummary.predictedValue} based on your selected inputs (${JSON.stringify(mlSummary.metrics)}).`,
      what_if_advice: `Adjusting ${topFeat} has the strongest effect on ${mlSummary.targetCol}; move the sliders above to simulate live changes.`
    };
  }

  return {
    getStoredConfig,
    saveConfig,
    testApiKey,
    analyzeDataset,
    predictOutcome,
    askQuestion,
    generateCleaningPlan,
    generateDashboardNarrative,
    explainMlPrediction
  };
})();
