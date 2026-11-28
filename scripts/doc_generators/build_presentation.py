"""
build_presentation.py
Generates a 20-slide executive PowerPoint presentation (.pptx)
for the MCA Dissertation Project:
"AetherBI: Autonomous Browser-Native Data Intelligence, Interactive Visualization, and AutoML Platform"
by Shashvat Rai.
"""

import sys
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor

# ==========================================
# DESIGN SYSTEM & COLOR PALETTE
# ==========================================
BG_DARK = RGBColor(11, 17, 32)        # Deep Navy / Slate 950 #0B1120
CARD_BG = RGBColor(24, 34, 53)        # Card Slate #182235
CARD_BORDER = RGBColor(45, 62, 92)    # Subtle Border #2D3E5C
CARD_ACCENT = RGBColor(30, 48, 80)    # Elevated Box #1E3050

PRIMARY_BLUE = RGBColor(56, 189, 248) # Electric Sky Blue #38BDF8
ROYAL_BLUE = RGBColor(37, 99, 235)    # Brand Blue #2563EB
EMERALD = RGBColor(16, 185, 129)      # Mint / Success #10B981
AMBER = RGBColor(245, 158, 11)        # Warning / Highlight #F59E0B
CORAL = RGBColor(244, 63, 94)         # Accent Red / Coral #F43F5E
PURPLE = RGBColor(168, 85, 247)       # Purple Accent #A855F7

TEXT_WHITE = RGBColor(248, 250, 252)  # #F8FAFC
TEXT_LIGHT = RGBColor(226, 232, 240)  # #E2E8F0
TEXT_MUTED = RGBColor(148, 163, 184)  # #94A3B8
TEXT_DARK = RGBColor(15, 23, 42)

FONT_HEADING = "Segoe UI"
FONT_BODY = "Calibri"

TOTAL_SLIDES = 20

def set_slide_background(slide):
    """Sets slide background to solid deep slate theme."""
    background = slide.background
    fill = background.fill
    fill.solid()
    fill.fore_color.rgb = BG_DARK

def add_header(slide, title_text, category_text="AETHERBI DISSERTATION DEFENSE"):
    """Adds a standard executive header to content slides."""
    cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.5), Inches(0.35))
    tf_cat = cat_box.text_frame
    tf_cat.word_wrap = True
    tf_cat.margin_left = tf_cat.margin_top = tf_cat.margin_right = tf_cat.margin_bottom = 0
    p_cat = tf_cat.paragraphs[0]
    p_cat.text = category_text.upper()
    p_cat.font.name = FONT_HEADING
    p_cat.font.size = Pt(10)
    p_cat.font.bold = True
    p_cat.font.color.rgb = PRIMARY_BLUE

    title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.72), Inches(11.5), Inches(0.6))
    tf_title = title_box.text_frame
    tf_title.word_wrap = True
    tf_title.margin_left = tf_title.margin_top = tf_title.margin_right = tf_title.margin_bottom = 0
    p_title = tf_title.paragraphs[0]
    p_title.text = title_text
    p_title.font.name = FONT_HEADING
    p_title.font.size = Pt(22)
    p_title.font.bold = True
    p_title.font.color.rgb = TEXT_WHITE

def add_footer(slide, current_slide, total_slides=TOTAL_SLIDES):
    """Adds subtle footer with project name and slide count."""
    footer_box = slide.shapes.add_textbox(Inches(0.8), Inches(7.0), Inches(11.733), Inches(0.3))
    tf = footer_box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    
    p = tf.paragraphs[0]
    p.text = "Shashvat Rai | MCA Dissertation Project Defense | AetherBI Platform"
    p.font.name = FONT_BODY
    p.font.size = Pt(9)
    p.font.color.rgb = TEXT_MUTED

    p2 = tf.add_paragraph()
    p2.text = f"{current_slide} / {total_slides}"
    p2.alignment = PP_ALIGN.RIGHT
    p2.font.name = FONT_BODY
    p2.font.size = Pt(9)
    p2.font.bold = True
    p2.font.color.rgb = PRIMARY_BLUE

def add_card(slide, left, top, width, height, bg_color=CARD_BG, border_color=CARD_BORDER):
    """Creates a stylized background card container."""
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = bg_color
    card.line.color.rgb = border_color
    card.line.width = Pt(1.2)
    return card

def append_run(paragraph, text="", bold=False, color=None, size_pt=None, font_name=None):
    """Safely appends a run to a python-pptx paragraph."""
    r = paragraph.add_run()
    r.text = text
    if bold is not None:
        r.font.bold = bold
    if color is not None:
        r.font.color.rgb = color
    if size_pt is not None:
        r.font.size = Pt(size_pt)
    if font_name is not None:
        r.font.name = font_name
    return r

def create_presentation(output_path):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # ==========================================
    # SLIDE 1: TITLE SLIDE
    # ==========================================
    s1 = prs.slides.add_slide(blank_layout)
    set_slide_background(s1)

    bar = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.2), Inches(0.12), Inches(3.6))
    bar.fill.solid()
    bar.fill.fore_color.rgb = PRIMARY_BLUE
    bar.line.fill.background()

    badge = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.15), Inches(1.2), Inches(3.8), Inches(0.38))
    badge.fill.solid()
    badge.fill.fore_color.rgb = CARD_ACCENT
    badge.line.color.rgb = PRIMARY_BLUE
    badge.line.width = Pt(1)
    tf_b = badge.text_frame
    p_b = tf_b.paragraphs[0]
    p_b.text = "MCA DISSERTATION FINAL DEFENSE & VIVA"
    p_b.alignment = PP_ALIGN.CENTER
    p_b.font.name = FONT_HEADING
    p_b.font.size = Pt(10)
    p_b.font.bold = True
    p_b.font.color.rgb = PRIMARY_BLUE

    t_box = s1.shapes.add_textbox(Inches(1.15), Inches(1.75), Inches(11.0), Inches(1.6))
    tf_t = t_box.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = tf_t.margin_right = tf_t.margin_bottom = 0
    
    p_t1 = tf_t.paragraphs[0]
    p_t1.text = "AetherBI: Autonomous Browser-Native"
    p_t1.font.name = FONT_HEADING
    p_t1.font.size = Pt(36)
    p_t1.font.bold = True
    p_t1.font.color.rgb = TEXT_WHITE

    p_t2 = tf_t.add_paragraph()
    p_t2.text = "Data Intelligence, Visualization & AutoML Platform"
    p_t2.font.name = FONT_HEADING
    p_t2.font.size = Pt(32)
    p_t2.font.bold = True
    p_t2.font.color.rgb = PRIMARY_BLUE

    p_t3 = tf_t.add_paragraph()
    p_t3.text = "An Implementation-Based Architecture for Democratizing Predictive Analytics with Zero Cloud Dependency"
    p_t3.font.name = FONT_BODY
    p_t3.font.size = Pt(14)
    p_t3.font.color.rgb = TEXT_MUTED

    meta_card = add_card(s1, Inches(1.15), Inches(3.9), Inches(11.3), Inches(2.7))
    tf_mc = meta_card.text_frame
    tf_mc.word_wrap = True
    tf_mc.margin_left = tf_mc.margin_right = Inches(0.4)
    tf_mc.margin_top = Inches(0.3)

    p_mc1 = tf_mc.paragraphs[0]
    p_mc1.text = "Candidate Details & Academic Affiliation"
    p_mc1.font.name = FONT_HEADING
    p_mc1.font.size = Pt(13)
    p_mc1.font.bold = True
    p_mc1.font.color.rgb = PRIMARY_BLUE

    col1 = s1.shapes.add_textbox(Inches(1.5), Inches(4.45), Inches(5.2), Inches(1.9))
    tf_c1 = col1.text_frame
    tf_c1.word_wrap = True
    tf_c1.margin_left = tf_c1.margin_top = 0
    lines_c1 = [
        ("Candidate / Researcher: ", "Shashvat Rai"),
        ("Degree / Specialization: ", "Master of Computer Applications (MCA)"),
        ("Project Domain: ", "Business Intelligence (BI) & Applied AutoML"),
        ("Project Supervisor / Guide: ", "[Guide / Supervisor Name]"),
    ]
    for idx, (label, val) in enumerate(lines_c1):
        p = tf_c1.paragraphs[0] if idx == 0 else tf_c1.add_paragraph()
        append_run(p, label, bold=True, color=TEXT_MUTED, size_pt=11)
        append_run(p, val, bold=True, color=TEXT_WHITE, size_pt=11)

    col2 = s1.shapes.add_textbox(Inches(7.0), Inches(4.45), Inches(5.2), Inches(1.9))
    tf_c2 = col2.text_frame
    tf_c2.word_wrap = True
    tf_c2.margin_left = tf_c2.margin_top = 0
    lines_c2 = [
        ("Academic Institution: ", "[University / College Name]"),
        ("Department: ", "Department of Computer Science & Engineering"),
        ("Academic Session: ", "2025-2026"),
        ("Working Prototype URL: ", "http://127.0.0.1:5000 (Fully Operational Localhost)"),
    ]
    for idx, (label, val) in enumerate(lines_c2):
        p = tf_c2.paragraphs[0] if idx == 0 else tf_c2.add_paragraph()
        append_run(p, label, bold=True, color=TEXT_MUTED, size_pt=11)
        append_run(p, val, bold=True, color=EMERALD if "http" in val else TEXT_WHITE, size_pt=11)

    add_footer(s1, 1)

    # ==========================================
    # SLIDE 2: PROJECT OVERVIEW & EXECUTIVE SUMMARY
    # ==========================================
    s2 = prs.slides.add_slide(blank_layout)
    set_slide_background(s2)
    add_header(s2, "Executive Summary & Core Value Proposition")

    pillars = [
        ("01", "Zero-Latency Ingestion", PRIMARY_BLUE, 
         "Universal multi-format parser supporting .csv, .xlsx, .json, .tsv, and .parquet. Automatically infers schemas, missingness ratios, and data types in <500 ms without external database staging."),
        ("02", "Interactive Visual Cleaner", EMERALD, 
         "In-memory ETL transformation pipeline. Provides Mean/Median/Mode imputation, IQR/Z-score outlier filtering, and categorical encoding backed by an atomic linear Undo/Redo history stack."),
        ("03", "18+ Archetype BI Suite", PURPLE, 
         "High-performance HTML5 Canvas rendering via Chart.js v4.x. Renders multi-axis comparisons, compositions, distributions, boxplots, treemaps, and gauges with 8 glassmorphic theme palettes."),
        ("04", "7-Step Explainable AutoML", AMBER, 
         "End-to-end predictive pipeline benchmarking Random Forest, XGBoost, and Linear models. Features game-theoretic TreeSHAP feature attribution and real-time reactive What-If scenario sliders.")
    ]

    for idx, (num, title, color, desc) in enumerate(pillars):
        left = Inches(0.8 + idx * 2.98)
        card = add_card(s2, left, Inches(1.5), Inches(2.82), Inches(4.1))
        
        p_badge = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left + Inches(0.2), Inches(1.75), Inches(0.7), Inches(0.35))
        p_badge.fill.solid()
        p_badge.fill.fore_color.rgb = color
        p_badge.line.fill.background()
        tf_pb = p_badge.text_frame
        p = tf_pb.paragraphs[0]
        p.text = num
        p.alignment = PP_ALIGN.CENTER
        p.font.bold = True
        p.font.size = Pt(11)
        p.font.color.rgb = BG_DARK

        t_box = s2.shapes.add_textbox(left + Inches(0.2), Inches(2.25), Inches(2.42), Inches(0.6))
        tf = t_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_HEADING
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = TEXT_WHITE

        d_box = s2.shapes.add_textbox(left + Inches(0.2), Inches(2.95), Inches(2.42), Inches(2.4))
        tf_d = d_box.text_frame
        tf_d.word_wrap = True
        tf_d.margin_left = tf_d.margin_top = 0
        p = tf_d.paragraphs[0]
        p.text = desc
        p.font.name = FONT_BODY
        p.font.size = Pt(11)
        p.font.color.rgb = TEXT_LIGHT

    bot_card = add_card(s2, Inches(0.8), Inches(5.8), Inches(11.733), Inches(0.95), bg_color=CARD_ACCENT, border_color=PRIMARY_BLUE)
    tf_bot = bot_card.text_frame
    tf_bot.word_wrap = True
    tf_bot.margin_left = Inches(0.4)
    tf_bot.margin_top = Inches(0.2)
    p_b1 = tf_bot.paragraphs[0]
    append_run(p_b1, "KEY BREAKTHROUGH: ", bold=True, color=PRIMARY_BLUE, size_pt=11)
    append_run(p_b1, "Eliminates recurring commercial cloud fees ($10-$75/user/month) while preserving 100% data residency by executing all ETL, visualization, and ML inference within the local web browser.", color=TEXT_LIGHT, size_pt=11)

    add_footer(s2, 2)

    # ==========================================
    # SLIDE 3: PROBLEM STATEMENT & INDUSTRY BOTTLENECK
    # ==========================================
    s3 = prs.slides.add_slide(blank_layout)
    set_slide_background(s3)
    add_header(s3, "Problem Statement & Contemporary BI Bottlenecks")

    bottlenecks = [
        ("Exorbitant Commercial Licensing", "Enterprise tools like Microsoft Power BI ($10-$20/user/mo) and Tableau ($75/user/mo) impose severe recurring costs, rendering advanced predictive BI unaffordable for SMEs and researchers.", CORAL),
        ("Cloud Lock-In & Privacy Vulnerability", "Commercial platforms mandate publishing raw data to external third-party cloud infrastructure (Azure / Salesforce Cloud), violating data sovereignty and HIPAA/GDPR mandates.", AMBER),
        ("The Steep Usability & Code Chasm", "Non-technical domain stakeholders are forced to master complex formula syntax (DAX, Power Query M, LOD calculations) or write code in Python/R notebooks to obtain predictive foresight.", PURPLE)
    ]

    for idx, (b_title, b_desc, b_color) in enumerate(bottlenecks):
        top = Inches(1.5 + idx * 1.65)
        card = add_card(s3, Inches(0.8), top, Inches(6.8), Inches(1.45))
        
        tag = s3.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), top, Inches(0.1), Inches(1.45))
        tag.fill.solid()
        tag.fill.fore_color.rgb = b_color
        tag.line.fill.background()

        tb = s3.shapes.add_textbox(Inches(1.1), top + Inches(0.18), Inches(6.3), Inches(1.1))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0
        p = tf.paragraphs[0]
        p.text = b_title
        p.font.name = FONT_HEADING
        p.font.size = Pt(13)
        p.font.bold = True
        p.font.color.rgb = b_color

        p_desc = tf.add_paragraph()
        p_desc.text = b_desc
        p_desc.font.name = FONT_BODY
        p_desc.font.size = Pt(10.5)
        p_desc.font.color.rgb = TEXT_LIGHT

    right_card = add_card(s3, Inches(7.8), Inches(1.5), Inches(4.733), Inches(4.75), bg_color=CARD_ACCENT, border_color=PRIMARY_BLUE)
    tf_rc = right_card.text_frame
    tf_rc.word_wrap = True
    tf_rc.margin_left = Inches(0.4)
    tf_rc.margin_right = Inches(0.4)
    tf_rc.margin_top = Inches(0.35)

    p_rc1 = tf_rc.paragraphs[0]
    p_rc1.text = "Formal Problem Statement"
    p_rc1.font.name = FONT_HEADING
    p_rc1.font.size = Pt(15)
    p_rc1.font.bold = True
    p_rc1.font.color.rgb = PRIMARY_BLUE

    p_rc2 = tf_rc.add_paragraph()
    p_rc2.text = (
        "\nData-driven decision-making within small-to-medium enterprises, academic institutions, "
        "and operational departments is severely constrained by existing Business Intelligence platforms "
        "that require expensive proprietary software licenses, mandate vendor-locked cloud data storage, "
        "impose steep learning curves for formula languages (DAX, M, LOD), and fail to provide accessible predictive machine learning.\n\n"
        "Non-technical domain specialists are consequently unable to independently clean untidy operational records, "
        "explore multidimensional visual patterns, train predictive models, understand feature importance, and simulate future outcomes.\n\n"
        "Therefore, there is an imperative academic and practical need to design, implement, and validate AetherBI - an open-source, "
        "browser-native Data Intelligence and AutoML platform executing entirely within a privacy-preserving local web environment."
    )
    p_rc2.font.name = FONT_BODY
    p_rc2.font.size = Pt(10.5)
    p_rc2.font.color.rgb = TEXT_LIGHT

    add_footer(s3, 3)

    # ==========================================
    # SLIDE 4: FEASIBILITY STUDY (4-DIMENSIONAL)
    # ==========================================
    s4 = prs.slides.add_slide(blank_layout)
    set_slide_background(s4)
    add_header(s4, "Feasibility Study: Technical, Economic, Operational & Schedule")

    feas_cards = [
        ("Technical Feasibility", PRIMARY_BLUE, [
            ("Hardware:", "Runs on standard commodity PC (Intel i5/i7, 8 GB RAM, 512 GB SSD). Absolutely zero GPU dependency."),
            ("Compute Engine:", "Vectorized Python 3.10+ (Flask, Pandas, NumPy, SciPy) processing tabular datasets in server RAM."),
            ("Machine Learning:", "Scikit-learn, XGBoost, and TreeSHAP delivering cross-validated models and explainable attribution in seconds."),
            ("Client Architecture:", "Semantic HTML5, responsive CSS3 glassmorphism, and hardware-accelerated Chart.js on HTML5 canvas.")
        ]),
        ("Economic Feasibility", EMERALD, [
            ("Software Cost:", "Rs 0 / $0 recurring license fees. Built 100% on permissive open-source licenses (MIT, BSD, Apache 2.0)."),
            ("Infrastructure Cost:", "Eliminates monthly cloud VM hosting, serverless charges, or database tier subscriptions."),
            ("Setup Overhead:", "Single repository clone and 1-click batch script launcher (run.bat). Zero multi-tenant complexity.")
        ]),
        ("Operational Feasibility", PURPLE, [
            ("User Persona:", "Tailored for non-technical domain managers, doctors, HR leads, and students who understand data but not code."),
            ("Guided Lifecycle:", "Upload -> Visual Clean -> Smart Visuals -> AutoML Formulation -> What-If Simulation -> PDF Export."),
            ("Turnaround Time:", "Complete analytical workflow executed from raw CSV to exported executive PDF dossier in < 2 minutes.")
        ]),
        ("Schedule Feasibility", AMBER, [
            ("Academic Duration:", "Structured across a rigorous 16-week project lifecycle divided into 5 distinct execution phases."),
            ("Milestone Delivery:", "All seven core objectives successfully achieved, tested, and validated well within academic timeline."),
            ("Artifact Delivery:", "Fully functional software prototype, 58-page comprehensive report, and presentation verified.")
        ])
    ]

    for idx, (title, color, bullets) in enumerate(feas_cards):
        col_idx = idx % 2
        row_idx = idx // 2
        left = Inches(0.8 + col_idx * 5.95)
        top = Inches(1.5 + row_idx * 2.65)
        card = add_card(s4, left, top, Inches(5.75), Inches(2.45))

        tb = s4.shapes.add_textbox(left + Inches(0.25), top + Inches(0.18), Inches(5.25), Inches(2.1))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0

        p_t = tf.paragraphs[0]
        p_t.text = title
        p_t.font.name = FONT_HEADING
        p_t.font.size = Pt(13)
        p_t.font.bold = True
        p_t.font.color.rgb = color

        for b_label, b_text in bullets:
            p_b = tf.add_paragraph()
            append_run(p_b, f"- {b_label} ", bold=True, color=TEXT_WHITE, size_pt=9.5)
            append_run(p_b, b_text, color=TEXT_LIGHT, size_pt=9.5)

    add_footer(s4, 4)

    # ==========================================
    # SLIDE 5: STUDY OF EXISTING SOLUTIONS
    # ==========================================
    s5 = prs.slides.add_slide(blank_layout)
    set_slide_background(s5)
    add_header(s5, "Study of Existing Solutions & Comparative Matrix")

    rows = 5
    cols = 5
    table_shape = s5.shapes.add_table(rows, cols, Inches(0.8), Inches(1.5), Inches(11.733), Inches(4.7))
    tbl = table_shape.table

    col_widths = [Inches(1.8), Inches(2.2), Inches(2.5), Inches(2.5), Inches(2.733)]
    for idx, w in enumerate(col_widths):
        tbl.columns[idx].width = w

    headers = ["Platform", "Core Architecture", "Key Strengths", "Critical Bottlenecks", "AetherBI Resolution"]
    for idx, h in enumerate(headers):
        cell = tbl.cell(0, idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = ROYAL_BLUE
        tf = cell.text_frame
        tf.margin_left = tf.margin_right = Inches(0.15)
        tf.margin_top = Inches(0.12)
        p = tf.paragraphs[0]
        p.text = h
        p.font.name = FONT_HEADING
        p.font.size = Pt(10)
        p.font.bold = True
        p.font.color.rgb = TEXT_WHITE

    comp_data = [
        ("Microsoft Power BI", "Windows Desktop, VertiPaq, Azure Cloud, DAX / M", 
         "Enterprise DAX modeling, deep M365 integration, broad visual catalog.", 
         "Expensive ($10-$20/mo), Windows-only desktop client, cloud data lock-in, complex formula syntax.",
         "100% browser-native, cross-platform, free/open-source, 100% local privacy, zero formula barrier."),
        
        ("Tableau Desktop", "Hyper columnar engine, C++ core, VizQL engine", 
         "Industry gold standard visual flexibility, drag-and-drop shelves.", 
         "Very high cost ($75/user/mo), external TabPy server needed for ML, proprietary .twbx formats.",
         "Native 7-step AutoML pipeline built directly into UI, zero external server dependencies, instant browser run."),
        
        ("Google Looker Studio", "Web SaaS, BigQuery & Cloud SQL connectors", 
         "Free tier, lightweight URL sharing, collaborative report design.", 
         "Mandatory internet connection, no in-memory visual ETL cleaner, zero predictive machine learning.",
         "In-memory local execution, offline capable, complete visual data cleaner with full undo/redo stack."),
        
        ("H2O AutoML / Auto-Sklearn", "Distributed Java & Python CLI / Terminal libraries", 
         "Rigorous model selection, hyperparameter tuning, ensembling.", 
         "Headless/code-only, steep programming barrier for domain users, zero dashboards or visual charts.",
         "Integrates AutoML directly into a glassmorphic dashboard with TreeSHAP and reactive What-If sliders.")
    ]

    for r_idx, row in enumerate(comp_data, start=1):
        bg = CARD_BG if r_idx % 2 == 1 else CARD_ACCENT
        for c_idx, val in enumerate(row):
            cell = tbl.cell(r_idx, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = bg
            tf = cell.text_frame
            tf.word_wrap = True
            tf.margin_left = tf.margin_right = Inches(0.15)
            tf.margin_top = Inches(0.1)
            p = tf.paragraphs[0]
            p.text = val
            p.font.name = FONT_BODY
            p.font.size = Pt(9.2)
            p.font.color.rgb = PRIMARY_BLUE if c_idx == 0 else (EMERALD if c_idx == 4 else TEXT_LIGHT)
            if c_idx == 0 or c_idx == 4:
                p.font.bold = True

    add_footer(s5, 5)

    # ==========================================
    # SLIDE 6: RESEARCH GAPS & SYSTEM INNOVATIONS
    # ==========================================
    s6 = prs.slides.add_slide(blank_layout)
    set_slide_background(s6)
    add_header(s6, "Identified Research Gaps & AetherBI's Technical Innovations")

    gaps = [
        ("GAP 1: THE ETL & MODELING SILO", CORAL,
         "Limitation in Existing Workflow:",
         "Data cleaning (Excel/OpenRefine) and predictive modeling (Jupyter/RStudio) exist as fragmented silos. Analysts must manually cleanse, export intermediate CSV files, and write code to load them into ML libraries.",
         "AetherBI In-Memory Innovation:",
         "Unified in-memory session pipeline. Transformed data states in the visual Data Cleaner immediately feed the AutoML training module without intermediate exports, file reloading, or data degradation."),

        ("GAP 2: THE BLACK-BOX USABILITY HURDLE", AMBER,
         "Limitation in Existing Workflow:",
         "AutoML engines yield abstract accuracy metrics (R2, ROC-AUC, Log-loss) that fail to explain why a prediction occurred or how domain stakeholders can take actionable managerial intervention.",
         "AetherBI In-Memory Innovation:",
         "Native integration of game-theoretic TreeSHAP feature importance rankings paired directly with an Interactive What-If Scenario Simulator featuring real-time client-server recalculation (<50 ms)."),

        ("GAP 3: CLOUD LOCK-IN & DATA PRIVACY HAZARDS", PRIMARY_BLUE,
         "Limitation in Existing Workflow:",
         "Modern BI platforms enforce mandatory telemetry transmission and dataset publication to vendor-locked cloud servers, raising non-compliance risks for medical (HIPAA), financial, and confidential records.",
         "AetherBI In-Memory Innovation:",
         "100% browser-native localhost architecture (http://127.0.0.1:5000). All computations execute in server RAM and client browser, ensuring zero data leakage and total data residency.")
    ]

    for idx, (gap_title, gap_col, lim_label, lim_txt, inn_label, inn_txt) in enumerate(gaps):
        top = Inches(1.5 + idx * 1.7)
        card = add_card(s6, Inches(0.8), top, Inches(11.733), Inches(1.55))

        tab = s6.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), top, Inches(0.12), Inches(1.55))
        tab.fill.solid()
        tab.fill.fore_color.rgb = gap_col
        tab.line.fill.background()

        tb = s6.shapes.add_textbox(Inches(1.15), top + Inches(0.12), Inches(11.2), Inches(1.3))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0

        p_title = tf.paragraphs[0]
        p_title.text = gap_title
        p_title.font.name = FONT_HEADING
        p_title.font.size = Pt(12)
        p_title.font.bold = True
        p_title.font.color.rgb = gap_col

        p_l = tf.add_paragraph()
        append_run(p_l, f"{lim_label} ", bold=True, color=TEXT_WHITE, size_pt=9.5)
        append_run(p_l, lim_txt, color=TEXT_LIGHT, size_pt=9.5)

        p_i = tf.add_paragraph()
        append_run(p_i, f"{inn_label} ", bold=True, color=EMERALD, size_pt=9.5)
        append_run(p_i, inn_txt, color=TEXT_LIGHT, size_pt=9.5)

    add_footer(s6, 6)

    # ==========================================
    # SLIDE 7: RESEARCH OBJECTIVES
    # ==========================================
    s7 = prs.slides.add_slide(blank_layout)
    set_slide_background(s7)
    add_header(s7, "Research & Implementation Objectives (The 7 Milestones)")

    objectives = [
        ("Obj 1", "Multi-Format Ingestion", PRIMARY_BLUE, 
         "Universal parser for .csv, .xlsx, .json, .tsv, and .parquet with automatic schema inference, data-type categorization, and missingness profiling in < 500 ms."),
        ("Obj 2", "In-Memory Visual Cleaner", EMERALD, 
         "Interactive visual ETL providing mean/median/mode imputation, IQR/Z-score outlier filtering, and categorical encoding backed by linear Undo/Redo."),
        ("Obj 3", "Smart Domain Taxonomy", PURPLE, 
         "Autonomous domain detection across 7 major industry verticals (Healthcare, Finance, HR, Sales, Automobile, Inventory, Education) with smart axis mapping."),
        ("Obj 4", "18+ Archetype Chart Canvas", ROYAL_BLUE, 
         "Responsive visualization suite powered by Chart.js on HTML5 canvas, supporting Bar, Stacked Bar, Line, Scatter, Bubble, Boxplot, Treemap, Waterfall, and Gauge."),
        ("Obj 5", "7-Step Guided AutoML Engine", AMBER, 
         "Formulation and automated training of Random Forest, Logistic/Linear Regression, Gradient Boosting, and XGBoost with automated multi-metric leaderboards."),
        ("Obj 6", "Explainable AI & What-If Simulator", CORAL, 
         "TreeSHAP game-theoretic feature importance calculation paired with interactive parameter sliders for dynamic sensitivity analysis (< 50 ms turnaround)."),
        ("Obj 7", "Executive PDF Dossier & Demo", PRIMARY_BLUE, 
         "ReportLab vector PDF and HTML dossier compilation, validated via a fully operational prototype running locally at http://127.0.0.1:5000.")
    ]

    for idx, (tag_txt, title, color, desc) in enumerate(objectives):
        col_idx = 0 if idx < 4 else 1
        row_idx = idx if idx < 4 else idx - 4
        left = Inches(0.8 + col_idx * 5.95)
        top = Inches(1.5 + row_idx * 1.25)
        card = add_card(s7, left, top, Inches(5.75), Inches(1.15))

        tag = s7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left + Inches(0.18), top + Inches(0.18), Inches(0.8), Inches(0.32))
        tag.fill.solid()
        tag.fill.fore_color.rgb = color
        tag.line.fill.background()
        tf_t = tag.text_frame
        p_t = tf_t.paragraphs[0]
        p_t.text = tag_txt
        p_t.alignment = PP_ALIGN.CENTER
        p_t.font.bold = True
        p_t.font.size = Pt(9.5)
        p_t.font.color.rgb = BG_DARK

        tb = s7.shapes.add_textbox(left + Inches(1.1), top + Inches(0.12), Inches(4.5), Inches(0.95))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0

        p1 = tf.paragraphs[0]
        p1.text = title
        p1.font.name = FONT_HEADING
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = TEXT_WHITE

        p2 = tf.add_paragraph()
        p2.text = desc
        p2.font.name = FONT_BODY
        p2.font.size = Pt(8.5)
        p2.font.color.rgb = TEXT_LIGHT

    stat_card = add_card(s7, Inches(6.75), Inches(5.25), Inches(5.75), Inches(1.15), bg_color=CARD_ACCENT, border_color=EMERALD)
    tb_s = s7.shapes.add_textbox(Inches(6.95), Inches(5.35), Inches(5.35), Inches(0.95))
    tf_s = tb_s.text_frame
    tf_s.word_wrap = True
    tf_s.margin_left = tf_s.margin_top = 0
    p_s1 = tf_s.paragraphs[0]
    p_s1.text = "VERIFICATION STATUS: 100% OBJECTIVES ACHIEVED"
    p_s1.font.name = FONT_HEADING
    p_s1.font.size = Pt(11)
    p_s1.font.bold = True
    p_s1.font.color.rgb = EMERALD

    p_s2 = tf_s.add_paragraph()
    p_s2.text = "All 7 research objectives were fully implemented into executable Python backend modules and verified through automated test suites and real-world domain datasets."
    p_s2.font.name = FONT_BODY
    p_s2.font.size = Pt(8.5)
    p_s2.font.color.rgb = TEXT_LIGHT

    add_footer(s7, 7)

    # ==========================================
    # SLIDE 8: END-TO-END SYSTEM ARCHITECTURE
    # ==========================================
    s8 = prs.slides.add_slide(blank_layout)
    set_slide_background(s8)
    add_header(s8, "End-to-End System Architecture & Data Flow")

    tiers = [
        ("TIER 1: CLIENT PRESENTATION (SPA)", PRIMARY_BLUE, [
            ("UI / UX Framework:", "Vanilla HTML5 & CSS3 Glassmorphism with 8 dynamic themes."),
            ("Visualization Canvas:", "Chart.js v4.x rendering 18+ archetypes via hardware-accelerated HTML5 Canvas."),
            ("State Management:", "Vanilla ES6+ async controller orchestrating REST API calls and UI state.")
        ]),
        ("TIER 2: COMPUTATION & REST CONTROLLER", PURPLE, [
            ("REST Controller:", "Flask WSGI server handling route routing, session isolation, and CORS."),
            ("ETL Engine (cleaner.py):", "Vectorized in-memory Pandas cleaning, imputation, outlier filtering, and undo/redo."),
            ("AutoML Core (predictor.py):", "Scikit-learn, XGBoost, TreeSHAP for training and real-time What-If simulation."),
            ("Reporting (report_generator.py):", "ReportLab flowable engine compiling vector PDF dossiers.")
        ]),
        ("TIER 3: DATA PERSISTENCE & SECURITY", EMERALD, [
            ("Local Authentication:", "Local SQLite database (users.db) storing PBKDF2/SHA-256 password hashes."),
            ("Cloud Integration:", "Resilient Firebase Auth & Cloud Storage with automatic offline fallback."),
            ("Session Cache:", "In-memory DataFrame cache enabling sub-second multi-turn transformations.")
        ])
    ]

    for idx, (tier_title, tier_color, tier_bullets) in enumerate(tiers):
        left = Inches(0.8 + idx * 3.98)
        card = add_card(s8, left, Inches(1.5), Inches(3.8), Inches(4.3))

        hbar = s8.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, Inches(1.5), Inches(3.8), Inches(0.45))
        hbar.fill.solid()
        hbar.fill.fore_color.rgb = tier_color
        hbar.line.fill.background()
        tf_h = hbar.text_frame
        p_h = tf_h.paragraphs[0]
        p_h.text = tier_title
        p_h.alignment = PP_ALIGN.CENTER
        p_h.font.name = FONT_HEADING
        p_h.font.size = Pt(10)
        p_h.font.bold = True
        p_h.font.color.rgb = BG_DARK

        tb = s8.shapes.add_textbox(left + Inches(0.2), Inches(2.1), Inches(3.4), Inches(3.5))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0

        for b_idx, (b_title, b_desc) in enumerate(tier_bullets):
            p = tf.paragraphs[0] if b_idx == 0 else tf.add_paragraph()
            append_run(p, f"- {b_title}\n", bold=True, color=TEXT_WHITE, size_pt=10)
            append_run(p, f"  {b_desc}\n\n", color=TEXT_LIGHT, size_pt=9.5)

    flow_card = add_card(s8, Inches(0.8), Inches(6.0), Inches(11.733), Inches(0.8), bg_color=CARD_ACCENT, border_color=PRIMARY_BLUE)
    tf_f = flow_card.text_frame
    tf_f.word_wrap = True
    tf_f.margin_left = Inches(0.3)
    tf_f.margin_top = Inches(0.22)
    p_f = tf_f.paragraphs[0]
    p_f.text = "DATA PIPELINE:  Raw Ingestion  ->  Visual Cleaner  ->  Domain Profiling  ->  Chart Canvas  ->  AutoML Training  ->  SHAP XAI  ->  What-If Simulator  ->  PDF Dossier"
    p_f.font.name = FONT_HEADING
    p_f.font.size = Pt(10)
    p_f.font.bold = True
    p_f.font.color.rgb = PRIMARY_BLUE

    add_footer(s8, 8)

    # ==========================================
    # SLIDE 9: MODULE 1 & 2: INGESTION & VISUAL CLEANER
    # ==========================================
    s9 = prs.slides.add_slide(blank_layout)
    set_slide_background(s9)
    add_header(s9, "Module 1 & 2: Ingestion Profiler & Visual Data Cleaner")

    card_l = add_card(s9, Inches(0.8), Inches(1.5), Inches(5.75), Inches(5.2))
    tb_l = s9.shapes.add_textbox(Inches(1.05), Inches(1.75), Inches(5.25), Inches(4.7))
    tf_l = tb_l.text_frame
    tf_l.word_wrap = True
    tf_l.margin_left = tf_l.margin_top = 0

    p_lh = tf_l.paragraphs[0]
    p_lh.text = "Module 1: Multi-Format Ingestion Profiler"
    p_lh.font.name = FONT_HEADING
    p_lh.font.size = Pt(14)
    p_lh.font.bold = True
    p_lh.font.color.rgb = PRIMARY_BLUE

    ingestion_points = [
        ("Universal Format Ingestion:", "Directly ingests .csv, .xlsx, .xls, .json, .tsv, and .parquet via drag-and-drop or sample catalogs."),
        ("Automated Schema Inference:", "Distinguishes continuous numerical, discrete categorical, and datetime variables automatically."),
        ("Missingness Profiling:", "Generates exact null counts, null percentages, and data cardinality per column in milliseconds."),
        ("Memory Footprint Calculation:", "Profiles dataset memory consumption and data distribution metrics (skewness, variance, min/max)."),
        ("Benchmark Speed:", "Ingests and profiles a 50,000-row automotive dataset in only 0.28 seconds.")
    ]
    for b_title, b_desc in ingestion_points:
        p = tf_l.add_paragraph()
        append_run(p, f"- {b_title} ", bold=True, color=TEXT_WHITE, size_pt=10)
        append_run(p, b_desc, color=TEXT_LIGHT, size_pt=9.5)

    card_r = add_card(s9, Inches(6.75), Inches(1.5), Inches(5.783), Inches(5.2))
    tb_r = s9.shapes.add_textbox(Inches(7.0), Inches(1.75), Inches(5.283), Inches(4.7))
    tf_r = tb_r.text_frame
    tf_r.word_wrap = True
    tf_r.margin_left = tf_r.margin_top = 0

    p_rh = tf_r.paragraphs[0]
    p_rh.text = "Module 2: Interactive Visual ETL (cleaner.py)"
    p_rh.font.name = FONT_HEADING
    p_rh.font.size = Pt(14)
    p_rh.font.bold = True
    p_rh.font.color.rgb = EMERALD

    cleaner_points = [
        ("Missing Value Imputation:", "Interactive strategies: Mean, Median, Mode, Constant fill, and Forward/Backward time propagation."),
        ("Outlier Trimming Engine:", "Identifies extreme anomalies via Interquartile Range (IQR = Q3 - Q1) and Z-score (+/-3 sigma) filtering."),
        ("Deduplication & Hygiene:", "Detects and eliminates duplicate rows and standardizes string casing and whitespace."),
        ("Categorical Encoding:", "Automated one-hot encoding and ordinal mapping for downstream machine learning compatibility."),
        ("Atomic Undo / Redo Stack:", "Maintains a linear stack of DataFrame snapshots, allowing instant 1-click rollback of any transformation.")
    ]
    for b_title, b_desc in cleaner_points:
        p = tf_r.add_paragraph()
        append_run(p, f"- {b_title} ", bold=True, color=TEXT_WHITE, size_pt=10)
        append_run(p, b_desc, color=TEXT_LIGHT, size_pt=9.5)

    add_footer(s9, 9)

    # ==========================================
    # SLIDE 10: MODULE 3: AUTONOMOUS DOMAIN TAXONOMY
    # ==========================================
    s10 = prs.slides.add_slide(blank_layout)
    set_slide_background(s10)
    add_header(s10, "Module 3: Autonomous Domain Taxonomy & Smart Axis Advisor")

    top_c = add_card(s10, Inches(0.8), Inches(1.5), Inches(11.733), Inches(1.1), bg_color=CARD_ACCENT, border_color=PRIMARY_BLUE)
    tf_tc = top_c.text_frame
    tf_tc.word_wrap = True
    tf_tc.margin_left = Inches(0.3)
    tf_tc.margin_top = Inches(0.18)
    p_t1 = tf_tc.paragraphs[0]
    append_run(p_t1, "Context-Aware Semantic Matching Engine (agent_advisor.py): ", bold=True, color=PRIMARY_BLUE, size_pt=11)
    append_run(p_t1, "Analyzes uploaded dataset column headers and value signatures against curated domain dictionaries, instantly categorizing the business vertical and auto-recommending the optimal analytical axes.", color=TEXT_LIGHT, size_pt=10.5)

    industries = [
        ("Healthcare & Clinical", "Diagnoses, Blood Pressure, Glucose, BMI, Age, Readmission Rate, Length of Stay", PRIMARY_BLUE),
        ("Finance & Banking", "Revenue, Profit, Expense, ROI, Portfolio Balance, Credit Score, Default Risk", EMERALD),
        ("Human Resources (HR)", "Attrition, Tenure, Monthly Income, Job Satisfaction, Performance Rating, Overtime", PURPLE),
        ("Sales & E-Commerce", "Order Value, CAC, LTV, Discount, Churn, Conversion Rate, Shipping Time", AMBER),
        ("Automobile & Logistics", "Mileage, Horsepower, Fuel Efficiency, Price, Vehicle Class, Maintenance Cycles", ROYAL_BLUE),
        ("Retail & Inventory", "Stock Level, Reorder Point, SKU Turnover, Lead Time, Supplier Lead Rating", CORAL),
        ("Higher Education", "Grade Point Average (GPA), Attendance, Graduation Rate, Credit Hours, Exam Scores", PRIMARY_BLUE)
    ]

    for idx, (ind_title, ind_keywords, ind_color) in enumerate(industries):
        col_idx = idx % 4 if idx < 4 else (idx - 4) % 3
        row_idx = 0 if idx < 4 else 1
        width = Inches(2.82) if idx < 4 else Inches(3.8)
        left = Inches(0.8 + col_idx * (3.0 if idx < 4 else 3.98))
        top = Inches(2.8 + row_idx * 1.95)

        card = add_card(s10, left, top, width, Inches(1.8))
        
        cbar = s10.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, Inches(0.08))
        cbar.fill.solid()
        cbar.fill.fore_color.rgb = ind_color
        cbar.line.fill.background()

        tb = s10.shapes.add_textbox(left + Inches(0.18), top + Inches(0.18), width - Inches(0.36), Inches(1.5))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0
        p = tf.paragraphs[0]
        p.text = ind_title
        p.font.name = FONT_HEADING
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = ind_color

        p_k = tf.add_paragraph()
        append_run(p_k, "Keywords: ", bold=True, color=TEXT_WHITE, size_pt=8.5)
        append_run(p_k, ind_keywords, color=TEXT_LIGHT, size_pt=8.5)

    add_footer(s10, 10)

    # ==========================================
    # SLIDE 11: MODULE 4: 18+ CHART BI DASHBOARD
    # ==========================================
    s11 = prs.slides.add_slide(blank_layout)
    set_slide_background(s11)
    add_header(s11, "Module 4: 18+ Archetype Visualization Canvas (Chart.js)")

    categories = [
        ("Comparative Analytics", PRIMARY_BLUE, [
            ("Standard Bar Chart:", "Categorical magnitude comparison."),
            ("Stacked / Grouped Bar:", "Multi-dimensional component breakdown."),
            ("Waterfall Chart:", "Cumulative variance & margin analysis."),
            ("Radar / Spider Chart:", "Multivariate performance benchmarking.")
        ]),
        ("Composition & Parts-of-Whole", EMERALD, [
            ("Donut & Pie Charts:", "Proportional distribution of top categories."),
            ("Polar Area Chart:", "Cyclical or seasonal magnitude comparison."),
            ("Treemap Hierarchy:", "Nested rectangular area representation."),
            ("Funnel Chart:", "Conversion drop-off across sequential stages.")
        ]),
        ("Correlation & Distributions", PURPLE, [
            ("Scatter & Bubble Plots:", "2D and 3D relationship exploration."),
            ("Box & Whisker Plot:", "Quartiles, median, spread, and outlier points."),
            ("Correlation Heatmap:", "Pearson / Spearman matrix visualization."),
            ("Histogram Distribution:", "Continuous frequency density analysis.")
        ]),
        ("Trend & Executive KPI Gauges", AMBER, [
            ("Multi-Series Line:", "Temporal trends with smooth bezier curves."),
            ("Gradient Area Chart:", "Volume trends with semi-transparent fills."),
            ("Speedometer Gauge:", "Target achievement & KPI threshold status."),
            ("Summary Metric Tiles:", "Real-time cards with sparklines & deltas.")
        ])
    ]

    for idx, (cat_title, cat_color, items) in enumerate(categories):
        left = Inches(0.8 + idx * 2.98)
        card = add_card(s11, left, Inches(1.5), Inches(2.82), Inches(4.3))

        t_box = s11.shapes.add_textbox(left + Inches(0.2), Inches(1.7), Inches(2.42), Inches(0.6))
        tf = t_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0
        p = tf.paragraphs[0]
        p.text = cat_title
        p.font.name = FONT_HEADING
        p.font.size = Pt(12)
        p.font.bold = True
        p.font.color.rgb = cat_color

        tb = s11.shapes.add_textbox(left + Inches(0.2), Inches(2.35), Inches(2.42), Inches(3.3))
        tf_b = tb.text_frame
        tf_b.word_wrap = True
        tf_b.margin_left = tf_b.margin_top = 0

        for i_idx, (i_title, i_desc) in enumerate(items):
            p_i = tf_b.paragraphs[0] if i_idx == 0 else tf_b.add_paragraph()
            append_run(p_i, f"- {i_title} ", bold=True, color=TEXT_WHITE, size_pt=9)
            append_run(p_i, i_desc + "\n", color=TEXT_LIGHT, size_pt=8.5)

    theme_card = add_card(s11, Inches(0.8), Inches(6.0), Inches(11.733), Inches(0.8), bg_color=CARD_ACCENT, border_color=PRIMARY_BLUE)
    tf_th = theme_card.text_frame
    tf_th.word_wrap = True
    tf_th.margin_left = Inches(0.3)
    tf_th.margin_top = Inches(0.2)
    p_th = tf_th.paragraphs[0]
    p_th.text = "MULTI-THEME GLASSMORPHISM:  Cosmic Neon  |  OLED Pure Black  |  Cyber Slate  |  Dracula Amethyst  |  Midnight Ocean  |  Ember Sunset  |  Aurora Green  |  Light Studio"
    p_th.font.name = FONT_HEADING
    p_th.font.size = Pt(9.5)
    p_th.font.bold = True
    p_th.font.color.rgb = PRIMARY_BLUE

    add_footer(s11, 11)

    # ==========================================
    # SLIDE 12: MODULE 5: 7-STEP GUIDED AUTOML WIZARD
    # ==========================================
    s12 = prs.slides.add_slide(blank_layout)
    set_slide_background(s12)
    add_header(s12, "Module 5: 7-Step Guided Predictive AutoML Engine")

    steps = [
        ("Step 1", "Problem Formulation", "Detects target cardinality; automatically configures Classification vs. Regression."),
        ("Step 2", "Feature Auto-Profiling", "Selects relevant predictive variables; drops identifiers, zero-variance columns, and leakage."),
        ("Step 3", "Multi-Model Training", "Simultaneously benchmarks Random Forest, Gradient Boosting, XGBoost, and Linear models."),
        ("Step 4", "Model Evaluation Leaderboard", "Ranks models via Cross-Validated Accuracy, F1-Score, ROC-AUC, RMSE, and R2."),
        ("Step 5", "Explainable AI (TreeSHAP)", "Computes mathematical Shapley feature values to expose global and local decision drivers."),
        ("Step 6", "What-If Scenario Simulation", "Exposes interactive feature sliders allowing real-time outcome recalculation (< 50 ms)."),
        ("Step 7", "Executive ML Dossier Export", "Compiles full model methodology, metrics, and charts into standalone PDF / HTML dossiers.")
    ]

    for idx, (st_num, st_name, st_desc) in enumerate(steps):
        top = Inches(1.5 + idx * 0.75)
        card = add_card(s12, Inches(0.8), top, Inches(11.733), Inches(0.68))

        pill = s12.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.95), top + Inches(0.12), Inches(1.0), Inches(0.42))
        pill.fill.solid()
        pill.fill.fore_color.rgb = ROYAL_BLUE if idx < 3 else (EMERALD if idx < 5 else AMBER)
        pill.line.fill.background()
        tf_p = pill.text_frame
        p = tf_p.paragraphs[0]
        p.text = st_num
        p.alignment = PP_ALIGN.CENTER
        p.font.bold = True
        p.font.size = Pt(10)
        p.font.color.rgb = TEXT_WHITE

        tb = s12.shapes.add_textbox(Inches(2.15), top + Inches(0.12), Inches(10.2), Inches(0.45))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0
        p_t = tf.paragraphs[0]
        append_run(p_t, f"{st_name}: ", bold=True, color=TEXT_WHITE, size_pt=11, font_name=FONT_HEADING)
        append_run(p_t, st_desc, color=TEXT_LIGHT, size_pt=10, font_name=FONT_BODY)

    add_footer(s12, 12)

    # ==========================================
    # SLIDE 13: MODULE 6: EXPLAINABLE AI (XAI) & SHAP
    # ==========================================
    s13 = prs.slides.add_slide(blank_layout)
    set_slide_background(s13)
    add_header(s13, "Module 6: Explainable AI (XAI) via TreeSHAP Interpretability")

    card_l = add_card(s13, Inches(0.8), Inches(1.5), Inches(5.75), Inches(5.2))
    tb_l = s13.shapes.add_textbox(Inches(1.05), Inches(1.75), Inches(5.25), Inches(4.7))
    tf_l = tb_l.text_frame
    tf_l.word_wrap = True
    tf_l.margin_left = tf_l.margin_top = 0

    p_lh = tf_l.paragraphs[0]
    p_lh.text = "Demystifying the Machine Learning 'Black Box'"
    p_lh.font.name = FONT_HEADING
    p_lh.font.size = Pt(14)
    p_lh.font.bold = True
    p_lh.font.color.rgb = PRIMARY_BLUE

    xai_points = [
        ("The 'Black Box' Dilemma:", "Complex ensemble models (XGBoost, Random Forests) achieve superior accuracy but leave business leaders and clinicians unable to justify decisions."),
        ("Game-Theoretic Foundations:", "AetherBI implements TreeSHAP (Lundberg & Lee, NeurIPS 2017) based on cooperative game theory to compute exact Shapley values."),
        ("Fair Feature Contribution:", "Guarantees mathematical efficiency, symmetry, dummy player consistency, and additivity across all input variables."),
        ("Global Feature Ranking:", "Ranks overall variable importance across the entire dataset to reveal high-impact strategic levers."),
        ("Regulatory & Compliance:", "Delivers transparent, auditable decision trails required by GDPR, HIPAA, and financial lending authorities.")
    ]
    for b_title, b_desc in xai_points:
        p = tf_l.add_paragraph()
        append_run(p, f"- {b_title} ", bold=True, color=TEXT_WHITE, size_pt=10)
        append_run(p, b_desc, color=TEXT_LIGHT, size_pt=9.5)

    card_r = add_card(s13, Inches(6.75), Inches(1.5), Inches(5.783), Inches(5.2))
    tb_r = s13.shapes.add_textbox(Inches(7.0), Inches(1.75), Inches(5.283), Inches(4.7))
    tf_r = tb_r.text_frame
    tf_r.word_wrap = True
    tf_r.margin_left = tf_r.margin_top = 0

    p_rh = tf_r.paragraphs[0]
    p_rh.text = "Interactive XAI Visualization in AetherBI"
    p_rh.font.name = FONT_HEADING
    p_rh.font.size = Pt(14)
    p_rh.font.bold = True
    p_rh.font.color.rgb = EMERALD

    viz_points = [
        ("Horizontal Impact Bars:", "Renders horizontal Chart.js bar charts depicting normalized mean absolute Shapley values (|SHAP|)."),
        ("Directional Force Plots:", "Visualizes positive (value increasing) vs. negative (value decreasing) feature pressures on individual predictions."),
        ("Dynamic Re-computation:", "Extracts TreeSHAP values dynamically upon training completion within < 1.2 seconds for tree ensembles."),
        ("Domain-Actionable Labels:", "Translates raw mathematical feature weights into plain-language managerial takeaways (e.g., 'Overtime increases attrition risk by +34%')."),
        ("Export Ready:", "Automatically embeds high-resolution SHAP summary graphs into exported executive PDF and HTML reports.")
    ]
    for b_title, b_desc in viz_points:
        p = tf_r.add_paragraph()
        append_run(p, f"- {b_title} ", bold=True, color=TEXT_WHITE, size_pt=10)
        append_run(p, b_desc, color=TEXT_LIGHT, size_pt=9.5)

    add_footer(s13, 13)

    # ==========================================
    # SLIDE 14: INTERACTIVE WHAT-IF SIMULATOR
    # ==========================================
    s14 = prs.slides.add_slide(blank_layout)
    set_slide_background(s14)
    add_header(s14, "Interactive What-If Scenario Simulator & Prescriptive AI")

    sim_pillars = [
        ("Reactive Slider Interface", PRIMARY_BLUE, [
            ("Client-Side Sliders:", "Automatically generates dynamic range sliders for all continuous and categorical features based on min/max/step values."),
            ("Real-Time Event Binding:", "HTML5 range inputs bound to asynchronous JavaScript fetch listeners on 'input' / 'change' events."),
            ("Instant Feedback:", "Enables domain users to manipulate variables without touching code or retraining the underlying models.")
        ]),
        ("Sub-50ms Inference Core", EMERALD, [
            ("In-Memory Weights:", "Maintains pre-trained scikit-learn and XGBoost model objects cached in Python Flask server RAM."),
            ("Vectorized Prediction:", "Transforms single-record simulation payloads into vectorized NumPy feature arrays instantaneously."),
            ("Empirical Benchmark:", "Achieves average end-to-end inference latency of only 42 ms over local HTTP loopback.")
        ]),
        ("Prescriptive Recommendations", AMBER, [
            ("Hypothetical Sensitivity:", "Allows managers to ask: 'What happens to loan default risk if monthly income drops by 20%?'"),
            ("Threshold Alerts:", "Visual probability gauges immediately flash warning / success states based on defined risk thresholds."),
            ("Actionable Interventions:", "Pairs predictions with rule-based prescriptive recommendations for mitigating undesirable outcomes.")
        ])
    ]

    for idx, (title, color, bullets) in enumerate(sim_pillars):
        left = Inches(0.8 + idx * 3.98)
        card = add_card(s14, left, Inches(1.5), Inches(3.8), Inches(4.3))

        hbar = s14.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, Inches(1.5), Inches(3.8), Inches(0.45))
        hbar.fill.solid()
        hbar.fill.fore_color.rgb = color
        hbar.line.fill.background()
        tf_h = hbar.text_frame
        p_h = tf_h.paragraphs[0]
        p_h.text = title
        p_h.alignment = PP_ALIGN.CENTER
        p_h.font.name = FONT_HEADING
        p_h.font.size = Pt(10)
        p_h.font.bold = True
        p_h.font.color.rgb = BG_DARK

        tb = s14.shapes.add_textbox(left + Inches(0.2), Inches(2.1), Inches(3.4), Inches(3.5))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0

        for b_idx, (b_title, b_desc) in enumerate(bullets):
            p = tf.paragraphs[0] if b_idx == 0 else tf.add_paragraph()
            append_run(p, f"- {b_title}\n", bold=True, color=TEXT_WHITE, size_pt=10)
            append_run(p, f"  {b_desc}\n\n", color=TEXT_LIGHT, size_pt=9.5)

    ex_card = add_card(s14, Inches(0.8), Inches(6.0), Inches(11.733), Inches(0.8), bg_color=CARD_ACCENT, border_color=PRIMARY_BLUE)
    tf_ex = ex_card.text_frame
    tf_ex.word_wrap = True
    tf_ex.margin_left = Inches(0.3)
    tf_ex.margin_top = Inches(0.2)
    p_ex = tf_ex.paragraphs[0]
    p_ex.text = "OPERATIONAL BENEFIT: Domain leaders test future decisions risk-free in real time before committing capital, staff, or resources."
    p_ex.font.name = FONT_HEADING
    p_ex.font.size = Pt(10)
    p_ex.font.bold = True
    p_ex.font.color.rgb = PRIMARY_BLUE

    add_footer(s14, 14)

    # ==========================================
    # SLIDE 15: MODULE 7: EXECUTIVE REPORTING & SECURITY
    # ==========================================
    s15 = prs.slides.add_slide(blank_layout)
    set_slide_background(s15)
    add_header(s15, "Module 7: Executive PDF Reporting & Security Architecture")

    card_l = add_card(s15, Inches(0.8), Inches(1.5), Inches(5.75), Inches(5.2))
    tb_l = s15.shapes.add_textbox(Inches(1.05), Inches(1.75), Inches(5.25), Inches(4.7))
    tf_l = tb_l.text_frame
    tf_l.word_wrap = True
    tf_l.margin_left = tf_l.margin_top = 0

    p_lh = tf_l.paragraphs[0]
    p_lh.text = "Programmatic PDF Dossier Engine (ReportLab)"
    p_lh.font.name = FONT_HEADING
    p_lh.font.size = Pt(14)
    p_lh.font.bold = True
    p_lh.font.color.rgb = PRIMARY_BLUE

    pdf_points = [
        ("Vector PDF Generation:", "Built on Python ReportLab flowables, compiling publication-ready multi-page dossiers on the fly."),
        ("Canvas Image Capture:", "Extracts high-resolution base64 PNG snapshots from client HTML5 charts and embeds them into vector page layouts."),
        ("Structured Flowables:", "Formats executive summaries, KPI tables, model evaluation scorecards, and SHAP charts into clean typography."),
        ("Zero Cloud Dependency:", "Generates PDF binaries directly in server memory, streaming them to the client with Content-Disposition headers."),
        ("1-Click Export:", "Stakeholders export complete diagnostic and predictive analytical briefings with a single click.")
    ]
    for b_title, b_desc in pdf_points:
        p = tf_l.add_paragraph()
        append_run(p, f"- {b_title} ", bold=True, color=TEXT_WHITE, size_pt=10)
        append_run(p, b_desc, color=TEXT_LIGHT, size_pt=9.5)

    card_r = add_card(s15, Inches(6.75), Inches(1.5), Inches(5.783), Inches(5.2))
    tb_r = s15.shapes.add_textbox(Inches(7.0), Inches(1.75), Inches(5.283), Inches(4.7))
    tf_r = tb_r.text_frame
    tf_r.word_wrap = True
    tf_r.margin_left = tf_r.margin_top = 0

    p_rh = tf_r.paragraphs[0]
    p_rh.text = "Resilient Dual-Mode Security & Persistence"
    p_rh.font.name = FONT_HEADING
    p_rh.font.size = Pt(14)
    p_rh.font.bold = True
    p_rh.font.color.rgb = EMERALD

    sec_points = [
        ("Local SQLite Authentication:", "Independent users.db utilizing PBKDF2/SHA-256 cryptographic salted hashes for password security."),
        ("Resilient Cloud Fallback:", "Seamlessly switches to local SQLite storage if external Firebase Admin SDK cloud credentials are not supplied."),
        ("Strict Session Isolation:", "All dataset transformations and trained model weights are isolated within server-side user sessions."),
        ("No Third-Party Tracking:", "Eliminates cross-site analytics, telemetry trackers, and third-party data serialization scripts."),
        ("Complete Privacy Preservation:", "Ensures strict adherence to healthcare (HIPAA) and enterprise confidential data standards.")
    ]
    for b_title, b_desc in sec_points:
        p = tf_r.add_paragraph()
        append_run(p, f"- {b_title} ", bold=True, color=TEXT_WHITE, size_pt=10)
        append_run(p, b_desc, color=TEXT_LIGHT, size_pt=9.5)

    add_footer(s15, 15)

    # ==========================================
    # SLIDE 16: EMPIRICAL BENCHMARKS & TEST MATRIX
    # ==========================================
    s16 = prs.slides.add_slide(blank_layout)
    set_slide_background(s16)
    add_header(s16, "Empirical Performance Benchmarks & Testing Verification")

    metrics = [
        ("0.28 s", "50k Row Ingestion", "Parses & profiles schema", PRIMARY_BLUE),
        ("18 ms", "ETL Transformation", "Median imputation runtime", EMERALD),
        ("3.4 s", "4-Model AutoML", "Random Forest + XGBoost", PURPLE),
        ("42 ms", "What-If Inference", "Reactive slider turnaround", AMBER)
    ]

    for idx, (val, title, sub, color) in enumerate(metrics):
        left = Inches(0.8 + idx * 2.98)
        card = add_card(s16, left, Inches(1.5), Inches(2.82), Inches(1.3))
        
        tb = s16.shapes.add_textbox(left + Inches(0.15), Inches(1.55), Inches(2.52), Inches(1.2))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0
        p = tf.paragraphs[0]
        p.text = val
        p.alignment = PP_ALIGN.CENTER
        p.font.name = FONT_HEADING
        p.font.size = Pt(24)
        p.font.bold = True
        p.font.color.rgb = color

        p_t = tf.add_paragraph()
        p_t.text = title
        p_t.alignment = PP_ALIGN.CENTER
        p_t.font.name = FONT_HEADING
        p_t.font.size = Pt(10)
        p_t.font.bold = True
        p_t.font.color.rgb = TEXT_WHITE

        p_s = tf.add_paragraph()
        p_s.text = sub
        p_s.alignment = PP_ALIGN.CENTER
        p_s.font.name = FONT_BODY
        p_s.font.size = Pt(8.5)
        p_s.font.color.rgb = TEXT_MUTED

    t_shape = s16.shapes.add_table(8, 5, Inches(0.8), Inches(3.0), Inches(11.733), Inches(3.7))
    t = t_shape.table

    t_widths = [Inches(1.2), Inches(2.3), Inches(3.3), Inches(3.733), Inches(1.2)]
    for idx, w in enumerate(t_widths):
        t.columns[idx].width = w

    t_headers = ["Test ID", "Subsystem Under Test", "Input Condition", "Observed Empirical Result", "Status"]
    for idx, h in enumerate(t_headers):
        cell = t.cell(0, idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = ROYAL_BLUE
        tf = cell.text_frame
        tf.margin_left = Inches(0.12)
        tf.margin_top = Inches(0.08)
        p = tf.paragraphs[0]
        p.text = h
        p.font.bold = True
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_WHITE

    t_rows = [
        ("TC-01", "Tabular Ingestion", "Upload of 50,000-row automotive sales .csv", "Parsed in 0.28 s; schema and missingness inferred.", "PASS"),
        ("TC-02", "Visual Cleaner Imputation", "Numerical column with 12% missing nulls treated via Median", "Nulls replaced with 42.0; undo stack restored nulls immediately.", "PASS"),
        ("TC-03", "Outlier Trimming (IQR)", "Dataset containing extreme numerical outliers (+/-5 sigma)", "14 outlier rows isolated and trimmed; row count updated.", "PASS"),
        ("TC-04", "Authentication Fallback", "User registration initiated with unconfigured Firebase", "Auto-fallback to local SQLite; user registered in users.db.", "PASS"),
        ("TC-05", "AutoML Model Training", "Supervised regression task with 8 independent features", "Trained 4 models in 3.4 s; R2 and RMSE ranked on leaderboard.", "PASS"),
        ("TC-06", "What-If Simulation", "Slider adjusted to alter primary numerical input by +25%", "Inference recalculated asynchronously in 42 ms without reload.", "PASS"),
        ("TC-07", "Executive PDF Export", "User clicks 'Export Executive Dossier' button", "4-page vector PDF generated & streamed cleanly in 1.4 s.", "PASS")
    ]

    for r_idx, row in enumerate(t_rows, start=1):
        bg = CARD_BG if r_idx % 2 == 1 else CARD_ACCENT
        for c_idx, val in enumerate(row):
            cell = t.cell(r_idx, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = bg
            tf = cell.text_frame
            tf.word_wrap = True
            tf.margin_left = Inches(0.12)
            tf.margin_top = Inches(0.06)
            p = tf.paragraphs[0]
            p.text = val
            p.font.name = FONT_BODY
            p.font.size = Pt(8.5)
            if c_idx == 4:
                p.font.bold = True
                p.font.color.rgb = EMERALD
                p.alignment = PP_ALIGN.CENTER
            elif c_idx == 0:
                p.font.bold = True
                p.font.color.rgb = PRIMARY_BLUE
            else:
                p.font.color.rgb = TEXT_LIGHT

    add_footer(s16, 16)

    # ==========================================
    # SLIDE 17: COMPREHENSIVE BENCHMARK MATRIX
    # ==========================================
    s17 = prs.slides.add_slide(blank_layout)
    set_slide_background(s17)
    add_header(s17, "Competitive Benchmark: AetherBI vs Commercial & Open-Source Tools")

    bm_shape = s17.shapes.add_table(9, 6, Inches(0.8), Inches(1.5), Inches(11.733), Inches(5.2))
    bmt = bm_shape.table

    bmt_widths = [Inches(2.5), Inches(1.8), Inches(1.8), Inches(1.8), Inches(1.8), Inches(2.033)]
    for idx, w in enumerate(bmt_widths):
        bmt.columns[idx].width = w

    bm_headers = ["Evaluation Dimension", "Power BI", "Tableau", "Looker Studio", "H2O AutoML", "AetherBI (Proposed)"]
    for idx, h in enumerate(bm_headers):
        cell = bmt.cell(0, idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = ROYAL_BLUE if idx < 5 else EMERALD
        tf = cell.text_frame
        tf.margin_left = Inches(0.12)
        tf.margin_top = Inches(0.1)
        p = tf.paragraphs[0]
        p.text = h
        p.font.bold = True
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_WHITE if idx < 5 else BG_DARK

    matrix_data = [
        ("Software Licensing Cost", "$10-$20 / user / mo", "$75 / user / mo", "Free tier (Ad-funded)", "Free (Open-source)", "Rs 0 / $0 (100% Free Open-Source)"),
        ("Data Sovereignty & Privacy", "Azure Cloud Residency", "Salesforce Cloud", "Google Cloud Storage", "Local Execution", "100% Localhost In-Memory Privacy"),
        ("Operating Platform", "Windows Desktop Only", "Windows / Mac Desktop", "Web Browser SaaS", "Terminal / Python CLI", "100% Browser-Native (Cross-Platform)"),
        ("Visual Data Cleaning (ETL)", "Power Query (Complex M)", "Tableau Prep (Extra App)", "None (Pre-cleaned Only)", "Code-only (Pandas)", "Interactive GUI with Undo/Redo"),
        ("Predictive Machine Learning", "High-tier Premium only", "Requires TabPy Server", "None", "Algorithms only (No GUI)", "Integrated 7-Step AutoML Wizard"),
        ("Explainable AI (TreeSHAP)", "Limited AI Insights", "External plugin", "None", "Terminal summary only", "Interactive Visual SHAP Bar Charts"),
        ("What-If Scenario Simulation", "Manual Parameter Tables", "Complex What-If params", "None", "None", "Real-time reactive sliders (<50 ms)"),
        ("Report Export Capability", "Power BI Service export", "Tableau Server / PDF", "PDF / Web Link", "None", "Vector PDF + HTML Dossiers (ReportLab)")
    ]

    for r_idx, row in enumerate(matrix_data, start=1):
        bg = CARD_BG if r_idx % 2 == 1 else CARD_ACCENT
        for c_idx, val in enumerate(row):
            cell = bmt.cell(r_idx, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = bg
            tf = cell.text_frame
            tf.word_wrap = True
            tf.margin_left = Inches(0.12)
            tf.margin_top = Inches(0.08)
            p = tf.paragraphs[0]
            p.text = val
            p.font.name = FONT_BODY
            p.font.size = Pt(8.5)
            if c_idx == 5:
                p.font.bold = True
                p.font.color.rgb = EMERALD
            elif c_idx == 0:
                p.font.bold = True
                p.font.color.rgb = TEXT_WHITE
            else:
                p.font.color.rgb = TEXT_LIGHT

    add_footer(s17, 17)

    # ==========================================
    # SLIDE 18: PROJECT TIMELINE & GANTT PHASES
    # ==========================================
    s18 = prs.slides.add_slide(blank_layout)
    set_slide_background(s18)
    add_header(s18, "Project Development Timeline & Gantt Lifecycle (16 Weeks)")

    phases = [
        ("Phase 1: Architecture & Scope", "Weeks 1 - 4", PRIMARY_BLUE, [
            ("T01:", "Problem identification & comparative BI survey."),
            ("T02:", "Four-dimensional feasibility study (Tech/Econ/Ops/Time)."),
            ("T03:", "Architecture design & tech stack validation (Flask/Pandas).")
        ]),
        ("Phase 2: Ingestion & ETL Core", "Weeks 4 - 8", EMERALD, [
            ("T04:", "Universal file ingestion & automatic schema profiler."),
            ("T05:", "Visual Data Cleaner with Mean/Median/IQR and Undo/Redo."),
            ("T06:", "Domain taxonomy matching across 7 industry verticals.")
        ]),
        ("Phase 3: Visual BI & AutoML", "Weeks 8 - 12", PURPLE, [
            ("T07:", "18+ interactive chart archetypes rendered on HTML5 canvas."),
            ("T08:", "AutoML multi-model training pipeline & leaderboard."),
            ("T09:", "XAI module integration with game-theoretic TreeSHAP.")
        ]),
        ("Phase 4: Simulation & Reports", "Weeks 11 - 14", AMBER, [
            ("T10:", "Interactive What-If parameter sliders with real-time feedback."),
            ("T11:", "ReportLab vector PDF and HTML dossier compilation engine."),
            ("T12:", "Glassmorphic responsive UI design with 8 runtime themes.")
        ]),
        ("Phase 5: Testing & Live Demo", "Weeks 14 - 16", CORAL, [
            ("T13:", "End-to-end integration & resilient SQLite/Firebase fallback."),
            ("T14:", "System profiling, debugging & benchmark test cases (TC-01-07)."),
            ("T15:", "Comprehensive project report, documentation & working demo.")
        ])
    ]

    for idx, (p_title, p_weeks, p_col, tasks) in enumerate(phases):
        left = Inches(0.8 + idx * 2.38)
        card = add_card(s18, left, Inches(1.5), Inches(2.25), Inches(5.2))

        hbar = s18.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, Inches(1.5), Inches(2.25), Inches(0.7))
        hbar.fill.solid()
        hbar.fill.fore_color.rgb = p_col
        hbar.line.fill.background()
        tf_h = hbar.text_frame
        p_h1 = tf_h.paragraphs[0]
        p_h1.text = p_title
        p_h1.alignment = PP_ALIGN.CENTER
        p_h1.font.name = FONT_HEADING
        p_h1.font.size = Pt(9.5)
        p_h1.font.bold = True
        p_h1.font.color.rgb = BG_DARK

        p_h2 = tf_h.add_paragraph()
        p_h2.text = p_weeks
        p_h2.alignment = PP_ALIGN.CENTER
        p_h2.font.name = FONT_BODY
        p_h2.font.size = Pt(8.5)
        p_h2.font.color.rgb = BG_DARK

        tb = s18.shapes.add_textbox(left + Inches(0.12), Inches(2.3), Inches(2.01), Inches(4.3))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0

        for t_idx, (t_id, t_desc) in enumerate(tasks):
            p = tf.paragraphs[0] if t_idx == 0 else tf.add_paragraph()
            append_run(p, f"{t_id} ", bold=True, color=p_col, size_pt=9)
            append_run(p, t_desc + "\n\n", color=TEXT_LIGHT, size_pt=8.5)

    add_footer(s18, 18)

    # ==========================================
    # SLIDE 19: FUTURE ENHANCEMENTS & ROADMAP
    # ==========================================
    s19 = prs.slides.add_slide(blank_layout)
    set_slide_background(s19)
    add_header(s19, "Future Enhancements & Scalability Roadmap")

    roadmap = [
        ("WebAssembly (Wasm) Client Compute", PRIMARY_BLUE,
         "Compile the Python/Pandas processing kernel into WebAssembly using Pyodide and DuckDB-Wasm, enabling 100% serverless data execution entirely within the client browser sandbox."),
        
        ("Natural Language Querying (NLQ)", EMERALD,
         "Incorporate localized small language models (e.g., Llama-3 / Phi-3 via Ollama) to allow plain English visual querying (e.g., 'Plot monthly revenue vs churn for 2025')."),
        
        ("Distributed Out-of-Core Processing", PURPLE,
         "Integrate Polars and Apache Arrow memory buffers to seamlessly scale from 50,000 records to 10+ million row enterprise datasets without memory exhaustion."),
        
        ("Automated Concept Drift & Anomaly Alerts", AMBER,
         "Implement continuous statistical surveillance on live streaming data feeds, automatically alerting users to model performance degradation and covariate shift.")
    ]

    for idx, (rm_title, rm_color, rm_desc) in enumerate(roadmap):
        top = Inches(1.5 + idx * 1.25)
        card = add_card(s19, Inches(0.8), top, Inches(11.733), Inches(1.15))

        tag = s19.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), top, Inches(0.12), Inches(1.15))
        tag.fill.solid()
        tag.fill.fore_color.rgb = rm_color
        tag.line.fill.background()

        tb = s19.shapes.add_textbox(Inches(1.15), top + Inches(0.15), Inches(11.2), Inches(0.95))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = 0

        p1 = tf.paragraphs[0]
        p1.text = rm_title
        p1.font.name = FONT_HEADING
        p1.font.size = Pt(13)
        p1.font.bold = True
        p1.font.color.rgb = rm_color

        p2 = tf.add_paragraph()
        p2.text = rm_desc
        p2.font.name = FONT_BODY
        p2.font.size = Pt(10)
        p2.font.color.rgb = TEXT_LIGHT

    add_footer(s19, 19)

    # ==========================================
    # SLIDE 20: CONCLUSION & VIVA VOCE SUMMARY
    # ==========================================
    s20 = prs.slides.add_slide(blank_layout)
    set_slide_background(s20)
    add_header(s20, "Conclusion & Project Defense Viva Summary")

    left_c = add_card(s20, Inches(0.8), Inches(1.5), Inches(6.8), Inches(5.2))
    tb_lc = s20.shapes.add_textbox(Inches(1.05), Inches(1.75), Inches(6.3), Inches(4.7))
    tf_lc = tb_lc.text_frame
    tf_lc.word_wrap = True
    tf_lc.margin_left = tf_lc.margin_top = 0

    p_lch = tf_lc.paragraphs[0]
    p_lch.text = "Key Contributions & Academic Impact"
    p_lch.font.name = FONT_HEADING
    p_lch.font.size = Pt(14)
    p_lch.font.bold = True
    p_lch.font.color.rgb = PRIMARY_BLUE

    contrib_points = [
        ("Bridged the BI-ML Usability Divide:", "Created an intuitive, unified platform that allows non-technical domain stakeholders to transition from raw messy data to trained explainable machine learning models in < 2 minutes."),
        ("100% Privacy Preservation:", "Eliminated cloud exposure and third-party data residency concerns by designing a 100% local in-memory processing architecture."),
        ("Democratic Economic Model:", "Reduced recurring BI software expenditure from $10-$75/user/month to Rs 0 by harnessing modern open-source web and computational frameworks."),
        ("Empirically Verified Working Prototype:", "Validated the platform across standard test datasets, achieving sub-second ingestion, high predictive accuracy, and sub-50ms scenario simulations."),
        ("Rigorous Academic Documentation:", "Delivered a comprehensive implementation-based dissertation report adhering to academic guidelines.")
    ]
    for b_title, b_desc in contrib_points:
        p = tf_lc.add_paragraph()
        append_run(p, f"[+] {b_title} ", bold=True, color=EMERALD, size_pt=10)
        append_run(p, b_desc, color=TEXT_LIGHT, size_pt=9.5)

    right_c = add_card(s20, Inches(7.8), Inches(1.5), Inches(4.733), Inches(5.2), bg_color=CARD_ACCENT, border_color=PRIMARY_BLUE)
    tb_rc = s20.shapes.add_textbox(Inches(8.05), Inches(1.75), Inches(4.233), Inches(4.7))
    tf_rc = tb_rc.text_frame
    tf_rc.word_wrap = True
    tf_rc.margin_left = tf_rc.margin_top = 0

    p_rch = tf_rc.paragraphs[0]
    p_rch.text = "Live Working Demonstration"
    p_rch.font.name = FONT_HEADING
    p_rch.font.size = Pt(14)
    p_rch.font.bold = True
    p_rch.font.color.rgb = EMERALD

    demo_bullets = [
        ("Host Environment:", "http://127.0.0.1:5000"),
        ("Server Framework:", "Flask WSGI Microframework"),
        ("Compute Engine:", "Vectorized Python (Pandas/NumPy)"),
        ("Live Pipeline:", "Ingest -> Clean -> Visualize -> Train -> Explain -> Simulate -> Export"),
        ("Candidate:", "Shashvat Rai (MCA)"),
        ("Project:", "AetherBI Platform")
    ]
    for l_label, l_val in demo_bullets:
        p = tf_rc.add_paragraph()
        append_run(p, f"{l_label} ", bold=True, color=TEXT_MUTED, size_pt=9.5)
        append_run(p, l_val, bold=True, color=PRIMARY_BLUE if "http" in l_val else TEXT_WHITE, size_pt=9.5)

    p_ty = tf_rc.add_paragraph()
    p_ty.text = "\nThank You!\nQuestions & Discussion Welcomed."
    p_ty.font.name = FONT_HEADING
    p_ty.font.size = Pt(14)
    p_ty.font.bold = True
    p_ty.font.color.rgb = PRIMARY_BLUE

    add_footer(s20, 20)

    prs.save(output_path)
    print(f"Presentation successfully saved to: {output_path}")

if __name__ == '__main__':
    target = r"c:\Users\SHASHVAT RAI\OneDrive\Desktop\SHASHVAT (MCA)\dessertation project\AetherBI_Dissertation_Presentation.pptx"
    if len(sys.argv) > 1:
        target = sys.argv[1]
    create_presentation(target)
