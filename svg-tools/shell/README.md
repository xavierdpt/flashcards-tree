Shell generators (svg_images.md): `generators/<card id>.sh`, run with `bash` from this folder,
with `CARD_ID` and `SVG_TOOLS` set. A shell generator combines tools of several ecosystems (for
example a Python plot post-processed by a Node script, or a tool run with `docker run`) and prints
the finished SVG on stdout.
