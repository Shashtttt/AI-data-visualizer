# 🚀 Chrome Web Store Deployment & Publishing Guide

This guide provides everything you need to publish your extension to the **Google Chrome Web Store**.

---

## 📦 Package Summary
- **ZIP File**: `dist/aetherbi-chrome-extension-v1.0.0.zip` (located in the `dist/` folder)
- **Package Size**: ~108 KB
- **Manifest Version**: Manifest V3
- **Root File**: `manifest.json` (verified at the root level of the ZIP)

---

## 📋 Step-by-Step Submission Process

### 1. Register for a Chrome Web Store Developer Account
1. Visit the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
2. Sign in with your Google Account.
3. Pay the one-time \$5 USD developer registration fee (if you haven't already).

### 2. Upload Your Package
1. In the Developer Dashboard, click **Add new item**.
2. Drag and drop or browse to select:
   ```
   dist\aetherbi-chrome-extension-v1.0.0.zip
   ```
3. The dashboard will automatically parse and validate `manifest.json`.

---

## 📝 Store Listing Information (Copy & Paste)

### Item Name:
```
AetherBI - Smart Web Table & AI Analytics
```

### Summary / Short Description (Strict 132-character limit):
```
Extract web tables, profile datasets, render instant charts, and generate AI predictions with your own API key.
```

### Category:
```
Productivity / Developer Tools
```

### Detailed Description:
```markdown
Turn your browser into an intelligent data analytics and predictive workbench!

AetherBI allows you to extract tabular data from any website, visualize distributions with Chart.js, and use your own API Key (Google Gemini or OpenAI) as a personal Machine Learning & predictive intelligence engine—with ZERO local Python ML dependencies.

🌟 KEY CAPABILITIES:

1. 🌐 Web Table Scraper & Inspector
• Auto-Discovery: Automatically detects data tables on open webpages (Wikipedia, GitHub, Kaggle, financial portals, and dashboards).
• Point & Click Inspector: Hover and click on any table on the page to extract it instantly.
• Drag & Drop Intake: Drop local .CSV or .TSV files straight into the side panel.

2. 🤖 Bring Your Own API Key (BYO-ML Engine)
• Zero Heavy Dependencies: No complicated Python packages or C++ compiler issues.
• 🔮 Predictive What-If Simulator: Select any target metric, adjust hypothetical parameters, and get instant predictions, confidence ratings, and Explainable AI (SHAP-style) factor impacts.
• 📋 Executive Intelligence Dossier: Automatic industry domain classification, quantitative takeaways, risk warnings, and prioritized recommendations.
• 💬 Conversational Dataset Q&A: Query rows, trends, and anomalies in plain English.

3. 📊 In-Browser Chart Studio
• Renders interactive Bar, Line, Donut, and Scatter plots directly inside Chrome's Side Panel.
• Operates completely offline with bundled Chart.js.

4. 🔒 Privacy-First Design
• Your API key is stored exclusively in your browser's private local storage (chrome.storage.local).
• Direct HTTPS connections to official LLM endpoints (Google Gemini / OpenAI). Your data is never sent to third-party tracking servers.
```

---

## 🛡️ Privacy Practices & Permissions Justification

When submitting to the Chrome Web Store, the review team requires clear justifications for each requested permission:

### 1. Single Purpose:
```
AetherBI's single purpose is to extract tabular data from web pages, visualize it with in-browser charts, and provide AI-driven data intelligence using the user's own API key.
```

### 2. Permissions Justifications:

| Permission | Reviewer Justification |
| :--- | :--- |
| **`activeTab` & `scripting`** | Used exclusively when the user clicks the extension action or "Inspect Table" button to inspect and parse the HTML table elements on the active webpage. |
| **`sidePanel`** | Used to display the persistent analytics, charting studio, and AI prediction workspace side-by-side with the user's browsing tab. |
| **`storage`** | Used to save the user's dataset history, chart preferences, and private LLM API key locally on their machine. |
| **`contextMenus`** | Provides a convenient right-click menu item ("AetherBI: Inspect & Extract Table") so users can quickly extract tables without opening the popup. |
| **Host Permissions (`<all_urls>`)** | Required to allow the user to scrape tabular data from any public website they browse, and to transmit prompts directly to official Generative AI endpoints (`generativelanguage.googleapis.com` / `api.openai.com`). |

### 3. Data Usage Disclosure:
- **Does this extension sell user data?** `No`
- **Does this extension transfer data to third parties?** `No (only to the user's chosen AI provider using their own API key)`
- **Does this extension use data for creditworthiness or lending?** `No`

---

## 🖼️ Store Visual Assets Checklist

To publish on the Chrome Web Store, you need to prepare:
1. **Store Icon (128x128 px):**
   - Ready in your project at `extension/icons/icon128.png`
2. **Screenshots (1280x800 or 640x400 px):**
   - At least 1 screenshot is required (up to 5).
   - Take a screenshot of:
     - The Table Scraper inspecting a Wikipedia table.
     - The Side Panel showing the Chart Studio.
     - The AI Predictions What-If Simulator with predictions.
3. **Small Promo Tile (440x280 px):**
   - An attractive card graphic with the AetherBI logo and tagline.

---

## 🚀 Publishing
1. Fill in the fields above in the Developer Dashboard.
2. Click **Submit for Review**.
3. Chrome Web Store review typically takes between **24 to 48 hours**. Once approved, your extension will be live for everyone!
