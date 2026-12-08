"""Build one self-contained pack from the existing SPII documents and source notes."""

from html import escape
from html.parser import HTMLParser
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent
WORKSPACE = ROOT.parent
OUTPUT = ROOT / "novacheck-all-documents-reading-pack.html"
DOCUMENTS = [
    ("Reading cards — start here", "novacheck-spii-reading-cards.html"),
    ("Complete plain-language technical assessment", "novacheck-complete-spii-technical-assessment.html"),
    ("Formal technical assessment", "novacheck-spii-technical-assessment.html"),
    ("Short simplified assessment", "novacheck-spii-technical-assessment-simple.html"),
    ("Original architecture, innovation, APIs, AWS and assessor Q&A brief",
     "novacheck-backend-architecture-meeting-brief.html"),
]
NOTES = [
    ("Supplied SPII innovation checklist",
     "Pasted-1-Technical-Novelty-and-InnovationSPII-wants-to-know-wh_1791373301518.txt"),
    ("Supplied technical-review meeting notes",
     "Pasted-In-an-SPII-Technical-Analysis-Review-Meeting-assessors-_1792571157065.txt"),
]

CSS = """
*{box-sizing:border-box}body{margin:0;background:#edf1f5;color:#203044;font:16px/1.65 Arial,Helvetica,sans-serif}
main{max-width:1120px;margin:30px auto;padding:40px 48px;background:white}h1{font-size:32px;line-height:1.25}
h2{font-size:24px;line-height:1.35;color:#20516a;margin-top:32px}h3{font-size:19px;line-height:1.4}
p,li{overflow-wrap:anywhere}a{color:#20516a;overflow-wrap:anywhere}code{font-size:13px;overflow-wrap:anywhere}
.pack-cover{border-bottom:4px solid #20516a;padding-bottom:24px}.pack-part{margin-top:55px;padding-top:16px;border-top:3px solid #20516a}
.pack-part-title{padding:14px 18px;background:#eaf1f6;font-size:25px}
.pack-notice,.note,.notice,.callout{background:#fff7e9;padding:14px 18px;border-left:4px solid #b17822;margin:18px 0}
.summary,.finding,.script{background:#edf6f8;border-left:4px solid #28758b;padding:16px 20px;margin:18px 0}
nav{background:#f4f7fa;padding:16px 22px;margin:20px 0}.cards,.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.card{min-width:0;background:white;border:1px solid #d2dde6;border-radius:7px;padding:20px}.cards .card{border-top:4px solid #246078}
.number,.label,.eyebrow,.kicker{font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#496779}
.limit,.small,.sources,footer{font-size:13px;color:#526274}.limit{border-top:1px solid #dde5eb;padding-top:10px}
.table-wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px;margin:16px 0}th,td{border:1px solid #d5dfe6;padding:10px;vertical-align:top;text-align:left}
th{background:#edf2f6}.meta{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px}.flow{padding:15px;background:#f0f4f8}
.metric-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.metric{padding:14px;border:1px solid #d5dfe6}.metric b,.metric span{display:block}
.source-note{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;background:#f7f9fb;border:1px solid #d5dfe6;padding:20px}
footer{margin-top:25px;border-top:1px solid #d5dfe6;padding-top:12px}
@media(max-width:700px){main{margin:0;padding:23px 18px}.cards,.grid,.meta,.metric-grid{grid-template-columns:1fr}h1{font-size:27px}}
@media print{@page{size:A4;margin:16mm}body{background:white;font-size:11px}main{margin:0;padding:0;max-width:none}
.pack-part{break-before:page;border-top:0;margin-top:0}.pack-part-title{font-size:20px}h1{font-size:25px}h2{font-size:18px;break-after:avoid}h3{font-size:14px;break-after:avoid}
.cards,.grid{display:block}.card{margin-bottom:12px;break-inside:avoid}.table-wrap{overflow:visible}table{font-size:10px}th,td{padding:7px}tr{break-inside:avoid}
thead{display:table-header-group}code{font-size:9px}.small,.sources,.limit,footer{font-size:9px}a{color:inherit;text-decoration:none}}
"""


def main_contents(source: str) -> str:
    match = re.search(r"<main\b[^>]*>(.*?)</main>", source, re.S | re.I)
    if not match:
        raise ValueError("Source document has no main content")
    return match.group(1)


class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


def visible_text(fragment: str) -> str:
    parser = VisibleText()
    parser.feed(fragment)
    return " ".join(" ".join(parser.parts).split())


def namespace_links(fragment: str, prefix: str) -> str:
    fragment = re.sub(r'\bid="([^"]+)"', lambda m: f'id="{prefix}-{m[1]}"', fragment)
    return re.sub(r'\bhref="#([^"]+)"', lambda m: f'href="#{prefix}-{m[1]}"', fragment)


def build():
    sections = []
    contents = []
    for index, (title, filename) in enumerate(DOCUMENTS, 1):
        source = (ROOT / filename).read_text(encoding="utf-8")
        original = main_contents(source)
        fragment = namespace_links(original, f"part-{index}")
        assert visible_text(original) == visible_text(fragment), filename
        contents.append(f'<li><a href="#part-{index}">{escape(title)}</a></li>')
        sections.append(
            f'<section class="pack-part" id="part-{index}">'
            f'<h2 class="pack-part-title">Part {index}: {escape(title)}</h2>'
            f'{fragment}</section>'
        )

    for index, (title, filename) in enumerate(NOTES, len(DOCUMENTS) + 1):
        text = (WORKSPACE / "attached_assets" / filename).read_text(encoding="utf-8")
        contents.append(f'<li><a href="#part-{index}">{escape(title)}</a></li>')
        sections.append(
            f'<section class="pack-part" id="part-{index}">'
            f'<h2 class="pack-part-title">Part {index}: {escape(title)}</h2>'
            '<p class="pack-notice">Original supplied reference notes, reproduced as provided. '
            'Examples, percentages, completion cutoffs and other programme statements in these notes '
            'are not verified current SPII requirements or measured NovaCheck results. '
            'Use the qualifications in the assessments and confirm current official rules.</p>'
            f'<pre class="source-note">{escape(text)}</pre></section>'
        )

    html = (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<title>NovaCheck — All Documents and Reading Cards</title>'
        f'<style>{CSS}</style></head><body><main>'
        '<header class="pack-cover"><div class="label">NovaCheck · Complete meeting pack</div>'
        '<h1>All Documents &amp; Simple Reading Cards</h1>'
        '<p><strong>Start with Part 1:</strong> short cards to read aloud in the meeting. '
        'The full previous documents follow, so all the detail is available in this one file.</p>'
        '<p>The pack covers backend innovation, architecture, APIs, proposed AWS integration, '
        'image learning, R&amp;D, testing, security, milestones, costs, IP, local benefits, '
        'commercial plans and assessor questions.</p>'
        '<p class="pack-notice"><strong>This is a collection, not a new technical audit.</strong> '
        'Previous wording and repeated topics are retained intentionally. '
        'Use the current qualifications in the assessments: same-model reads are not independent; '
        'geometric reading supports limited layouts; AWS and learning are proposals; '
        'uniqueness, clinical accuracy and funding eligibility are not established. '
        'An earlier brief uses “independent reads”; this means separate calls, not statistically '
        'independent models. Source notes contain unverified examples.</p>'
        '<p><strong>Prepared:</strong> 21 October 2026 · Applicant-prepared draft · '
        'Not an official SPII assessment or medical approval.</p></header>'
        '<nav aria-label="Pack contents"><h2>Choose a document</h2><ol>'
        + "".join(contents)
        + '</ol></nav>'
        + "".join(sections)
        + '</main></body></html>'
    )
    size = len(html.encode("utf-8"))
    if size > 5_242_880:
        raise ValueError("Pack exceeds the delivery size limit")
    OUTPUT.write_text(html, encoding="utf-8")
    print(f"Built {OUTPUT.name}: {len(DOCUMENTS)} documents + {len(NOTES)} supplied notes; {size:,} bytes")


if __name__ == "__main__":
    build()
