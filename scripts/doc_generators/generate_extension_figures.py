"""
generate_extension_figures.py
Generates 4 high-resolution architectural and roadmap diagrams (300 DPI PNG)
for the AetherBI Chrome Extension Technical Report.
"""

import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "docs", "dissertation", "figures"))
os.makedirs(OUT_DIR, exist_ok=True)


def draw_box(ax, x, y, w, h, title, subtitle="", facecolor="#EFF6FF", edgecolor="#1E3A8A", title_color="#1E3A8A", fontsize=9.5):
    rect = patches.FancyBboxPatch(
        (x, y), w, h,
        boxstyle="round,pad=0.02,rounding_size=0.02",
        facecolor=facecolor, edgecolor=edgecolor, linewidth=1.6
    )
    ax.add_patch(rect)
    if subtitle:
        ax.text(x + w / 2, y + h * 0.65, title, ha="center", va="center", fontsize=fontsize, fontweight="bold", color=title_color, family="DejaVu Sans")
        ax.text(x + w / 2, y + h * 0.30, subtitle, ha="center", va="center", fontsize=fontsize - 1.5, color="#334155", family="DejaVu Sans")
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center", fontsize=fontsize, fontweight="bold", color=title_color, family="DejaVu Sans")


def draw_arrow(ax, x1, y1, x2, y2, label="", color="#475569"):
    ax.annotate(
        "", xy=(x2, y2), xytext=(x1, y1),
        arrowprops=dict(arrowstyle="-|>,head_width=0.25,head_length=0.45", color=color, lw=1.5)
    )
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        ax.text(mx, my + 0.02, label, ha="center", va="bottom", fontsize=7.8, color="#475569",
                bbox=dict(boxstyle="round,pad=0.15", facecolor="white", edgecolor="none", alpha=0.85))


def make_fig1():
    fig, ax = plt.subplots(figsize=(10, 5.8))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    ax.text(0.5, 0.96, "Figure 1: AetherBI Chrome Extension (Manifest V3) System Architecture", ha="center", va="center", fontsize=12.5, fontweight="bold", color="#0F172A")

    # Zone 1: Webpage & Content Scripts
    draw_box(ax, 0.03, 0.56, 0.28, 0.32, "Webpage & Frames", "HTML, ChatGPT, Excel Grids,\nShadow DOM, iframes", facecolor="#F8FAFC", edgecolor="#64748B", title_color="#0F172A")
    draw_box(ax, 0.05, 0.59, 0.24, 0.13, "content.js + content.css", "Deep Scraper & Point-Click", facecolor="#DBEAFE", edgecolor="#2563EB", title_color="#1E40AF", fontsize=8.8)

    # Zone 2: Service Worker & Storage
    draw_box(ax, 0.36, 0.68, 0.28, 0.18, "background.js (SW)", "Badge Counter, Context Menus,\nSidePanel & Message Hub", facecolor="#EEF2FF", edgecolor="#4F46E5", title_color="#3730A3")
    draw_box(ax, 0.36, 0.44, 0.28, 0.16, "chrome.storage.local", "Datasets, History, Theme,\nSandboxed User API Key", facecolor="#ECFDF5", edgecolor="#059669", title_color="#065F46")

    # Zone 3: Extension UI Layer
    draw_box(ax, 0.03, 0.08, 0.61, 0.28, "Extension UI Workspace (Zero Remote Code — MV3 CSP Compliant)", "", facecolor="#F1F5F9", edgecolor="#334155", title_color="#0F172A", fontsize=9)
    ax.text(0.335, 0.33, "Extension UI Workspace (Zero Remote Code — MV3 CSP Compliant)", ha="center", va="center", fontsize=9, fontweight="bold", color="#0F172A")
    draw_box(ax, 0.05, 0.11, 0.17, 0.18, "popup.html / js", "Quick Table Scan\nPaste & Launchers", facecolor="#FFFFFF", edgecolor="#0284C7", title_color="#0369A1", fontsize=8.5)
    draw_box(ax, 0.24, 0.11, 0.20, 0.18, "sidepanel.html / js", "7-Tab BI Studio\nSide Panel + ?full=1", facecolor="#FFFFFF", edgecolor="#0284C7", title_color="#0369A1", fontsize=8.5)
    draw_box(ax, 0.46, 0.11, 0.16, 0.18, "Local Engines", "client_cleaner.js\nclient_analytics.js\nChart.js 4.4.1", facecolor="#E0F2FE", edgecolor="#0369A1", title_color="#0C4A6E", fontsize=8)

    # Zone 4: External Cloud / Optional Flask
    draw_box(ax, 0.70, 0.56, 0.27, 0.28, "BYO-API-Key LLM APIs", "Google Gemini (2.0/1.5 Flash)\nOpenAI (GPT-4o-mini)\nDirect HTTPS JSON Mode", facecolor="#FFFBEB", edgecolor="#D97706", title_color="#92400E")
    draw_box(ax, 0.70, 0.14, 0.27, 0.24, "Optional Flask Bridge", "http://127.0.0.1:5000\nSQLite & Firebase Sync\n(/import_extracted)", facecolor="#FDF2F8", edgecolor="#DB2777", title_color="#9D174D")

    draw_arrow(ax, 0.31, 0.76, 0.36, 0.76, "Messages")
    draw_arrow(ax, 0.50, 0.68, 0.50, 0.60, "Persist")
    draw_arrow(ax, 0.34, 0.44, 0.34, 0.36, "Load State")
    draw_arrow(ax, 0.64, 0.25, 0.70, 0.66, "ai_engine.js")
    draw_arrow(ax, 0.64, 0.20, 0.70, 0.24, "Optional Sync")

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, "fig1_extension_architecture.png"), dpi=300, bbox_inches="tight")
    plt.close()


def make_fig2():
    fig, ax = plt.subplots(figsize=(10, 4.8))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    ax.text(0.5, 0.94, "Figure 2: Multi-Strategy Universal Web & ChatGPT Table Extraction Pipeline", ha="center", va="center", fontsize=12, fontweight="bold", color="#0F172A")

    sources = [
        ("HTML <table> Tags", "thead, th, td + iframes", "#DBEAFE", "#2563EB"),
        ("Open Shadow DOM", "TreeWalker queryAllDeep", "#E0E7FF", "#4F46E5"),
        ("ARIA & Spreadsheets", "[role='grid'], Handsontable,\nAG-Grid, Tabulator", "#DCFCE7", "#16A34A"),
        ("ChatGPT & LLM UI", "Markdown |---| tables,\nCanvas <aside>, code blocks", "#FEF3C7", "#D97706"),
        ("Clipboard Fallback", "Ctrl+V TSV / CSV / MD\nauto-delimiter detector", "#FCE7F3", "#DB2777"),
    ]
    for i, (t, s, fc, ec) in enumerate(sources):
        y = 0.74 - i * 0.165
        draw_box(ax, 0.03, y, 0.26, 0.13, t, s, facecolor=fc, edgecolor=ec, title_color="#0F172A", fontsize=8.5)
        draw_arrow(ax, 0.29, y + 0.065, 0.37, 0.48)

    draw_box(ax, 0.37, 0.34, 0.25, 0.28, "Normalization &\nDeduplication", "Header cleanup, cell\nsanitization, signature hash\n& CSV serialization", facecolor="#F8FAFC", edgecolor="#1E3A8A", title_color="#1E3A8A")
    draw_box(ax, 0.37, 0.70, 0.25, 0.15, "MutationObserver", "500ms debounced DOM\nwatch for streamed tables", facecolor="#F1F5F9", edgecolor="#475569", title_color="#0F172A", fontsize=8.5)
    draw_arrow(ax, 0.495, 0.70, 0.495, 0.62, "Re-scan")

    draw_box(ax, 0.70, 0.56, 0.27, 0.20, "Extension Icon Badge", "Real-time table count\nper active browser tab", facecolor="#EEF2FF", edgecolor="#4338CA", title_color="#312E81")
    draw_box(ax, 0.70, 0.22, 0.27, 0.24, "AetherBI Studio State", "Stored in chrome.storage\nReady for Cleaner, Charts\n& BYO-Key AI Predict", facecolor="#ECFDF5", edgecolor="#059669", title_color="#065F46")

    draw_arrow(ax, 0.62, 0.52, 0.70, 0.66, "Count")
    draw_arrow(ax, 0.62, 0.44, 0.70, 0.34, "Dataset JSON")

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, "fig2_universal_scraper_pipeline.png"), dpi=300, bbox_inches="tight")
    plt.close()


def make_fig3():
    fig, ax = plt.subplots(figsize=(10, 4.6))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    ax.text(0.5, 0.93, "Figure 3: Zero-ML In-Browser ETL, Statistical Analytics & AI Pipeline", ha="center", va="center", fontsize=12, fontweight="bold", color="#0F172A")

    draw_box(ax, 0.03, 0.42, 0.20, 0.38, "1. Raw Dataset", "Web Table / Paste /\nCSV / TSV / JSON\n(chrome.storage)", facecolor="#F8FAFC", edgecolor="#64748B", title_color="#0F172A", fontsize=8.8)
    draw_box(ax, 0.28, 0.42, 0.22, 0.38, "2. client_cleaner.js", "20-Step Undo/Redo\nImpute & Deduplicate\nIQR / Z-Score Outliers\nCSP Formula Parser", facecolor="#ECFDF5", edgecolor="#059669", title_color="#065F46", fontsize=8.5)
    draw_box(ax, 0.55, 0.42, 0.21, 0.38, "3. client_analytics.js", "Schema & Stats\nPearson Matrix\nPivot & Anomalies\nOLS Trend Forecast", facecolor="#EFF6FF", edgecolor="#2563EB", title_color="#1E40AF", fontsize=8.5)
    draw_box(ax, 0.80, 0.42, 0.17, 0.38, "4. Outputs", "9 Chart.js Types\nPinned Report\nPNG / CSV / HTML\nPDF Print View", facecolor="#EEF2FF", edgecolor="#4F46E5", title_color="#3730A3", fontsize=8.5)

    draw_box(ax, 0.28, 0.08, 0.48, 0.22, "ai_engine.js (BYO-API-Key: Google Gemini / OpenAI)", "What-If Predictions  •  XAI Driving Factors  •  Conversational Cleaning  •  Dashboard Narrative  •  Q&A", facecolor="#FFFBEB", edgecolor="#D97706", title_color="#92400E", fontsize=8.5)

    draw_arrow(ax, 0.23, 0.61, 0.28, 0.61)
    draw_arrow(ax, 0.50, 0.61, 0.55, 0.61)
    draw_arrow(ax, 0.76, 0.61, 0.80, 0.61)
    draw_arrow(ax, 0.39, 0.42, 0.39, 0.30, "AI Plan")
    draw_arrow(ax, 0.65, 0.42, 0.65, 0.30, "Context")

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, "fig3_client_etl_analytics_flow.png"), dpi=300, bbox_inches="tight")
    plt.close()


def make_fig4():
    fig, ax = plt.subplots(figsize=(10, 5.2))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    ax.text(0.5, 0.94, "Figure 4: Multi-Horizon Future Enhancement Roadmap (v1.1 → v3.0)", ha="center", va="center", fontsize=12, fontweight="bold", color="#0F172A")

    phases = [
        ("v1.1 – v1.3 (Near-Term)", "Extraction & Visuals", [
            "• Multi-Page Pagination Scraper",
            "• Google Sheets / Notion Connectors",
            "• Domain Scraper Recipe Memory",
            "• Boxplot, Violin, Sankey & Geo Maps"
        ], "#EFF6FF", "#2563EB"),
        ("v2.0 (Medium-Term)", "High-Scale WASM & Edge AI", [
            "• DuckDB-WASM SQL (1M+ Rows)",
            "• Apache Arrow & Parquet Support",
            "• Web Workers + OffscreenCanvas",
            "• Offline Chrome Gemini Nano / WebLLM"
        ], "#ECFDF5", "#059669"),
        ("v3.0 (Long-Term)", "Autonomous & Collaborative BI", [
            "• Scheduled chrome.alarms Monitors",
            "• Multi-Tab Relational Table Joins",
            "• Encrypted Team Snapshot Sharing",
            "• Voice BI (Web Speech) & WCAG AAA"
        ], "#FEF3C7", "#D97706"),
    ]
    for i, (hdr, sub, lines, fc, ec) in enumerate(phases):
        x = 0.03 + i * 0.325
        draw_box(ax, x, 0.14, 0.30, 0.70, "", "", facecolor=fc, edgecolor=ec)
        ax.text(x + 0.15, 0.78, hdr, ha="center", va="center", fontsize=10.5, fontweight="bold", color=ec)
        ax.text(x + 0.15, 0.71, sub, ha="center", va="center", fontsize=9, fontweight="bold", color="#0F172A")
        for li, line in enumerate(lines):
            ax.text(x + 0.02, 0.58 - li * 0.11, line, ha="left", va="center", fontsize=8.5, color="#1E293B")
        if i < 2:
            draw_arrow(ax, x + 0.30, 0.49, x + 0.325, 0.49)

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, "fig4_future_roadmap.png"), dpi=300, bbox_inches="tight")
    plt.close()


if __name__ == "__main__":
    make_fig1()
    make_fig2()
    make_fig3()
    make_fig4()
    print("Generated 4 figures in:", OUT_DIR)
