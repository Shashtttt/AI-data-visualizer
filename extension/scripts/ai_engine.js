/**
 * AetherBI AI Engine (Bring Your Own API Key)
 * Replaces heavy local Python ML libraries (scikit-learn, XGBoost, SHAP)
 * with direct LLM intelligence via the user's API Key (Google Gemini / OpenAI).
 */

const AiEngine = (() => {

  const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";
  const FALLBACK_GEMINI_MODEL = "gemini-1.5-flash";

  async function getStoredConfig() {
    return new Promise((resolve) => {
      chrome.storage.local.get(["user_api_key", "ai_provider", "ai_model"], (res) => {
        resolve({
          apiKey: res.user_api_key || "",
          provider: res.ai_provider || "gemini",
          model: res.ai_model || DEFAULT_GEMINI_MODEL
        });
      });
    });
  }

  async function saveConfig(apiKey, provider = "gemini", model = DEFAULT_GEMINI_MODEL) {
    return new Promise((resolve) => {
      chrome.storage.local.set({
        user_api_key: apiKey.trim(),
        ai_provider: provider,
        ai_model: model
      }, resolve);
    });
  }

  async function testApiKey(apiKey, provider = "gemini") {
    if (!apiKey) return { valid: false, error: "API Key cannot be empty." };

    try {
      if (provider === "gemini" || apiKey.startsWith("AIza")) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_GEMINI_MODEL}:generateContent?key=${apiKey}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "Respond with the word 'OK' if you can read this." }] }]
          })
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error?.message || `HTTP ${res.status}`);
        }
        return { valid: true, provider: "Google Gemini AI" };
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
      const modelsToTry = [model, DEFAULT_GEMINI_MODEL, FALLBACK_GEMINI_MODEL];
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
    return await queryLLM(prompt, "You are a Principal AI Data Strategist. Respond with strict JSON.");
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
    return await queryLLM(prompt, "You are a Conversational BI Assistant. Return strict JSON.");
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
    return await queryLLM(prompt, "You are a Chief BI Analyst writing an executive dashboard briefing. Return strict JSON.");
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
    return await queryLLM(prompt, "You are an Explainable AI Advisor interpreting real local ML model metrics. Return strict JSON.");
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
