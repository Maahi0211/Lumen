"""Course Document JSON -> PDF with ReportLab (no browser, no Chromium).

The layout engine already stores absolute coordinates for every block, so this
renderer simply draws each block into its box. Like the HTML path it is pure and
AI-free: it never adds content of its own.

Differences from the Chromium path, by design: fonts come from the system
(Arial/Calibri/DejaVu, falling back to Helvetica), CSS-only effects such as
letter-spacing are ignored, and emoji / non-BMP characters are dropped because
PDF base fonts cannot draw them.
"""

from __future__ import annotations

import re
import textwrap
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape

from reportlab.lib.colors import Color, HexColor, black, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Flowable, Paragraph, Table, TableStyle, XPreformatted

from app.course.document.layout import (
    _font_size,
    _line_height,
    _padding,
    image_box_height,
)
from app.schemas.blocks import BlockType
from app.schemas.document import PAGE_MARGIN_X, Block, CourseDocument, Page
from app.schemas.template import CourseTemplate

SCALE = 0.75  # layout is in CSS px; PDF is in points (96dpi -> 72dpi)

_PANEL_TYPES = {
    BlockType.CALLOUT, BlockType.TIP, BlockType.WARNING, BlockType.QUIZ,
    BlockType.EXERCISE, BlockType.CHALLENGE, BlockType.CASE_STUDY, BlockType.SUMMARY,
    BlockType.LEARNING_OBJECTIVES, BlockType.REFLECTION, BlockType.STORY, BlockType.IMAGE,
}
_PARA_SPLIT = re.compile(r"\n{2,}")
_NON_BMP = re.compile("[\U00010000-\U0010ffff]")

# --- fonts -------------------------------------------------------------------

_FONT_SETS = [
    ("C:/Windows/Fonts", ("arial.ttf", "arialbd.ttf", "ariali.ttf", "arialbi.ttf")),
    ("/usr/share/fonts/truetype/dejavu", ("DejaVuSans.ttf", "DejaVuSans-Bold.ttf",
                                          "DejaVuSans-Oblique.ttf", "DejaVuSans-BoldOblique.ttf")),
    ("/usr/share/fonts/truetype/liberation", ("LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf",
                                              "LiberationSans-Italic.ttf", "LiberationSans-BoldItalic.ttf")),
    ("/System/Library/Fonts/Supplemental", ("Arial.ttf", "Arial Bold.ttf",
                                            "Arial Italic.ttf", "Arial Bold Italic.ttf")),
]
_MONO_SETS = [
    ("C:/Windows/Fonts", "consola.ttf"),
    ("/usr/share/fonts/truetype/dejavu", "DejaVuSansMono.ttf"),
    ("/usr/share/fonts/truetype/liberation", "LiberationMono-Regular.ttf"),
    ("/System/Library/Fonts/Supplemental", "Courier New.ttf"),
]
_fonts: dict[str, str] | None = None


def _register_fonts() -> dict[str, str]:
    global _fonts
    if _fonts is not None:
        return _fonts
    fonts = {"sans": "Helvetica", "bold": "Helvetica-Bold", "italic": "Helvetica-Oblique",
             "bolditalic": "Helvetica-BoldOblique", "mono": "Courier"}
    for folder, names in _FONT_SETS:
        paths = [Path(folder) / n for n in names]
        if all(p.exists() for p in paths):
            for key, path in zip(("sans", "bold", "italic", "bolditalic"), paths):
                name = f"Lumen-{key}"
                pdfmetrics.registerFont(TTFont(name, str(path)))
                fonts[key] = name
            pdfmetrics.registerFontFamily(
                "Lumen-sans", normal="Lumen-sans", bold="Lumen-bold",
                italic="Lumen-italic", boldItalic="Lumen-bolditalic",
            )
            break
    for folder, name in _MONO_SETS:
        path = Path(folder) / name
        if path.exists():
            pdfmetrics.registerFont(TTFont("Lumen-mono", str(path)))
            fonts["mono"] = "Lumen-mono"
            break
    _fonts = fonts
    return fonts


# --- small helpers -----------------------------------------------------------

_RGBA = re.compile(r"rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)")


def _color(value: str | None, default: str | None = None) -> Color | None:
    for candidate in (value, default):
        if not candidate:
            continue
        text = candidate.strip()
        match = _RGBA.match(text)
        if match:
            r, g, b = (float(match.group(i)) / 255 for i in (1, 2, 3))
            alpha = match.group(4)
            a = 1.0
            if alpha:
                a = float(alpha[:-1]) / 100 if alpha.endswith("%") else float(alpha)
            return Color(r, g, b, alpha=a)
        try:
            return HexColor(text)
        except Exception:  # noqa: BLE001 - named colours / bad values fall through
            try:
                from reportlab.lib import colors as _c

                return getattr(_c, text.lower())
            except Exception:  # noqa: BLE001
                continue
    return None


def _clean(text: Any) -> str:
    return _NON_BMP.sub("", str(text if text is not None else ""))


def _markup(text: Any) -> str:
    return escape(_clean(text)).replace("\n", "<br/>")


def _paragraphs(block: Block) -> list[str]:
    text = _clean(block.content.get("text") or "")
    return [p.strip() for p in _PARA_SPLIT.split(text) if p.strip()]


class _Rule(Flowable):
    def __init__(self, width: float, height: float, color: Color) -> None:
        super().__init__()
        self.width, self.height, self.color = width, height, color

    def wrap(self, *_: Any) -> tuple[float, float]:
        return self.width, self.height

    def draw(self) -> None:
        self.canv.setFillColor(self.color)
        self.canv.roundRect(0, 0, self.width, self.height, min(2, self.height / 2), stroke=0, fill=1)


class _Gap(Flowable):
    def __init__(self, height: float) -> None:
        super().__init__()
        self.height = height

    def wrap(self, *_: Any) -> tuple[float, float]:
        return 0, self.height

    def draw(self) -> None:  # nothing to draw
        return


class _Picture(Flowable):
    """An image fitted and centred in a fixed-height box."""

    def __init__(self, path: Path, width: float, height: float) -> None:
        super().__init__()
        self.path, self.width, self.height = path, width, height

    def wrap(self, *_: Any) -> tuple[float, float]:
        return self.width, self.height

    def draw(self) -> None:
        reader = ImageReader(str(self.path))
        iw, ih = reader.getSize()
        scale = min(self.width / iw, self.height / ih)
        w, h = iw * scale, ih * scale
        self.canv.drawImage(
            reader, (self.width - w) / 2, (self.height - h) / 2, w, h, mask="auto"
        )


# --- renderer ----------------------------------------------------------------


class PdfRenderer:
    def __init__(self, document: CourseDocument, template: CourseTemplate, course_dir: Path):
        self.doc = document
        self.course_dir = course_dir
        theme = template.theme.model_dump(mode="json")
        theme.update(document.meta.theme or {})
        self.theme = theme
        self.fonts = _register_fonts()
        self.text_color = _color(theme.get("text_color"), "#1f2937")
        self.muted = _color(theme.get("muted_color"), "#6b7280")
        self.border = _color(theme.get("border_color"), "#e5e7eb")
        self.accent = _color(theme.get("accent_color"), "#2563eb")
        self.surface = _color(theme.get("surface_color"), "#f3f4f6")
        self._styles: dict[tuple, ParagraphStyle] = {}

    # -- styles -----------------------------------------------------------
    def style(
        self, size: float, *, color: Color | None = None, bold: bool = False,
        italic: bool = False, align: str | None = None, leading: float | None = None,
        mono: bool = False, left: float = 0, bullet: float = 0,
    ) -> ParagraphStyle:
        key = (size, str(color), bold, italic, align, leading, mono, left, bullet)
        cached = self._styles.get(key)
        if cached:
            return cached
        if mono:
            font = self.fonts["mono"]
        else:
            font = self.fonts[("bold" if bold else "") + ("italic" if italic else "") or "sans"]
        style = ParagraphStyle(
            f"s{len(self._styles)}",
            fontName=font,
            fontSize=size,
            leading=leading or size * 1.5,
            textColor=color or self.text_color,
            alignment={"center": 1, "right": 2, "justify": 4}.get(align or "", 0),
            leftIndent=left,
            bulletIndent=bullet,
            spaceAfter=0,
        )
        self._styles[key] = style
        return style

    # -- block content --------------------------------------------------
    def items_for(self, block: Block, width: float) -> list[Flowable]:
        c = block.content
        t = block.type
        size = _font_size(block)
        lh = size * _line_height(block)
        bold = t is BlockType.HEADING or (block.style.font_weight or 0) >= 600
        base = self.style(
            size, color=_color(block.style.color), bold=bold, italic=bool(block.style.italic),
            align=block.style.align, leading=lh,
        )
        accent = _color(block.style.accent_color) or self.accent
        small = self.style(12.5, color=self.muted, leading=18)
        label = lambda text: Paragraph(  # noqa: E731
            f"<b>{_markup(str(text).upper())}</b>",
            self.style(11, color=accent, bold=True, leading=14),
        )
        gap = lambda h=6: _Gap(h)  # noqa: E731
        out: list[Flowable] = []

        def paras(style: ParagraphStyle = base) -> None:
            for text in _paragraphs(block):
                out.append(Paragraph(_markup(text), style))
                out.append(gap(5))

        def bullets(items: list[Any], style: ParagraphStyle | None = None, ordered=False) -> None:
            st = style or self.style(size, color=_color(block.style.color), leading=lh, left=18, bullet=4)
            for i, item in enumerate(items or [], start=1):
                out.append(Paragraph(_markup(item), st, bulletText=f"{i}." if ordered else "\u2022"))
                out.append(gap(3))

        def caption() -> None:
            if c.get("caption"):
                out.append(gap(4))
                out.append(Paragraph(_markup(c["caption"]), small))

        if t is BlockType.HEADING:
            out.append(Paragraph(_markup(c.get("text", "")), base))
        elif t is BlockType.PARAGRAPH:
            paras()
        elif t is BlockType.IMAGE:
            box = image_box_height(block)
            path = self.course_dir / str(c["path"]) if c.get("path") else None
            if path and path.exists():
                out.append(_Picture(path, width, box))
            else:
                msg = "Image not generated yet"
                hint = c.get("purpose") or c.get("caption") or ""
                out.append(Paragraph(
                    _markup(f"{msg}\n{hint}"), self.style(12.5, color=self.muted, align="center", leading=18)
                ))
                out.append(gap(max(box - 40, 0)))
            caption()
        elif t is BlockType.QUOTE:
            paras(self.style(size, color=_color(block.style.color), italic=True, leading=lh, left=16))
            if c.get("attribution"):
                out.append(Paragraph("\u2014 " + _markup(c["attribution"]), self.style(12.5, color=self.muted, leading=18, left=16)))
        elif t in (BlockType.CALLOUT, BlockType.TIP, BlockType.WARNING):
            if c.get("title"):
                out += [label(c["title"]), gap(6)]
            paras()
        elif t is BlockType.CODE:
            mono_size = size if block.style.font_size else 12.5
            code_style = self.style(
                mono_size, color=_color(block.style.color, "#e5e7eb"), mono=True, leading=mono_size * 1.55
            )
            cols = max(int(width / (mono_size * 0.61)), 20)
            lines: list[str] = []
            for raw in _clean(c.get("code", "")).split("\n"):
                lines += textwrap.wrap(
                    raw, cols, replace_whitespace=False, drop_whitespace=False,
                    break_long_words=True, tabsize=4,
                ) or [""]
            out.append(XPreformatted(escape("\n".join(lines)), code_style))
        elif t is BlockType.TABLE:
            out.append(self._table(c, width, size, lh))
            caption()
        elif t is BlockType.QUIZ:
            out += [label(c.get("title") or "Knowledge Check"), gap(8)]
            opt = self.style(size, leading=lh, left=18)
            for i, q in enumerate(c.get("questions") or [], start=1):
                out.append(Paragraph(f"<b>{i}. {_markup(q.get('question', ''))}</b>", base))
                for j, option in enumerate(q.get("options") or []):
                    out.append(Paragraph(f"{chr(65 + j)}. {_markup(option)}", opt))
                if q.get("answer"):
                    ans = f"<b>Answer:</b> {_markup(q['answer'])}"
                    if q.get("explanation"):
                        ans += f" \u2014 {_markup(q['explanation'])}"
                    out.append(gap(3))
                    out.append(Paragraph(ans, self.style(size * 0.92, color=self.muted, leading=lh * 0.95)))
                out.append(gap(12))
        elif t in (BlockType.EXERCISE, BlockType.CHALLENGE):
            title = c.get("title") or "Exercise"
            if c.get("difficulty"):
                title += f" \u00b7 {c['difficulty']}"
            out += [label(title), gap(6)]
            if c.get("instructions"):
                out += [Paragraph(_markup(c["instructions"]), base), gap(5)]
            bullets(c.get("steps") or [], ordered=True)
            if c.get("hints"):
                out.append(Paragraph("<b>Hints:</b>", self.style(size, color=self.muted, leading=lh)))
                bullets(c["hints"], self.style(size, color=self.muted, leading=lh, left=18, bullet=4))
            if c.get("expected_outcome"):
                out.append(Paragraph(f"<b>Expected outcome:</b> {_markup(c['expected_outcome'])}", small))
        elif t is BlockType.CASE_STUDY:
            out += [label(c.get("title") or "Case Study"), gap(6)]
            for key, head in (("context", "Context."), ("challenge", "Challenge.")):
                if c.get(key):
                    out += [Paragraph(f"<b>{head}</b> {_markup(c[key])}", base), gap(5)]
            if c.get("actions"):
                out.append(Paragraph("<b>What they did</b>", base))
                bullets(c["actions"])
            if c.get("outcome"):
                out += [Paragraph(f"<b>Outcome.</b> {_markup(c['outcome'])}", base), gap(5)]
            if c.get("lessons"):
                out.append(Paragraph("<b>Lessons</b>", base))
                bullets(c["lessons"])
        elif t is BlockType.STORY:
            if c.get("title"):
                out += [Paragraph(f"<b>{_markup(c['title'])}</b>", self.style(size * 1.05, bold=True, leading=lh)), gap(6)]
            paras()
            if c.get("takeaway"):
                out.append(Paragraph(f"<b>Takeaway:</b> {_markup(c['takeaway'])}", small))
        elif t is BlockType.SUMMARY:
            out += [label(c.get("title") or "Summary"), gap(6)]
            bullets(c.get("key_takeaways") or [])
            if c.get("next_steps"):
                out.append(Paragraph("<b>Next</b>", self.style(size, color=self.muted, leading=lh)))
                bullets(c["next_steps"], self.style(size, color=self.muted, leading=lh, left=18, bullet=4))
        elif t is BlockType.DIVIDER:
            color = _color(block.style.border_color) or self.border
            out.append(_Rule(width, max(float(block.layout.height or 3), 3), color))
        elif t in (BlockType.LEARNING_OBJECTIVES, BlockType.REFLECTION):
            if c.get("title"):
                out += [label(c["title"]), gap(6)]
            if c.get("intro"):
                out += [Paragraph(_markup(c["intro"]), base), gap(5)]
            bullets(c.get("items") or [])
        else:
            paras()
        return out

    def _table(self, c: dict, width: float, size: float, lh: float) -> Flowable:
        head = self.style(size, bold=True, leading=lh)
        cell = self.style(size, leading=lh)
        columns = c.get("columns") or []
        data = []
        if columns:
            data.append([Paragraph(_markup(col), head) for col in columns])
        for row in c.get("rows") or []:
            cells = row.get("cells", []) if isinstance(row, dict) else []
            data.append([Paragraph(_markup(x), cell) for x in cells])
        if not data:
            return _Gap(0)
        ncols = max(len(r) for r in data)
        for r in data:
            r += [Paragraph("", cell)] * (ncols - len(r))
        table = Table(data, colWidths=[width / ncols] * ncols)
        rules: list[tuple] = [
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LINEBELOW", (0, 0), (-1, -1), 0.6, self.border),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ]
        if columns:
            rules.append(("BACKGROUND", (0, 0), (-1, 0), self.surface))
        table.setStyle(TableStyle(rules))
        return table

    # -- drawing --------------------------------------------------------
    def draw_block(self, c: canvas.Canvas, block: Block, page_h: float) -> None:
        lay, style = block.layout, block.style
        x, top, w = float(lay.x), float(lay.y), float(lay.width)
        is_code = block.type is BlockType.CODE
        pad = float(style.padding or 14) if is_code else _padding(block)
        inner = max(w - 2 * pad, 20)
        items = self.items_for(block, inner)

        heights = []
        for f in items:
            _, h = f.wrap(inner, 10_000)
            heights.append(h)
        content_h = sum(heights)
        box_h = max(float(lay.height or 0), content_h + 2 * pad)

        has_panel = block.type in _PANEL_TYPES or is_code
        bg = _color(style.background)
        if bg is not None and (has_panel or style.background):
            border = _color(style.border_color)
            radius = float(style.border_radius or 0)
            c.setFillColor(bg)
            if border is not None:
                c.setStrokeColor(border)
                c.setLineWidth(float(style.border_width or 1))
            c.roundRect(x, page_h - top - box_h, w, box_h, radius, stroke=1 if border else 0, fill=1)
        elif has_panel and _color(style.border_color) is not None:
            c.setStrokeColor(_color(style.border_color))
            c.setLineWidth(float(style.border_width or 1))
            c.roundRect(x, page_h - top - box_h, w, box_h, float(style.border_radius or 0), stroke=1, fill=0)
        if block.type is BlockType.QUOTE:
            c.setFillColor(self.accent)
            c.rect(x, page_h - top - content_h, 4, content_h, stroke=0, fill=1)

        y = page_h - top - pad
        for f, h in zip(items, heights):
            y -= h
            f.drawOn(c, x + pad, y)

    def render(self, out_path: Path) -> None:
        first = self.doc.pages[0] if self.doc.pages else None
        pw = (first.size.width if first else 794.0) * SCALE
        ph = (first.size.height if first else 1123.0) * SCALE
        c = canvas.Canvas(str(out_path), pagesize=(pw, ph))
        c.setTitle(_clean(self.doc.course_title))
        total = len(self.doc.pages)
        for page in self.doc.pages:
            self._draw_page(c, page, total)
            c.showPage()
        c.save()

    def _draw_page(self, c: canvas.Canvas, page: Page, total: int) -> None:
        w, h = float(page.size.width), float(page.size.height)
        c.setPageSize((w * SCALE, h * SCALE))
        c.saveState()
        c.scale(SCALE, SCALE)
        bg = _color(page.background, self.theme.get("page_background") or "#ffffff") or white
        c.setFillColor(bg)
        c.rect(0, 0, w, h, stroke=0, fill=1)
        for block in page.blocks:
            c.saveState()
            try:
                self.draw_block(c, block, h)
            finally:
                c.restoreState()
        if page.kind == "content":
            line_y = 34 + 26  # PDF y grows upward: footer sits 34px above the bottom
            c.setStrokeColor(self.border)
            c.setLineWidth(1)
            c.line(PAGE_MARGIN_X, line_y, w - PAGE_MARGIN_X, line_y)
            c.setFillColor(self.muted or black)
            c.setFont(self.fonts["sans"], 11)
            c.drawString(PAGE_MARGIN_X, line_y - 19, _clean(self.doc.course_title))
            c.drawRightString(w - PAGE_MARGIN_X, line_y - 19, f"{page.page_number} / {total}")
        c.restoreState()


def render_document_pdf(
    document: CourseDocument, template: CourseTemplate, course_dir: Path, out_path: Path
) -> None:
    PdfRenderer(document, template, course_dir).render(out_path)
