"""
Extract plain text from uploaded documents.
Supports: PDF, DOCX, PPTX, TXT
"""
from __future__ import annotations

import io
import logging
from pathlib import Path

logger = logging.getLogger(__name__)


def extract_text(file_path: str, file_name: str) -> str:
    """Return extracted text from the file at file_path."""
    ext = Path(file_name).suffix.lower()
    try:
        if ext == ".pdf":
            return _extract_pdf(file_path)
        elif ext == ".docx":
            return _extract_docx(file_path)
        elif ext == ".pptx":
            return _extract_pptx(file_path)
        elif ext in (".txt", ".md"):
            return _extract_txt(file_path)
        else:
            raise ValueError(f"Unsupported file type: {ext}")
    except Exception as exc:
        logger.error("Text extraction failed for %s: %s", file_name, exc)
        raise


def _extract_pdf(path: str) -> str:
    import pdfplumber

    pages: list[str] = []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                pages.append(text)
    return "\n\n".join(pages)


def _extract_docx(path: str) -> str:
    from docx import Document

    doc = Document(path)
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n\n".join(paragraphs)


def _extract_pptx(path: str) -> str:
    from pptx import Presentation

    prs = Presentation(path)
    slides: list[str] = []
    for i, slide in enumerate(prs.slides, 1):
        texts: list[str] = []
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                texts.append(shape.text.strip())
        if texts:
            slides.append(f"--- Slide {i} ---\n" + "\n".join(texts))
    return "\n\n".join(slides)


def _extract_txt(path: str) -> str:
    import chardet

    with open(path, "rb") as f:
        raw = f.read()
    detected = chardet.detect(raw)
    encoding = detected.get("encoding") or "utf-8"
    return raw.decode(encoding, errors="replace")
