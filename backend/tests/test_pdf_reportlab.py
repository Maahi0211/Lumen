"""Pure-Python (ReportLab) PDF export - no browser required."""

from __future__ import annotations

from app.course.document.layout import flow_blocks
from app.course.templates.registry import load_template
from app.render.pdf_renderer import render_document_pdf
from app.schemas.blocks import BlockType
from app.schemas.document import Block, CourseDocument, Page
from tests.test_pdf import _document_with_every_block_type


def _laid_out(document: CourseDocument) -> CourseDocument:
    blocks = [b for page in document.pages for b in page.blocks]
    document.pages = [
        Page(id=f"page_{i}", page_number=i, kind="content", blocks=page)
        for i, page in enumerate(flow_blocks(blocks), start=1)
    ]
    return document


def test_reportlab_renders_every_block_type(tmp_path):
    document = _laid_out(_document_with_every_block_type())
    out = tmp_path / "course.pdf"
    render_document_pdf(document, load_template("technical_v1"), tmp_path, out)
    data = out.read_bytes()
    assert data.startswith(b"%PDF")
    assert data.count(b"/Type /Page\n") + data.count(b"/Type /Page ") >= len(document.pages)


def test_reportlab_survives_hostile_text(tmp_path):
    text = "<b>unclosed & <script> \U0001F600 emoji \n\n second para"
    blocks = [
        Block(type=BlockType.PARAGRAPH, content={"text": text}),
        Block(type=BlockType.CODE, content={"code": "x = '" + "y" * 400 + "'\n\tindented"}),
        Block(type=BlockType.IMAGE, content={"path": "assets/missing.png", "caption": "c"}),
    ]
    document = _laid_out(
        CourseDocument(
            document_id="d", course_id="c", course_title="T \U0001F600",
            template_id="technical_v1", pages=[Page(blocks=blocks)],
        )
    )
    out = tmp_path / "x.pdf"
    render_document_pdf(document, load_template("technical_v1"), tmp_path, out)
    assert out.stat().st_size > 500
