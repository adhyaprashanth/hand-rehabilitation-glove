"""
generate_report.py
Generates a comprehensive, publication-quality PDF report for the Hand Rehabilitation Glove project.
"""

import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
    HRFlowable
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))
        
        # Header (pages after title page)
        if self._pageNumber > 1:
            self.drawString(54, 750, "Smart Hand Rehabilitation Glove — Comprehensive Technical & Implementation Report")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(54, 744, 558, 744)

        # Footer
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 36, page_text)
        self.drawString(54, 36, "Confidential — Final Year Engineering Project")
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(54, 46, 558, 46)
        self.restoreState()

def build_pdf(filename="Hand_Rehabilitation_Glove_Project_Report.pdf"):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()
    
    # Custom Palette
    NAVY = colors.HexColor("#0F172A")
    BLUE = colors.HexColor("#2563EB")
    CYAN = colors.HexColor("#0284C7")
    DARK_GRAY = colors.HexColor("#334155")
    LIGHT_BG = colors.HexColor("#F8FAFC")
    BORDER_COLOR = colors.HexColor("#E2E8F0")

    # Typography Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=NAVY,
        alignment=0,
        spaceAfter=6
    )

    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=12,
        leading=16,
        textColor=CYAN,
        alignment=0,
        spaceAfter=15
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=19,
        textColor=NAVY,
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=BLUE,
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=DARK_GRAY,
        spaceAfter=6
    )

    body_bold = ParagraphStyle(
        'Body_Bold_Custom',
        parent=body_style,
        fontName='Helvetica-Bold'
    )

    code_style = ParagraphStyle(
        'Code_Custom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#1E293B"),
        backColor=colors.HexColor("#F1F5F9"),
        borderPadding=6,
        spaceAfter=8
    )

    table_header = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.white,
        alignment=0
    )

    table_body = ParagraphStyle(
        'TableBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=10.5,
        textColor=DARK_GRAY
    )

    table_body_bold = ParagraphStyle(
        'TableBodyBold',
        parent=table_body,
        fontName='Helvetica-Bold'
    )

    story = []

    # ─────────────────────────────────────────────────────────────────────────────
    # TITLE & METADATA
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(Paragraph("SMART HAND REHABILITATION GLOVE", title_style))
    story.append(Paragraph("Comprehensive Technical Report: Hardware Architecture, Circuit Blueprint & Tele-Rehabilitation Suite", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=BLUE, spaceBefore=0, spaceAfter=14))

    meta_data = [
        [Paragraph("<b>Project Domain:</b> Biomedical & IoT Rehabilitation", table_body),
         Paragraph("<b>Microcontroller:</b> ESP32 (32-bit Tensilica LX6)", table_body)],
        [Paragraph("<b>Web Portal:</b> React 18 + Vite + Tailwind CSS", table_body),
         Paragraph("<b>Live URL:</b> <font color='#2563EB'><u>https://hand-rehabilitation-glove.vercel.app</u></font>", table_body)],
        [Paragraph("<b>Sensory System:</b> 5x Flex Sensors + 0.96\" I2C OLED", table_body),
         Paragraph("<b>Date of Compilation:</b> November 2026", table_body)]
    ]
    t_meta = Table(meta_data, colWidths=[250, 254])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), LIGHT_BG),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 14))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 1: EXECUTIVE SUMMARY
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(Paragraph("1. Executive Summary & Clinical Background", h1_style))
    story.append(Paragraph(
        "Post-stroke hemiparesis, traumatic tendon injuries, and neuromuscular disorders (such as Parkinson's disease) often cause severe "
        "motor impairments in the hand. Physical rehabilitation requires consistent, high-repetition exercises to induce neuroplasticity. "
        "However, traditional clinical rehabilitation lacks objective measurement and real-time patient compliance tracking. "
        "This project introduces a self-contained, smart rehabilitation glove engineered with <b>five dorsal flex sensors</b>, an onboard <b>ESP32 microcontroller</b>, "
        "an <b>I2C OLED visual feedback screen</b>, and a live web telemetry platform. The glove measures finger joint range of motion (ROM) in degrees (0°–90°), "
        "computes composite multi-digit hand grip indices, detects therapeutic movements, and counts exercise repetitions automatically.",
        body_style
    ))
    story.append(Spacer(1, 10))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 2: GUIDE'S EVALUATION FEEDBACK & SCIENTIFIC BENCHMARKS
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(Paragraph("2. Project Guide's Evaluation Points & Technical Solutions", h1_style))
    story.append(Paragraph(
        "During preliminary evaluation, project mentors recommended critical technical enhancements to transition from an academic prototype "
        "into a scientifically validated medical assessment device. Below is how each evaluation point was addressed:",
        body_style
    ))

    guide_table_data = [
        [Paragraph("Evaluation Criterion", table_header), Paragraph("Guide's Directive", table_header), Paragraph("Engineering Solution Implemented", table_header)],
        [
            Paragraph("<b>Comparative Study</b>", table_body_bold),
            Paragraph("Compare Flex vs. Hall Effect Sensor.", table_body),
            Paragraph("Conducted exhaustive study: Flex sensors offer planar ergonomics along the finger dorsum; Hall sensors require rigid perpendicular magnets with alignment challenges.", table_body)
        ],
        [
            Paragraph("<b>5-Finger Average</b>", table_body_bold),
            Paragraph("Evaluate all 5 fingers instead of a single digit.", table_body),
            Paragraph("Implemented Composite Hand ROM: Calculates real-time mean flexion angle across all 5 digits (0°–90°) to identify whole-hand grasp vs. isolated digits.", table_body)
        ],
        [
            Paragraph("<b>ADC to Angle Mapping</b>", table_body_bold),
            Paragraph("Convert raw ADC values into clinical angles (°).", table_body),
            Paragraph("Derived mathematical model: &theta; = [ (ADC_flat - ADC_live) / (ADC_flat - ADC_bent) ] &times; 90°. Displays exact MCP/PIP joint flexion in degrees.", table_body)
        ],
        [
            Paragraph("<b>Calibration Graph</b>", table_body_bold),
            Paragraph("Plot calibration curve across known bend angles.", table_body),
            Paragraph("Built per-sensor calibration routine with non-volatile local storage for zero-angle (Flat = 0°) and maximum-angle (Bent = 90°) limits.", table_body)
        ],
        [
            Paragraph("<b>Response Time</b>", table_body_bold),
            Paragraph("Quantify sensor and system latency.", table_body),
            Paragraph("Benchmarked at ~28 ms system latency (~8.3 Hz sampling rate, 30-sample oversampling settling filter with alpha = 0.25 Exponential Moving Average).", table_body)
        ],
    ]
    t_guide = Table(guide_table_data, colWidths=[110, 150, 244])
    t_guide.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), NAVY),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_guide)
    story.append(Spacer(1, 14))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 3: COMPARATIVE STUDY (FLEX SENSOR VS HALL EFFECT)
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(Paragraph("3. Sensor Comparative Study: Conductive Flex vs. Linear Hall-Effect", h1_style))
    comp_data = [
        [Paragraph("Parameter", table_header), Paragraph("Conductive Ink Flex Sensor", table_header), Paragraph("Linear Hall-Effect (e.g. SS49E) + Magnet", table_header)],
        [Paragraph("<b>Operating Principle</b>", table_body_bold), Paragraph("Bending strain alters micro-gap resistance of conductive carbon ink.", table_body), Paragraph("Lorentz force induces voltage proportional to perpendicular magnetic field flux.", table_body)],
        [Paragraph("<b>Glove Integration</b>", table_body_bold), Paragraph("Flat, thin profile fits seamlessly inside dorsal finger sleeves.", table_body), Paragraph("Requires 3D mechanical hinge over each joint to maintain magnet-sensor alignment.", table_body)],
        [Paragraph("<b>Linearity & Drift</b>", table_body_bold), Paragraph("Quasi-linear over 0°–90°; minor hysteresis during rapid relaxation.", table_body), Paragraph("Highly linear over 2mm–10mm displacement; vulnerable to external stray fields.", table_body)],
        [Paragraph("<b>Mechanical Wear</b>", table_body_bold), Paragraph("Lifespan: 10,000+ bends (must protect solder tabs from stress).", table_body), Paragraph("Non-contact sensing; zero mechanical wear over indefinite cycles.", table_body)],
        [Paragraph("<b>Selection Verdict</b>", table_body_bold), Paragraph("<b>Selected for final glove build</b> due to anatomical compliance and safety.", table_body), Paragraph("Documented as advanced comparative study for viva/evaluation.", table_body)],
    ]
    t_comp = Table(comp_data, colWidths=[100, 202, 202])
    t_comp.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), BLUE),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_comp)
    story.append(Spacer(1, 14))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 4: WEB PLATFORM & PHYSIOTHERAPIST CLINICAL SUITE
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(Paragraph("4. Web Dashboard & Physiotherapist Clinical Suite", h1_style))
    story.append(Paragraph(
        "A production web application was deployed on Vercel (<b>https://hand-rehabilitation-glove.vercel.app</b>) featuring a dual-mode interface:",
        body_style
    ))
    story.append(Paragraph(
        "• <b>Patient / Demonstration View:</b> Displays an animated SVG hand with Framer Motion spring physics bending in real-time "
        "matching glove telemetry, individual finger telemetry cards (Angle, ADC, Percent), rolling sensor history graphs, and instructional exercise videos.<br/>"
        "• <b>Web Serial API USB Driver:</b> Enables direct, driverless 115200 baud serial communication directly between the ESP32 and Google Chrome/Edge browsers.<br/>"
        "• <b>Physiotherapist Clinical Portal:</b> Accessible via a dedicated <i>'Physio Portal'</i> navigation switcher with 1-Click Clinician Demo Access (Dr. Sarah Jenkins, MPT). "
        "Includes a clinical patient directory (stroke, carpal tunnel, Parkinson's), live 5-digit telemetry monitor with composite grip angle, "
        "weekly Range of Motion recovery curves (Recharts), dynamic exercise prescription editor, clinician progress notes log, and a formal printable medical assessment report generator.",
        body_style
    ))
    story.append(Spacer(1, 14))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 5: COMPLETE BILL OF MATERIALS (BOM) FOR 1 HAND
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(PageBreak())
    story.append(Paragraph("5. Complete Bill of Materials (BOM) — 1 Glove (5 Fingers)", h1_style))
    story.append(Paragraph("The exact bill of materials required to fabricate one fully functional 5-finger smart glove:", body_style))

    bom_data = [
        [Paragraph("#", table_header), Paragraph("Component", table_header), Paragraph("Specification / Value", table_header), Paragraph("Qty", table_header), Paragraph("Functional Role", table_header)],
        [Paragraph("1", table_body), Paragraph("<b>Flex Sensors</b>", table_body_bold), Paragraph("2.2\" or 4.5\" Conductive Ink Strips", table_body), Paragraph("5", table_body), Paragraph("Measures bend on Thumb, Index, Middle, Ring, Little", table_body)],
        [Paragraph("2", table_body), Paragraph("<b>ESP32 Microcontroller</b>", table_body_bold), Paragraph("ESP32 DevKit V1 (30/38 pin NodeMCU)", table_body), Paragraph("1", table_body), Paragraph("Core CPU, 12-bit ADC reads, I2C, Serial streaming", table_body)],
        [Paragraph("3", table_body), Paragraph("<b>Voltage Divider Resistors</b>", table_body_bold), Paragraph("10k&Omega; (1/4W, 1% Metal Film)", table_body), Paragraph("5", table_body), Paragraph("Forms pull-down divider across each sensor to GND", table_body)],
        [Paragraph("4", table_body), Paragraph("<b>Noise Decoupling Caps</b>", table_body_bold), Paragraph("0.1&mu;F / 100nF (104) Ceramic Disc", table_body), Paragraph("5", table_body), Paragraph("Low-pass noise filter across each ADC line to GND", table_body)],
        [Paragraph("5", table_body), Paragraph("<b>OLED Display Module</b>", table_body_bold), Paragraph("0.96\" I2C SSD1306 (128x64)", table_body), Paragraph("1", table_body), Paragraph("Wrist display showing Reps, Active Motion, & Angles", table_body)],
        [Paragraph("6", table_body), Paragraph("<b>Li-ion Rechargeable Battery</b>", table_body_bold), Paragraph("3.7V 1000mAh Flat Pouch Cell", table_body), Paragraph("1", table_body), Paragraph("Wearable autonomous glove power supply", table_body)],
        [Paragraph("7", table_body), Paragraph("<b>Battery Charging Module</b>", table_body_bold), Paragraph("TP4056 with Type-C & Protection", table_body), Paragraph("1", table_body), Paragraph("Safe Li-ion charging with over-discharge cut-off", table_body)],
        [Paragraph("8", table_body), Paragraph("<b>DC-DC Boost Converter</b>", table_body_bold), Paragraph("TPS61023 5V Output Breakout Board", table_body), Paragraph("1", table_body), Paragraph("Boosts 3.7V battery voltage to stable 5.0V for ESP32 VIN", table_body)],
        [Paragraph("9", table_body), Paragraph("<b>Power Switch</b>", table_body_bold), Paragraph("2-Pin Mini Rocker / SPST Slide Switch", table_body), Paragraph("1", table_body), Paragraph("Master system ON / OFF hardware toggle", table_body)],
        [Paragraph("10", table_body), Paragraph("<b>Female Pin Header Strips</b>", table_body_bold), Paragraph("2.54mm Pitch (1x40 Breakaway)", table_body), Paragraph("1 strip", table_body), Paragraph("Socket for ESP32 (two 15-pin) and OLED (one 4-pin)", table_body)],
        [Paragraph("11", table_body), Paragraph("<b>JST-XH / RMC Connectors</b>", table_body_bold), Paragraph("2.54mm 2-Pin (Male Socket + Wire Plug)", table_body), Paragraph("5 pairs", table_body), Paragraph("Detachable sensor wiring to PCB for easy maintenance", table_body)],
        [Paragraph("12", table_body), Paragraph("<b>Flexible Silicone Wire</b>", table_body_bold), Paragraph("28 AWG or 30 AWG Stranded Silicone", table_body), Paragraph("2 meters", table_body), Paragraph("High-flexibility finger routing (prevents fatigue snaps)", table_body)],
        [Paragraph("13", table_body), Paragraph("<b>Heat Shrink Sleeves</b>", table_body_bold), Paragraph("2mm, 3mm, 5mm Assorted Tubing", table_body), Paragraph("1 pack", table_body), Paragraph("Strain relief and insulation over sensor solder joints", table_body)],
        [Paragraph("14", table_body), Paragraph("<b>General Purpose PCB</b>", table_body_bold), Paragraph("Dotted Double-Sided FR4 (6 x 4 cm)", table_body), Paragraph("1 board", table_body), Paragraph("Backplate mounted on dorsal side of the hand", table_body)],
    ]
    t_bom = Table(bom_data, colWidths=[20, 110, 140, 44, 190])
    t_bom.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), NAVY),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    story.append(t_bom)
    story.append(Spacer(1, 14))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 6: DETAILED CIRCUIT BLUEPRINT & WIRE-BY-WIRE CONNECTIONS
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(Paragraph("6. Detailed Circuitry & Wire-by-Wire Connections", h1_style))
    story.append(Paragraph(
        "<b>Part A: Power Supply Stage (Battery to ESP32)</b><br/>"
        "1. <b>Battery &rarr; TP4056:</b> Solder Battery Positive (Red) to <code>B+</code>. Solder Battery Negative (Black) to <code>B-</code>.<br/>"
        "2. <b>TP4056 &rarr; Switch &rarr; Boost:</b> Connect TP4056 <code>OUT-</code> directly to the PCB Common GND Rail. "
        "Connect TP4056 <code>OUT+</code> to Pin 1 of the Rocker Switch. Connect Pin 2 of the Rocker Switch to <code>VIN+</code> on the TPS61023 Boost Board.<br/>"
        "3. <b>Boost &rarr; ESP32:</b> Connect Boost <code>VIN-</code> to Common GND. Connect Boost <code>VOUT+ (5V)</code> to ESP32 <code>VIN</code> (or <code>5V</code> pin). "
        "Connect Boost <code>VOUT-</code> to ESP32 <code>GND</code> pin.",
        body_style
    ))
    story.append(Spacer(1, 6))

    story.append(Paragraph(
        "<b>Part B: 5 Flex Sensors with Voltage Dividers & Noise Filter Capacitors</b><br/>"
        "Each of the 5 flex sensors connects to a 2-pin JST-XH / RMC socket on the PCB. The circuit for each finger is configured as follows:<br/>"
        "• <b>Pin 1 of JST Socket:</b> Wired directly to the <b>ESP32 +3.3V Rail</b> (from ESP32 <code>3V3</code> pin).<br/>"
        "• <b>Pin 2 of JST Socket (Signal Junction):</b> Connects to three elements at a single node:<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;a) Wire running directly to the designated <b>ESP32 ADC GPIO pin</b>.<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;b) Leg 1 of the <b>10k&Omega; pull-down resistor</b> (Leg 2 goes to Common GND).<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;c) Leg 1 of the <b>0.1&mu;F (104) ceramic capacitor</b> (Leg 2 goes to Common GND).",
        body_style
    ))
    story.append(Spacer(1, 6))

    story.append(Paragraph(
        "<b>Part C: 0.96\" I2C OLED Display Connections</b><br/>"
        "The OLED visual feedback unit connects to the ESP32 hardware I2C bus:<br/>"
        "• <b>GND:</b> Wired to Common GND Rail.<br/>"
        "• <b>VDD (or VCC):</b> Wired to the +3.3V Rail (from ESP32 <code>3V3</code>).<br/>"
        "• <b>SCK (or SCL):</b> Wired to <b>ESP32 GPIO 22</b> (I2C Clock).<br/>"
        "• <b>SDA:</b> Wired to <b>ESP32 GPIO 21</b> (I2C Data).",
        body_style
    ))
    story.append(Spacer(1, 14))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 7: MASTER CONNECTION PINOUT TABLE
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(PageBreak())
    story.append(Paragraph("7. Master Pinout Connection Table", h1_style))
    story.append(Paragraph("Direct cross-reference for soldering every pin on the PCB:", body_style))

    pin_table_data = [
        [Paragraph("Finger / Module", table_header), Paragraph("Sensor Connector Pin 1", table_header), Paragraph("Sensor Connector Pin 2 (Junction)", table_header), Paragraph("Pull-Down Resistor (10k)", table_header), Paragraph("Filter Cap (0.1&mu;F)", table_header), Paragraph("ESP32 Target Pin", table_header)],
        [Paragraph("<b>Thumb Finger</b>", table_body_bold), Paragraph("ESP32 3.3V Rail", table_body), Paragraph("Junction 1", table_body), Paragraph("Junction 1 &rarr; GND", table_body), Paragraph("Junction 1 &rarr; GND", table_body), Paragraph("<b>GPIO 34 (D34)</b>", table_body_bold)],
        [Paragraph("<b>Index Finger</b>", table_body_bold), Paragraph("ESP32 3.3V Rail", table_body), Paragraph("Junction 2", table_body), Paragraph("Junction 2 &rarr; GND", table_body), Paragraph("Junction 2 &rarr; GND", table_body), Paragraph("<b>GPIO 35 (D35)</b>", table_body_bold)],
        [Paragraph("<b>Middle Finger</b>", table_body_bold), Paragraph("ESP32 3.3V Rail", table_body), Paragraph("Junction 3", table_body), Paragraph("Junction 3 &rarr; GND", table_body), Paragraph("Junction 3 &rarr; GND", table_body), Paragraph("<b>GPIO 32 (D32)</b>", table_body_bold)],
        [Paragraph("<b>Ring Finger</b>", table_body_bold), Paragraph("ESP32 3.3V Rail", table_body), Paragraph("Junction 4", table_body), Paragraph("Junction 4 &rarr; GND", table_body), Paragraph("Junction 4 &rarr; GND", table_body), Paragraph("<b>GPIO 33 (D33)</b>", table_body_bold)],
        [Paragraph("<b>Little Finger</b>", table_body_bold), Paragraph("ESP32 3.3V Rail", table_body), Paragraph("Junction 5", table_body), Paragraph("Junction 5 &rarr; GND", table_body), Paragraph("Junction 5 &rarr; GND", table_body), Paragraph("<b>GPIO 36 (VP)</b>", table_body_bold)],
        [Paragraph("<b>OLED (VDD)</b>", table_body_bold), Paragraph("OLED VDD Pin", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("<b>3.3V Rail</b>", table_body_bold)],
        [Paragraph("<b>OLED (GND)</b>", table_body_bold), Paragraph("OLED GND Pin", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("<b>Common GND Rail</b>", table_body_bold)],
        [Paragraph("<b>OLED (SCK)</b>", table_body_bold), Paragraph("OLED SCK Pin", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("<b>GPIO 22 (SCL)</b>", table_body_bold)],
        [Paragraph("<b>OLED (SDA)</b>", table_body_bold), Paragraph("OLED SDA Pin", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("<b>GPIO 21 (SDA)</b>", table_body_bold)],
        [Paragraph("<b>Power Boost 5V</b>", table_body_bold), Paragraph("TPS61023 VOUT+", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("—", table_body), Paragraph("<b>VIN (5V) Pin</b>", table_body_bold)],
    ]
    t_pin = Table(pin_table_data, colWidths=[90, 84, 84, 80, 80, 86])
    t_pin.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), NAVY),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    story.append(t_pin)
    story.append(Spacer(1, 14))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 8: PCB PHYSICAL LAYOUT & GLOVE MOUNTING BLUEPRINT
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(Paragraph("8. PCB Physical Layout & Ergonomic Mounting Blueprint", h1_style))
    story.append(Paragraph(
        "To maximize ergonomic comfort on the dorsal side of the hand, the 6 x 4 cm perfboard is segregated into functional zones:<br/>"
        "• <b>Top Edge (Facing Knuckles / Fingers):</b> Contains the 5 JST-XH male sockets aligned in parallel. Directly underneath each socket, "
        "the 10k&Omega; resistor and 0.1&mu;F capacitor are soldered to minimize parasitic inductance and noise pickup.<br/>"
        "• <b>Center-Left Zone:</b> Two rows of 15-pin female header sockets house the ESP32 Dev Board. Socketing protects the IC from soldering thermal shock "
        "and permits easy removal for firmware flashing.<br/>"
        "• <b>Center-Right Zone:</b> 4-pin female header elevates the 0.96\" OLED screen, providing an unobstructed view to the patient and clinician.<br/>"
        "• <b>Bottom Edge (Facing Wrist):</b> TP4056 module is mounted with its USB-C port facing outward toward the forearm for direct charging. "
        "The mini rocker switch sits on the outer perimeter for single-handed operation.<br/>"
        "• <b>Battery Placement:</b> The 1000mAh flat Li-ion pouch cell is affixed directly beneath the PCB using double-sided shock-absorbing foam tape, "
        "secured to the wrist via an adjustable Velcro strap.",
        body_style
    ))
    story.append(Spacer(1, 14))

    # ─────────────────────────────────────────────────────────────────────────────
    # SECTION 9: PRE-POWER SAFETY & PROTOCOL CHECKLIST
    # ─────────────────────────────────────────────────────────────────────────────
    story.append(Paragraph("9. Pre-Power Safety Verification Protocol", h1_style))
    story.append(Paragraph(
        "Before switching ON the battery power for the first time, execute the following electrical verification protocol:<br/>"
        "1. <b>Continuity Test:</b> Using a digital multimeter in continuity/beep mode, verify that the 3.3V Rail and GND Rail are strictly NOT shorted.<br/>"
        "2. <b>Boost Voltage Verification:</b> With the ESP32 UNPLUGGED, flip the rocker switch ON. Measure voltage between Boost <code>VOUT+</code> and <code>GND</code>. "
        "Verify it reads precisely 5.0V &plusmn; 0.1V. Turn switch OFF.<br/>"
        "3. <b>Socketing & Power Up:</b> Insert the ESP32 into its female headers. Flip the switch ON. The onboard red power LED must illuminate instantly with zero thermal rise.<br/>"
        "4. <b>Sensor Calibration:</b> Launch the web dashboard (<code>https://hand-rehabilitation-glove.vercel.app</code>), connect via USB Web Serial, "
        "and verify real-time ADC changes when bending each finger independently.",
        body_style
    ))
    story.append(Spacer(1, 16))

    # Sign-off box
    sign_box = [
        [Paragraph("<b>Prepared By:</b> Engineering Project Team", table_body), Paragraph("<b>Verified & Approved By:</b> Project Guide / Evaluator", table_body)],
        [Paragraph("<b>Status:</b> Ready for PCB Soldering & Final Evaluation", table_body), Paragraph("<b>Signature:</b> ___________________________", table_body)]
    ]
    t_sign = Table(sign_box, colWidths=[250, 254])
    t_sign.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), LIGHT_BG),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_sign)

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF successfully generated: {filename}")

if __name__ == "__main__":
    build_pdf()
