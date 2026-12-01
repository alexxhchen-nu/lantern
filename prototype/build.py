#!/usr/bin/env python3
# Assembles index.html from src/ (head.html, body.html, data.js, app.js) and embeds sample.opml.
from pathlib import Path
d = Path(__file__).resolve().parent
sample = (d / "sample.opml").read_text(encoding="utf-8").replace("`", "\\`").replace("${", "\\${")
app = (d / "src" / "app.js").read_text(encoding="utf-8").replace("__SAMPLE_OPML__", sample)
out = (
    (d / "src" / "head.html").read_text(encoding="utf-8")
    + (d / "src" / "body.html").read_text(encoding="utf-8")
    + "<script>\n"
    + (d / "src" / "data.js").read_text(encoding="utf-8")
    + "\n"
    + app
    + "\n</script>\n</body>\n</html>\n"
)
(d / "index.html").write_text(out, encoding="utf-8")
print("index.html", len(out), "bytes")
