# 🧩 AetherBI - Smart Web Table & AI Analytics Chrome Extension

> **Manifest V3 Browser Extension with Web Table Scraping, In-Browser Visualizations & "Bring Your Own API Key" AI/ML Engine**

The AetherBI Chrome Extension turns your browser into an intelligent analytics workbench. It extracts tabular data from any webpage, visualizes trends with Chart.js, and uses your own **API Key (Google Gemini / OpenAI)** as a lightweight, zero-dependency Machine Learning and prescriptive recommendation engine.

---

## 🌟 Key Features

### 1. 🌐 Web Table Scraper & Inspector
- **Auto-Discovery:** Automatically detects standard HTML `<table>` elements and ARIA data grids across Wikipedia, GitHub, financial portals, and dashboards.
- **Point & Click Inspector:** Hover and click on any specific table on the active page to extract it instantly.
- **File Drag & Drop:** Drop `.csv` or `.tsv` files right into the side panel for quick analysis.

### 2. 🤖 Bring Your Own API Key (BYO-ML Engine)
- **Zero Heavy ML Dependencies:** Completely replaces local Python ML libraries (`scikit-learn`, `xgboost`, `shap`) with direct Generative AI reasoning.
- **🔮 Predictive What-If Simulator:** Select any target column, adjust input parameters, and let the AI compute predictions, confidence ratings, and driving feature weights (Explainable AI / SHAP surrogate).
- **📋 Executive Intelligence Dossier:** Automatic domain classification (Healthcare, Sales, HR, Finance, Logistics), key quantitative takeaways, risk warnings, and prioritized action plans.
- **💬 Natural Language Data Q&A:** Ask questions about your dataset in plain English and receive data-grounded answers.

### 3. 📊 In-Browser Chart Studio (Chart.js)
- Visualizes data immediately inside Chrome's Side Panel using bundled offline Chart.js.
- Supports **Bar**, **Line**, **Donut / Pie**, and **Scatter** plots with auto-axis selection.
- Works 100% offline without requiring any server.

### 4. ⚡ AetherBI Cloud & Server Bridge
- Connects to your local or hosted Flask backend (`http://127.0.0.1:5000`).
- Synchronize extracted web tables directly to your AetherBI repository with 1 click.

---

## 🎯 Architectural Recommendations for Your Project

### Recommendation 1: Best Model to Use
- **Google Gemini 2.0 Flash / 1.5 Flash (Strongly Recommended):**
  - **1 Million+ Token Context Window:** Allows you to send hundreds of table rows and full schemas in a single request without truncation.
  - **Blazing Fast Latency (~300-500ms):** Delivers instantaneous what-if simulation updates.
  - **Generous Free Tier:** Free tier from [Google AI Studio](https://aistudio.google.com/) provides 15 Requests Per Minute (RPM), which is more than enough for interactive extension usage.
  - **Native JSON Enforcement:** Guarantees strict structured JSON output for charts, predictions, and factors.

### Recommendation 2: Why API-Driven ML is Superior for this Extension
1. **Lightweight & Portable:** No need to install compiler tools, C++ runtimes, or multi-gigabyte Python packages (avoids Python 3.14 wheel incompatibilities).
2. **Universal Generalization:** Classical ML models (Random Forest, XGBoost) require fixed column encoding and training cycles for every new dataset. An LLM adapts instantly to any table schema—from medical records to vehicle sales.
3. **Qualitative Explainability:** Classical ML gives abstract numbers; the LLM explains *why* in natural language and provides prescriptive business recommendations.

### Recommendation 3: Security & Privacy
- **Client-Side Encrypted Storage:** The extension saves your API key exclusively inside Chrome's private `chrome.storage.local`. It is never transmitted to your backend or exposed to web page scripts.

---

## 🚀 How to Install and Run

### Step 1: Start the Local Backend (Optional / Hybrid)
The Flask server is already running at:
```
http://127.0.0.1:5000
```
*(Or run `.\.venv\Scripts\python.exe backend/app.py` or double-click `run.bat`).*

### Step 2: Load the Extension in Chrome
1. Open Google Chrome and visit:
   ```
   chrome://extensions/
   ```
2. Enable **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked** (top-left button).
4. Select the `extension` folder in your project:
   ```
   C:\Users\SHASHVAT RAI\Desktop\dessertation_project_updated\extension
   ```
5. Click **Select Folder**.

### Step 3: Pin and Configure Your API Key
1. Click the **puzzle piece** icon in Chrome's top toolbar and pin **AetherBI**.
2. Click the AetherBI icon → Click **Open Side Panel Workspace**.
3. In the Side Panel, go to the **⚙️ Settings & Cloud** tab.
4. Paste your **Google Gemini API Key** (get a free key at [aistudio.google.com](https://aistudio.google.com/app/apikey)) and click **Save Key**.
5. Click **Test Key** to confirm connectivity.

### Step 4: Extract and Predict!
1. Browse to any page with data tables (e.g. Wikipedia articles, Kaggle, GitHub, financial sites).
2. Click **🎯 Point & Click Table** or select from detected tables.
3. Go to **🤖 AI Predictions**:
   - Pick a target column (e.g. Sales, Churn, Price).
   - Adjust what-if values and click **⚡ Run AI Prediction**.
   - Click **✨ Generate AI Analysis & Recommendations** for the full executive dossier!
