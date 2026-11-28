"""
build_endterm_presentation.py
Generates a clean 12-slide 16:9 widescreen PowerPoint (.pptx) for the
End-Term MCA Dissertation-I Evaluation (30 November 2026, Lab 140).
"""

import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor

BG_DARK = RGBColor(11, 17, 32)
CARD_BG = RGBColor(24, 34, 53)
CARD_BORDER = RGBColor(45, 62, 92)
CARD_ACCENT = RGBColor(30, 48, 80)

PRIMARY_BLUE = RGBColor(56, 189, 248)
EMERALD = RGBColor(16, 185, 129)
AMBER = RGBColor(245, 158, 11)
CORAL = RGBColor(244, 63, 94)
PURPLE = RGBColor(168, 85, 247)

TEXT_WHITE = RGBColor(248, 250, 252)
TEXT_LIGHT = RGBColor(226, 232, 240)
TEXT_MUTED = RGBColor(148, 163, 184)

FONT_HEADING = "Segoe UI"
FONT_BODY = "Calibri"
TOTAL_SLIDES = 12


def set_bg(slide):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = BG_DARK


def add_header(slide, title_text, category_text="END-TERM MCA DISSERTATION-I EVALUATION"):
    cat_box = slide.shapes.add_textbox(Inches(0.75), Inches(0.38), Inches(11.8), Inches(0.3))
    tf_c = cat_box.text_frame
    tf_c.margin_left = tf_c.margin_top = tf_c.margin_right = tf_c.margin_bottom = 0
    pc = tf_c.paragraphs[0]
    pc.text = category_text.upper()
    pc.font.name = FONT_HEADING
    pc.font.size = Pt(10)
    pc.font.bold = True
    pc.font.color.rgb = PRIMARY_BLUE

    t_box = slide.shapes.add_textbox(Inches(0.75), Inches(0.68), Inches(11.8), Inches(0.55))
    tf_t = t_box.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = tf_t.margin_right = tf_t.margin_bottom = 0
    pt = tf_t.paragraphs[0]
    pt.text = title_text
    pt.font.name = FONT_HEADING
    pt.font.size = Pt(21)
    pt.font.bold = True
    pt.font.color.rgb = TEXT_WHITE


def add_footer(slide, num):
    box = slide.shapes.add_textbox(Inches(0.75), Inches(7.0), Inches(11.8), Inches(0.32))
    tf = box.text_frame
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = f"Shashvat Rai (25mca011)  |  Supervisor: Dr. Pitamber Verma  |  NCU Gurugram  |  Slide {num} of {TOTAL_SLIDES}"
    p.alignment = PP_ALIGN.RIGHT
    p.font.name = FONT_BODY
    p.font.size = Pt(9.5)
    p.font.color.rgb = TEXT_MUTED


def add_card(slide, left, top, width, height, bg=CARD_BG, border=CARD_BORDER):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = bg
    card.line.color.rgb = border
    card.line.width = Pt(1.2)
    return card


def add_bullets(slide, left, top, width, height, items, font_size=12):
    tb = slide.shapes.add_textbox(left, top, width, height)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    for idx, (prefix, body) in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(7)
        if prefix:
            r1 = p.add_run()
            r1.text = "• " + prefix
            r1.font.bold = True
            r1.font.name = FONT_BODY
            r1.font.size = Pt(font_size)
            r1.font.color.rgb = PRIMARY_BLUE
        r2 = p.add_run()
        r2.text = body
        r2.font.name = FONT_BODY
        r2.font.size = Pt(font_size)
        r2.font.color.rgb = TEXT_LIGHT


def build_ppt():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # SLIDE 1: TITLE
    s1 = prs.slides.add_slide(blank)
    set_bg(s1)
    bar = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.75), Inches(1.1), Inches(0.12), Inches(3.7))
    bar.fill.solid()
    bar.fill.fore_color.rgb = PRIMARY_BLUE
    bar.line.fill.background()

    badge = add_card(s1, Inches(1.1), Inches(1.1), Inches(5.6), Inches(0.4), bg=CARD_ACCENT, border=PRIMARY_BLUE)
    p_b = badge.text_frame.paragraphs[0]
    p_b.text = "END-TERM MCA DISSERTATION-I EVALUATION  •  30 NOV 2026"
    p_b.alignment = PP_ALIGN.CENTER
    p_b.font.name = FONT_HEADING
    p_b.font.size = Pt(10.5)
    p_b.font.bold = True
    p_b.font.color.rgb = PRIMARY_BLUE

    tb = s1.shapes.add_textbox(Inches(1.1), Inches(1.7), Inches(11.4), Inches(2.0))
    tf = tb.text_frame
    tf.word_wrap = True
    p1 = tf.paragraphs[0]
    p1.text = "AetherBI: Browser-Native BI Studio"
    p1.font.name = FONT_HEADING
    p1.font.size = Pt(36)
    p1.font.bold = True
    p1.font.color.rgb = TEXT_WHITE

    p2 = tf.add_paragraph()
    p2.text = "& Manifest V3 Chrome Extension"
    p2.font.name = FONT_HEADING
    p2.font.size = Pt(30)
    p2.font.bold = True
    p2.font.color.rgb = PRIMARY_BLUE

    p3 = tf.add_paragraph()
    p3.text = "Universal Web Table Scraper, Zero-ML Client Analytics & BYO-API-Key Predictive Intelligence"
    p3.font.name = FONT_BODY
    p3.font.size = Pt(14)
    p3.font.color.rgb = TEXT_MUTED

    add_card(s1, Inches(1.1), Inches(4.0), Inches(11.4), Inches(2.5))
    add_bullets(s1, Inches(1.45), Inches(4.25), Inches(5.3), Inches(2.1), [
        ("Candidate: ", "Shashvat Rai (Roll No: 25mca011)"),
        ("Program: ", "MCA (2026–2027) • Lab 140 Evaluation"),
        ("Supervisor: ", "Dr. Pitamber Verma (Dept. of CSE)"),
        ("Institution: ", "The NorthCap University, Gurugram"),
    ], font_size=12.5)
    add_bullets(s1, Inches(6.9), Inches(4.25), Inches(5.3), Inches(2.1), [
        ("Extension Stack: ", "Chrome Manifest V3, ES6+ JS, Chart.js 4.4.1"),
        ("AI Engine: ", "Zero Local ML; BYO API Key (Gemini / OpenAI)"),
        ("Optional Backend: ", "Python 3.14 Flask, Pandas, SQLite, Firebase"),
        ("Release Artifact: ", "dist/aetherbi-chrome-extension-v1.0.0.zip"),
    ], font_size=12.5)
    add_footer(s1, 1)

    # SLIDE 2: PROBLEM STATEMENT
    s2 = prs.slides.add_slide(blank)
    set_bg(s2)
    add_header(s2, "Problem Statement: Bottlenecks in Modern BI & ML Workflows", "MOTIVATION & CHALLENGES")
    cards2 = [
        ("01  Fragmented Web-to-BI Workflow", CORAL, [
            ("Manual Export Friction: ", "Analysts waste up to 80% of time copying tables from ChatGPT, web portals, or Excel previews into desktop BI tools."),
            ("No Live DOM Capture: ", "Existing tools ignore dynamic Markdown tables, Canvas side panels, Shadow DOM, and ARIA web grids."),
        ]),
        ("02  Heavy Local ML Fragility", AMBER, [
            ("Runtime Breakage: ", "Compiled Python ML libraries (Scikit-learn, XGBoost, SHAP) frequently fail on newer runtimes (e.g. Python 3.14) and bloat footprints."),
            ("Retraining Overhead: ", "Classical tabular models require fixed encoding and retraining for every new table schema."),
        ]),
        ("03  Cost & Privacy Barriers", PURPLE, [
            ("Commercial Lock-In: ", "Power BI ($10–$20/mo) and Tableau ($75+/mo) lock automated insights behind expensive enterprise licenses."),
            ("Cloud Exposure: ", "Uploading raw sensitive tables to third-party BI clouds creates unnecessary data residency risks."),
        ]),
    ]
    for i, (ttl, clr, pts) in enumerate(cards2):
        left = Inches(0.75 + i * 4.02)
        add_card(s2, left, Inches(1.45), Inches(3.82), Inches(5.1))
        bar_t = s2.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, Inches(1.45), Inches(3.82), Inches(0.08))
        bar_t.fill.solid(); bar_t.fill.fore_color.rgb = clr; bar_t.line.fill.background()
        tb_t = s2.shapes.add_textbox(left + Inches(0.2), Inches(1.7), Inches(3.4), Inches(0.55))
        tf_tt = tb_t.text_frame; tf_tt.word_wrap = True
        pt = tf_tt.paragraphs[0]; pt.text = ttl; pt.font.name = FONT_HEADING; pt.font.size = Pt(14); pt.font.bold = True; pt.font.color.rgb = clr
        add_bullets(s2, left + Inches(0.2), Inches(2.4), Inches(3.4), Inches(3.9), pts, font_size=12)
    add_footer(s2, 2)

    # SLIDE 3: LITERATURE SURVEY & GAPS
    s3 = prs.slides.add_slide(blank)
    set_bg(s3)
    add_header(s3, "Literature Survey & Competitive Gap Analysis", "RESEARCH BACKGROUND")
    add_card(s3, Inches(0.75), Inches(1.45), Inches(11.83), Inches(5.15))
    tbl = s3.shapes.add_table(6, 3, Inches(1.0), Inches(1.75), Inches(11.33), Inches(4.55)).table
    tbl.columns[0].width = Inches(2.8)
    tbl.columns[1].width = Inches(4.2)
    tbl.columns[2].width = Inches(4.33)
    rows3 = [
        ("Reference / Solution", "Core Contribution", "Research Gap Addressed by AetherBI"),
        ("Kandel et al. (CHI 2011)", "Wrangler visual data cleaning scripts", "Lacks live webpage scraping & zero-server execution"),
        ("Few (2013) & Munzner (2014)", "Dashboard layout & perceptual visual encoding", "Static theory; no automated axis/chart recommendation"),
        ("Hegselmann et al. (AISTATS 2023)", "TabLLM zero-shot tabular LLM inference", "Proves LLMs generalize across schemas without local ML"),
        ("Power BI / Tableau", "Enterprise desktop & cloud BI suites", "High licensing cost; no ChatGPT/web-table scraper"),
        ("AetherBI (Proposed)", "MV3 Extension + JS Analytics + BYO-Key LLM", "Zero install, zero local ML, universal web extraction"),
    ]
    for ri, row in enumerate(rows3):
        for ci, val in enumerate(row):
            cell = tbl.cell(ri, ci)
            cell.fill.solid()
            cell.fill.fore_color.rgb = CARD_ACCENT if ri in (0, 5) else CARD_BG
            p = cell.text_frame.paragraphs[0]
            p.text = val
            p.font.name = FONT_BODY
            p.font.size = Pt(11.5)
            p.font.bold = ri in (0, 5) or ci == 0
            p.font.color.rgb = PRIMARY_BLUE if ri == 0 else (EMERALD if ri == 5 else TEXT_LIGHT)
    add_footer(s3, 3)

    # SLIDE 4: OBJECTIVES & DUAL-MODE SOLUTION
    s4 = prs.slides.add_slide(blank)
    set_bg(s4)
    add_header(s4, "Research Objectives & Dual-Mode Proposed Solution", "INNOVATION & SCOPE")
    add_card(s4, Inches(0.75), Inches(1.45), Inches(5.75), Inches(5.15), border=PRIMARY_BLUE)
    add_bullets(s4, Inches(1.0), Inches(1.75), Inches(5.25), Inches(4.6), [
        ("Standalone Chrome Extension: ", "Dockable Side Panel + Full-Tab BI Studio (?full=1) delivering full website parity with zero server needed."),
        ("Universal Web Table Extraction: ", "Capture tables from ChatGPT Markdown, Canvas sidebars, Excel grids, Shadow DOM, iframes, and Ctrl+V paste."),
        ("Zero Local ML Architecture: ", "Eliminate scikit-learn/XGBoost installation overhead via deterministic JS math + user's own LLM API key."),
        ("End-to-End Privacy: ", "Keep API keys and raw datasets sandboxed inside chrome.storage.local."),
    ], font_size=12.5)
    add_card(s4, Inches(6.8), Inches(1.45), Inches(5.78), Inches(5.15), border=EMERALD)
    add_bullets(s4, Inches(7.05), Inches(1.75), Inches(5.28), Inches(4.6), [
        ("Full ETL & Formula Engine: ", "20-step Undo/Redo, imputation, outlier filtering, and CSP-safe arithmetic formula columns."),
        ("Smart Analytics Suite: ", "Pearson correlation heatmaps, interactive pivot matrices, Z-score anomaly audits, and OLS trend forecasts."),
        ("Dashboard Report Builder: ", "Pin charts across 9 Chart.js types and export standalone HTML reports or print-ready PDFs."),
        ("Optional Flask Bridge: ", "Push extracted tables to http://127.0.0.1:5000 for SQLite/Firebase persistence."),
    ], font_size=12.5)
    add_footer(s4, 4)

    # SLIDE 5: SYSTEM ARCHITECTURE
    s5 = prs.slides.add_slide(blank)
    set_bg(s5)
    add_header(s5, "Decoupled Browser-Native Architecture (Zero Local ML)", "SYSTEM ARCHITECTURE")
    layers = [
        ("1. Universal DOM Scraper (content.js)", PRIMARY_BLUE, "Deep Shadow DOM TreeWalker + all_frames + MutationObserver + Markdown/ARIA grid parsers + Point & Click Inspector."),
        ("2. Client ETL & Cleaner (client_cleaner.js)", EMERALD, "20-step Undo/Redo history, deduplication, 7 imputation modes, IQR/Z-score filtering, CSP-safe shunting-yard formulas."),
        ("3. Statistical & Chart Engine (client_analytics.js)", PURPLE, "Column profiling, Pearson correlation matrix, pivot heatmap, OLS forecast, Z-score anomalies, 9 Chart.js archetypes."),
        ("4. BYO-API-Key AI Engine (ai_engine.js)", AMBER, "Direct HTTPS REST inference to Google Gemini / OpenAI using user's key in chrome.storage.local (Predict, Dossier, Q&A, ETL)."),
        ("5. Optional Flask Cloud Bridge (backend/app.py)", TEXT_MUTED, "CORS-enabled REST API (/api/datasets/import_extracted, /health) with SQLite & Firebase Storage fallback."),
    ]
    for idx, (ttl, clr, desc) in enumerate(layers):
        top = Inches(1.4 + idx * 1.08)
        add_card(s5, Inches(0.75), top, Inches(11.83), Inches(0.92), border=clr)
        tb = s5.shapes.add_textbox(Inches(1.0), top + Inches(0.12), Inches(11.3), Inches(0.7))
        tf = tb.text_frame; tf.word_wrap = True
        p = tf.paragraphs[0]
        r1 = p.add_run(); r1.text = ttl + "  —  "; r1.font.bold = True; r1.font.size = Pt(12.5); r1.font.color.rgb = clr; r1.font.name = FONT_HEADING
        r2 = p.add_run(); r2.text = desc; r2.font.size = Pt(11.5); r2.font.color.rgb = TEXT_LIGHT; r2.font.name = FONT_BODY
    add_footer(s5, 5)

    # SLIDE 6: UNIVERSAL SCRAPER
    s6 = prs.slides.add_slide(blank)
    set_bg(s6)
    add_header(s6, "Universal Web, ChatGPT Canvas & Spreadsheet Extraction", "INGESTION ENGINE")
    add_card(s6, Inches(0.75), Inches(1.45), Inches(11.83), Inches(5.15))
    add_bullets(s6, Inches(1.05), Inches(1.75), Inches(11.2), Inches(4.6), [
        ("Standard & Nested HTML Tables: ", "Parses <table>, <thead>, <th>, and <td> structures across main documents and embedded iframes (all_frames: true)."),
        ("ChatGPT & LLM Chat Interfaces: ", "Detects streamed pipe-delimited Markdown tables (| Col1 | Col2 |) inside chat bubbles, <pre>/<code> blocks, and Canvas sidebars (<aside>, [data-testid*='canvas'])."),
        ("Spreadsheet Web Frameworks: ", "Extracts virtualized grid tables including Handsontable (.htCore), AG-Grid (.ag-root), Tabulator, and ARIA [role='grid'] components."),
        ("Shadow DOM Traversal: ", "Recursive TreeWalker inspects open shadowRoot trees inside modern web components."),
        ("Real-Time MutationObserver: ", "Automatically updates the toolbar badge counter as tables stream in or side panels open dynamically."),
        ("Zero-Friction Fallback (Ctrl+V): ", "1-click 'Paste Table' auto-detects Excel TSV, CSV, semicolon-CSV, and Markdown directly from the system clipboard."),
    ], font_size=12.5)
    add_footer(s6, 6)

    # SLIDE 7: IN-BROWSER CLEANER, ANALYTICS & REPORT BUILDER
    s7 = prs.slides.add_slide(blank)
    set_bg(s7)
    add_header(s7, "Full Website Feature Parity Inside the Extension", "ETL, ANALYTICS & REPORTING")
    cols7 = [
        ("🧹 Interactive Data Cleaner", EMERALD, [
            ("Undo / Redo Stack: ", "20-step deterministic version history."),
            ("Missing Imputation: ", "Mean, Median, Mode, FFill, BFill, 0, Drop."),
            ("Outliers & Text: ", "IQR / Z-score filtering, Trim/Case ops."),
            ("CSP-Safe Formulas: ", "Arithmetic columns like [Revenue] - [Cost] without eval()."),
            ("AI Cleaning Plans: ", "Natural-language ETL via API key."),
        ]),
        ("🧠 Smart Analytics Suite", PRIMARY_BLUE, [
            ("Pearson Matrix: ", "Color-coded pairwise correlation heatmap."),
            ("Pivot Table Matrix: ", "Row × Column cross-tabulation with heat intensity."),
            ("Anomaly Audit: ", "Flags extreme records exceeding ±2.5σ."),
            ("OLS Trend Forecast: ", "Linear regression extrapolation with R² score."),
        ]),
        ("📊 Graphs & Reports", PURPLE, [
            ("9 Chart Archetypes: ", "Column, Bar, Line, Area, Pie, Donut, Polar, Radar, Scatter."),
            ("Group-By & Palettes: ", "Multi-series splitting + 4 visual themes."),
            ("Dashboard Pinning: ", "Pin visuals to multi-chart report grid."),
            ("Export Options: ", "High-res PNG, CSV, Standalone HTML & PDF Print."),
        ]),
    ]
    for i, (ttl, clr, pts) in enumerate(cols7):
        left = Inches(0.75 + i * 4.02)
        add_card(s7, left, Inches(1.45), Inches(3.82), Inches(5.15), border=clr)
        tb = s7.shapes.add_textbox(left + Inches(0.2), Inches(1.65), Inches(3.4), Inches(0.45))
        p = tb.text_frame.paragraphs[0]; p.text = ttl; p.font.name = FONT_HEADING; p.font.size = Pt(13.5); p.font.bold = True; p.font.color.rgb = clr
        add_bullets(s7, left + Inches(0.2), Inches(2.2), Inches(3.4), Inches(4.2), pts, font_size=11.5)
    add_footer(s7, 7)

    # SLIDE 8: BYO-API-KEY AI ENGINE
    s8 = prs.slides.add_slide(blank)
    set_bg(s8)
    add_header(s8, "Hybrid In-Browser ML (3 Algorithms) + BYO-Key AI Engine", "HYBRID ML & AI")
    add_card(s8, Inches(0.75), Inches(1.45), Inches(11.83), Inches(5.15), border=AMBER)
    add_bullets(s8, Inches(1.05), Inches(1.75), Inches(11.2), Inches(4.6), [
        ("1. Multiple Linear Regression (client_ml.js): ", "Standardized Batch Gradient Descent with L2 regularization; computes R², RMSE, MAE & feature weights (β) in <15ms."),
        ("2. K-Nearest Neighbors (KNN Classification): ", "Mixed numeric Min-Max + categorical distance with 80/20 train/test evaluation; shows Test Accuracy % & top 3 nearest neighbors."),
        ("3. K-Means Clustering (Unsupervised ML): ", "Segments datasets into K=2..5 clusters, computes Inertia & centroid averages, and renders color-coded Chart.js scatter plots."),
        ("4. BYO-API-Key AI Explainer (Gemini / OpenAI): ", "Interprets real ML metrics into business recommendations, runs Executive Dossiers & Q&A—with zero Python ML libraries."),
    ], font_size=12.5)
    add_footer(s8, 8)

    # SLIDE 9: IMPLEMENTATION & VERIFICATION RESULTS
    s9 = prs.slides.add_slide(blank)
    set_bg(s9)
    add_header(s9, "Implementation Verification, Quality Checks & Packaging", "RESULTS & TESTING")
    add_card(s9, Inches(0.75), Inches(1.45), Inches(11.83), Inches(5.15))
    t9 = s9.shapes.add_table(7, 3, Inches(1.0), Inches(1.75), Inches(11.33), Inches(4.55)).table
    t9.columns[0].width = Inches(3.2); t9.columns[1].width = Inches(5.3); t9.columns[2].width = Inches(2.83)
    rows9 = [
        ("Verification Suite", "Scope & Command Executed", "Result"),
        ("JavaScript Syntax & ML Tests", "node --check (8 JS files) + Linear Reg / KNN / K-Means tests", "PASS (R²=0.908, KNN=100%)"),
        ("Manifest V3 CSP Security", "HTML audit for inline <script> & onclick handlers", "PASS (Zero violations)"),
        ("Chrome Web Store Archive", "zipfile.testzip() on dist/aetherbi-chrome-extension-v1.0.0.zip", "PASS (19 files, 131,317 B)"),
        ("Backend Python Compilation", "python -m py_compile on app.py & utility scripts", "PASS (0 errors)"),
        ("Live Server & CSS Fix", "GET /health (200 OK) & fixed overlapping modal overlay CSS", "PASS (Verified live)"),
        ("Clean Repository Structure", "Organized into extension/, backend/, docs/, scripts/, tests/, dist/", "PASS (Production clean)"),
    ]
    for ri, row in enumerate(rows9):
        for ci, val in enumerate(row):
            cell = t9.cell(ri, ci)
            cell.fill.solid(); cell.fill.fore_color.rgb = CARD_ACCENT if ri == 0 else CARD_BG
            p = cell.text_frame.paragraphs[0]; p.text = val; p.font.name = FONT_BODY; p.font.size = Pt(11.5)
            p.font.bold = ri == 0 or ci == 2
            p.font.color.rgb = PRIMARY_BLUE if ri == 0 else (EMERALD if ci == 2 else TEXT_LIGHT)
    add_footer(s9, 9)

    # SLIDE 10: RESEARCH OUTCOMES & PUBLICATION RECORD
    s10 = prs.slides.add_slide(blank)
    set_bg(s10)
    add_header(s10, "Research Outcomes, Artifacts & Publication Record", "CONTRIBUTIONS & DELIVERABLES")
    add_card(s10, Inches(0.75), Inches(1.45), Inches(11.83), Inches(5.15), border=PRIMARY_BLUE)
    add_bullets(s10, Inches(1.05), Inches(1.75), Inches(11.2), Inches(4.6), [
        ("Contribution 1 — Zero-ML Browser BI Architecture: ", "Decoupled statistical visualization (pure JS) from predictive reasoning (BYO-API-Key LLM), resolving runtime dependency failures."),
        ("Contribution 2 — Universal AI-Chat & Web Scraper: ", "Unified extractor covering HTML tables, ChatGPT Markdown, Canvas sidebars, ARIA grids, Shadow DOM, and clipboard paste."),
        ("Contribution 3 — Store-Ready Software Package: ", "Compiled distributable Chrome Web Store release (dist/aetherbi-chrome-extension-v1.0.0.zip) + Chrome Web Store Deployment Guide."),
        ("Publication Status: ", "[Update with Paper Title / Conference / Journal Submission Status if applicable]."),
        ("Hackathon / Competition Record: ", "[Update with Hackathon / Competition Participation Evidence if applicable]."),
    ], font_size=12.5)
    add_footer(s10, 10)

    # SLIDE 11: GANTT CHART
    s11 = prs.slides.add_slide(blank)
    set_bg(s11)
    add_header(s11, "Project Timeline & Milestones (July – November 2026)", "GANTT CHART")
    add_card(s11, Inches(0.75), Inches(1.45), Inches(11.83), Inches(5.15))
    t11 = s11.shapes.add_table(8, 4, Inches(1.0), Inches(1.75), Inches(11.33), Inches(4.55)).table
    t11.columns[0].width = Inches(1.4); t11.columns[1].width = Inches(5.73); t11.columns[2].width = Inches(2.4); t11.columns[3].width = Inches(1.8)
    rows11 = [
        ("Phase", "Key Activities & Deliverables", "Duration", "Status"),
        ("Phase 1", "Literature Survey, Gap Analysis & System Architecture Design", "Jul 2026 (W1–W2)", "Completed"),
        ("Phase 2", "Flask Backend, SQLite/Firebase Auth & Pandas Cleaning Engine", "Aug 2026 (W3–W6)", "Completed"),
        ("Phase 3", "Chart.js Dashboard Builder & Mid-Term Synopsis Defense", "Sep 2026 (W7–W12)", "Completed"),
        ("Phase 4", "Manifest V3 Chrome Extension, Side Panel & Full-Tab BI Studio", "Oct 2026 (W13–W15)", "Completed"),
        ("Phase 5", "Zero-ML Cleaner/Analytics & BYO-API-Key AI Engine Migration", "Nov 2026 (W16–W17)", "Completed"),
        ("Phase 6", "Universal ChatGPT/Grid Scraper & Chrome Web Store Packaging", "Nov 2026 (W18–W19)", "Completed"),
        ("Phase 7", "Repo Cleanup, Final Dissertation Report, PPT & LMS Submission", "Nov 2026 (W20)", "Ready (30 Nov)"),
    ]
    for ri, row in enumerate(rows11):
        for ci, val in enumerate(row):
            cell = t11.cell(ri, ci)
            cell.fill.solid(); cell.fill.fore_color.rgb = CARD_ACCENT if ri == 0 else CARD_BG
            p = cell.text_frame.paragraphs[0]; p.text = val; p.font.name = FONT_BODY; p.font.size = Pt(11)
            p.font.bold = ri == 0 or ci in (0, 3)
            p.font.color.rgb = PRIMARY_BLUE if ri == 0 else (EMERALD if ci == 3 else TEXT_LIGHT)
    add_footer(s11, 11)

    # SLIDE 12: CONCLUSION & FUTURE SCOPE
    s12 = prs.slides.add_slide(blank)
    set_bg(s12)
    add_header(s12, "Conclusion, Limitations & Future Roadmap", "WRAP-UP & DEMO")
    add_card(s12, Inches(0.75), Inches(1.45), Inches(5.75), Inches(5.15), border=EMERALD)
    add_bullets(s12, Inches(1.0), Inches(1.75), Inches(5.25), Inches(4.6), [
        ("Conclusion: ", "AetherBI delivers complete self-service data extraction, cleaning, visualization, and AI prediction directly inside Chrome."),
        ("Zero Friction: ", "Works offline for all BI/charting tasks and uses the user's own API key for AI reasoning."),
        ("Current Limits: ", "Browser memory optimal up to ~50k rows; LLM inference summarizes top sample rows."),
    ], font_size=12.5)
    add_card(s12, Inches(6.8), Inches(1.45), Inches(5.78), Inches(5.15), border=PRIMARY_BLUE)
    add_bullets(s12, Inches(7.05), Inches(1.75), Inches(5.28), Inches(4.6), [
        ("Chrome Web Store Launch: ", "Public listing via dist/aetherbi-chrome-extension-v1.0.0.zip."),
        ("DuckDB-WASM Integration: ", "In-browser SQL & multi-million row Parquet processing."),
        ("Live Demonstration: ", "Ready to demo Side Panel scraping, Chart Studio & BYO-Key Prediction!"),
    ], font_size=12.5)
    add_footer(s12, 12)

    out_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "docs", "dissertation"))
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "AetherBI_EndTerm_Dissertation_Defense.pptx")
    prs.save(out_path)
    print(f"Generated End-Term PPT: {out_path}")


if __name__ == "__main__":
    build_ppt()
