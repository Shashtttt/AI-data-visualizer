# AetherBI — Browser-Native BI Studio & Chrome Extension

> **A complete Business Intelligence, Data Cleaning, Charting, and BYO-API-Key Predictive Analytics platform — available both as a standalone Manifest V3 Chrome Extension and a Flask Web Application.**

---

## 💡 How AetherBI Works (At a Glance)

AetherBI offers **two ways to work** with your data:

1. **🧩 Standalone Chrome Extension (`extension/`) — Zero Backend or ML Libraries Required**
   - Runs 100% inside Google Chrome (Side Panel + Full-Tab BI Studio) with **no local Python or ML libraries needed**.
   - **Universal Table Scraper**: Automatically detects tables from ChatGPT (markdown, canvas, side panels), Excel web previews, ARIA grids, Shadow DOM, iframes, and standard HTML tables — plus 1-click clipboard paste (`Ctrl+V`) and CSV/TSV/JSON drag-and-drop.
   - **In-Browser Analytics & 3 Pure-JS ML Algorithms**: Client-side data cleaning (Undo/Redo, imputation, outlier removal, formula columns), Pearson correlation heatmaps, pivot tables, Z-score anomaly detection, OLS linear forecasts, 9 Chart.js archetypes, plus **Multiple Linear Regression**, **K-Nearest Neighbors (KNN)**, and **K-Means Clustering** (`client_ml.js`) running natively in JavaScript.
   - **Bring Your Own API Key (BYO-AI)**: Plug in your **Google Gemini** or **OpenAI** API key to explain ML predictions, run conversational ETL cleaning, generate executive dashboard briefings, and answer natural-language Q&A.

2. **🌐 Flask Web Application (`backend/`, `templates/`, `static/`)**
   - Full-stack browser dashboard with local SQLite authentication, optional Firebase Auth/Cloud Storage, shared read-only report links, and a REST API (`http://127.0.0.1:5000`) that the Chrome Extension can optionally sync datasets to.

---

## 📂 Clean Project Structure

```text
├── extension/                       # Standalone Manifest V3 Chrome Extension
│   ├── manifest.json                # Extension permissions, sidePanel & content_scripts
│   ├── popup/                       # Toolbar popup UI (table count, paste, quick launch)
│   ├── sidepanel/                   # Full 7-tab BI Studio (Side Panel & Full-Tab mode)
│   ├── scripts/
│   │   ├── background.js            # Service worker, badge counter & context menus
│   │   ├── content.js               # Universal table, Markdown, Shadow DOM & grid scraper
│   │   ├── client_cleaner.js        # Client-side ETL, Undo/Redo & safe formula parser
│   │   ├── client_analytics.js      # Stats, Pearson matrix, pivot, forecast & Chart.js
│   │   ├── client_ml.js             # Pure-JS ML: Linear Regression, KNN & K-Means
│   │   └── ai_engine.js             # BYO-API-Key LLM client (Gemini / OpenAI)
│   ├── lib/chart.umd.min.js         # Bundled offline Chart.js 4.4.1 (CSP compliant)
│   └── icons/                       # Extension PNG icons (16, 32, 48, 128px)
│
├── backend/                         # Flask REST API & Server-Side Services
│   ├── app.py                       # Main Flask server, CORS & API routes
│   ├── cleaner.py                   # Pandas/NumPy data profiling & cleaning pipeline
│   ├── agent_advisor.py             # Domain classification & Q&A logic
│   ├── db.py                        # Local SQLite user & metadata store
│   ├── firebase_config.py           # Firebase Admin SDK initialization
│   ├── firebase_storage_helper.py   # Cloud Storage & Firestore helpers
│   ├── share_manager.py             # Tokenized public dashboard link manager
│   ├── report_generator.py          # PDF & HTML report exporter
│   └── predictor.py                 # Optional legacy scikit-learn/XGBoost module
│
├── templates/                       # Web App Jinja2 HTML Templates
│   ├── index.html                   # Main single-page dashboard UI
│   └── share.html                   # Public read-only shared dashboard view
│
├── static/                          # Web App Frontend Assets
│   ├── css/                         # Glassmorphic themes & wizard styles
│   └── js/                          # Web SPA controller, Chart.js & wizard scripts
│
├── datasets/                        # Sample & uploaded CSV/Excel datasets (git-ignored)
├── scripts/                         # Utility, Packaging & Build Scripts
│   ├── generate_datasets.py         # Generates sample CSV/XLSX datasets
│   ├── package_extension.bat        # Builds dist/aetherbi-chrome-extension-v1.0.0.zip
│   ├── show_db.py                   # Inspects local SQLite users.db schema/rows
│   └── doc_generators/              # Python scripts that generated dissertation docs
│
├── tests/                           # Automated API & pipeline verification scripts
├── deploy/                          # Cloud deployment configuration (PythonAnywhere WSGI)
├── dist/                            # Built Chrome Web Store release ZIP packages
├── docs/                            # Guides & dissertation documentation
│   ├── CHROME_WEB_STORE_DEPLOYMENT_GUIDE.md
│   └── dissertation/                # Project reports (.docx), slides (.pptx) & PDFs
│
├── Procfile                         # PaaS process declaration (Gunicorn)
├── firebase.json                    # Firebase Firestore & Storage rules mapping
├── requirements.txt                 # Python backend dependencies
├── run.bat                          # Windows 1-click Flask launcher
└── README.md                        # This documentation
```

---

## 🚀 Quick Start

### Option A: Use the Chrome Extension (Recommended — No Server Required)

1. Open Google Chrome and navigate to **`chrome://extensions/`**.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the **`extension/`** folder in this repository.
4. Pin **AetherBI** from Chrome's Extensions menu (`🧩`).
5. Open the **Side Panel Workspace** (or click **Open Full-Tab BI Studio** for wide-screen dashboards):
   - Go to **⚙️ Settings**, paste your **Google Gemini** (free at [aistudio.google.com](https://aistudio.google.com/app/apikey)) or **OpenAI** API key, and click **Save Key**.
   - Browse any website (Wikipedia, ChatGPT, financial portals) and extract tables automatically, paste via `Ctrl+V`, or drop any `.csv` / `.tsv` / `.json` file.

### Option B: Run the Flask Web Application

1. **Create & activate a virtual environment** (or double-click `run.bat` on Windows):
   ```bash
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # macOS / Linux:
   source .venv/bin/activate
   ```
2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```
3. **Configure environment (optional)**:
   Copy `.env.example` to `.env`. Without Firebase credentials, the app works locally using SQLite (`users.db`) and `datasets/`.
4. **Start the server**:
   ```bash
   python backend/app.py
   ```
   Visit **`http://127.0.0.1:5000`** in your browser.

---

## 📦 Packaging & Deployment

- **Chrome Web Store**:
  - Run `scripts\package_extension.bat` to build **`dist/aetherbi-chrome-extension-v1.0.0.zip`**.
  - Follow the step-by-step submission checklist in [docs/CHROME_WEB_STORE_DEPLOYMENT_GUIDE.md](docs/CHROME_WEB_STORE_DEPLOYMENT_GUIDE.md).
- **Cloud Hosting (Web Backend)**:
  - **Render / Railway / Heroku**: Ready out-of-the-box via `Procfile`.
  - **PythonAnywhere**: Pre-configured template in `deploy/wsgi_pythonanywhere.py`.

---

## 🔒 Security & Privacy

- API keys entered in the Chrome Extension are stored exclusively in `chrome.storage.local` on your device and sent only over HTTPS directly to your chosen LLM provider (`generativelanguage.googleapis.com` or `api.openai.com`).
- Local secrets (`.env`, `serviceAccountKey.json`), local databases (`users.db`), user datasets (`datasets/`), and build artifacts (`dist/`) are excluded from Git via `.gitignore`.
