"""Building blocks for Python generators of card illustrations (svg_images.md).

A generator prints the finished SVG document on stdout:

    import sys, pathlib
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "lib"))
    from svgdoc import svg_document, PALETTE
    print(svg_document(height=200, title="A unit circle", body="..."))
"""
from html import escape

# The site palette (server/site/style.css) plus distinct colours for series.
PALETTE = {
    "primary": "#1e88e5", "primary_dark": "#1565c0", "primary_light": "#d2e7fa",
    "text": "#162142", "grey": "#585a5e", "grey_light": "#a8acb2", "bg": "#ebf0f7", "white": "#ffffff",
    "series": ["#1e88e5", "#f57c00", "#2e7d32", "#c62828", "#6a1b9a", "#00897b"],
}
FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
WIDTH = 320  # shown 260-330 CSS px wide on a phone: about one pixel per unit; keep text >= 13 units
MIN_FONT_SIZE = 13


def svg_document(*, height, title, body, width=WIDTH, desc=None, background=PALETTE["white"], font_size=14):
    """The whole document, with a <title> first (the alternative text, required)."""
    if not title:
        raise ValueError("a title (alternative text) is required")
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}"'
        f' font-family="{escape(FONT)}" font-size="{font_size}" fill="{PALETTE["text"]}">',
        f"<title>{escape(title)}</title>",
    ]
    if desc:
        parts.append(f"<desc>{escape(desc)}</desc>")
    if background != "none":
        parts.append(f'<rect width="100%" height="100%" fill="{background}"/>')
    parts += [body, "</svg>"]
    return "\n".join(parts) + "\n"


def with_title(svg, title):
    """Put a <title> first in an SVG made by another library (matplotlib, schemdraw, ...)."""
    i = svg.index(">", svg.index("<svg")) + 1
    return svg[:i] + f"<title>{escape(title)}</title>" + svg[i:]
