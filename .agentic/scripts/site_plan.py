#!/usr/bin/env python3
"""Converts client files to text, and turns plan.json into an architecture sheet. No packages needed.
python3 .agentic/scripts/site_plan.py prepare            (Word and Excel files named in the ticket, to .agentic-run/client-files/)
python3 .agentic/scripts/site_plan.py build <ticket-id>"""
import json, re, sys, zipfile
from pathlib import Path
from xml.sax.saxutils import escape
sys.dont_write_bytecode = True
from sheet_to_rows import parse, xlsx

ROOT = Path.cwd()
STATUSES = ["Client", "Draft", "To confirm", "Layout"]
LAYOUT_LABELS = {"img", "icon", "background", "controls", "banner img", "client logos", "header", "footer"}
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
CONFIRM = re.compile(r"\[(to confirm|x)\]", re.I)
# Claims a client must make themselves.
CLAIMS = re.compile(r"\b(ISO|HACCP|GMP|halal|FDA|certified|certificat\w+|accredited|award\w*|licen[sc]ed|guarantee\w*|warranty|patented|market leader|leading|no\.? ?1|number one|#1|world-class|best|largest|oldest|most trusted|trusted by|decades|hundreds|thousands|millions|free delivery|free shipping|same[- ]day|next[- ]day|24/7|food[- ]safe|biodegradable|recyclable|compostable|eco[- ]friendly|sustainabl\w+|organic)\b", re.I)

def read(path):
    kind = path.suffix.lower()
    if kind == ".docx":
        with zipfile.ZipFile(path) as z:
            document = parse(z, "word/document.xml")
            return "\n".join("".join(t.text or "" if t.tag == W + "t" else " " for t in p.iter() if t.tag in (W + "t", W + "tab", W + "br")) for p in document.iter(W + "p"))
    if kind == ".xlsx":
        return "\n".join(f"## {name}\n" + "\n".join(f"{n}: " + " | ".join(r) for n, r in rows) for name, _, rows in xlsx(path))
    if kind in (".txt", ".md", ".csv", ".json", ".html"):
        return path.read_text(encoding="utf-8-sig", errors="replace")
    return None

def ticket_text():
    return (ROOT / ".agentic-run/ticket.md").read_text(encoding="utf-8")

def client_files():
    """Files in intake/ that the ticket names, directly or by their folder."""
    ticket, found = ticket_text(), []
    for path in sorted((ROOT / "intake").rglob("*")):
        rel = path.relative_to(ROOT)
        names = [str(rel)] + [f"{p}/" for p in rel.parents if len(p.parts) > 1]
        if path.is_file() and not path.is_symlink() and not path.name.startswith(".") and any(re.search(re.escape(n) + (r"(?![\w./-]*\w)" if n.endswith("/") else r"(?![\w-])"), ticket) for n in names):
            found.append(str(rel))
    return found

def prepare():
    for name in client_files():
        if Path(name).suffix.lower() in (".docx", ".xlsx"):
            out = ROOT / ".agentic-run/client-files" / f"{name}.txt"
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(read(ROOT / name), encoding="utf-8")
            print(out.relative_to(ROOT))

def numbers(text):
    return {n.replace(",", "").rstrip(".") for n in re.findall(r"\d[\d,.]*", text)}

def squash(text):
    return re.sub(r"[\W_]+", " ", text.lower()).strip()

def check(plan, texts, unreadable):
    errors, warnings = [], []
    everything = "\n".join(texts.values())
    facts, words = numbers(everything), squash(everything)
    digits = re.sub(r"\D", "", everything)
    urls = [p.get("url", "") for p in plan["pages"]]
    if len(set(urls)) != len(urls):
        errors.append("two pages have the same url")
    for page in plan["pages"]:
        name = page["name"]
        if not re.fullmatch(r"/[a-z0-9/-]*", page.get("url", "")):
            errors.append(f'{name}: url "{page.get("url")}" must be lower case and start with /')
        seo = page.get("seo", {})
        for key, limit in (("title", 60), ("description", 160)):
            if not seo.get(key):
                errors.append(f"{name}: seo {key} is missing")
            elif len(seo[key]) > limit:
                warnings.append(f"{name}: seo {key} has {len(seo[key])} characters, over {limit}")
        rows = [(f'{name}, {s["name"]}, {r.get("label")}', r) for s in page["sections"] for r in s["rows"]]
        h1 = sum(r.get("label") == "H1" for _, r in rows)
        if h1 != 1:
            errors.append(f"{name}: {h1} H1 rows, there must be one")
        rows.append((f"{name}, SEO", {"label": "SEO", "status": "Draft", "cells": [seo.get("title", ""), seo.get("description", "")]}))
        for where, r in rows:
            cells, status = r.get("cells") or [], r.get("status")
            text = " ".join(cells)
            if not r.get("label") or not 1 <= len(cells) <= 4 or not all(isinstance(c, str) for c in cells):
                errors.append(f"{where}: needs a label and one to four text cells")
                continue
            if status not in STATUSES:
                errors.append(f'{where}: status "{status}" is not one of {", ".join(STATUSES)}')
            if CONFIRM.search(text) and status != "To confirm" and where != f"{name}, SEO":
                errors.append(f'{where}: has [to confirm], so the status must be "To confirm"')
            if CONFIRM.search(r.get("note", "") + r.get("sectionLink", "")) and status != "To confirm":
                errors.append(f'{where}: the note or link has [to confirm], so the status must be "To confirm"')
            if r["label"] in ("Button", "Link"):
                for cell in cells:
                    if cell and not re.search(r"\((/|#|tel:|mailto:|https?:)[^)]*\)|\[to confirm\]", cell, re.I):
                        errors.append(f'{where}: "{cell}" needs its target, such as "Get a quote (#contact)"')
            if status == "To confirm" and not CONFIRM.search(text + r.get("note", "") + r.get("sectionLink", "")):
                errors.append(f"{where}: mark the missing part with [to confirm]")
            if status == "Layout" and r["label"].lower() not in LAYOUT_LABELS:
                errors.append(f'{where}: "Layout" is only for rows without copy')
            sources = [s.strip() for s in r.get("source", "").split(",") if s.strip()]
            unknown = [s for s in sources if s not in texts and s not in unreadable]
            if unknown:
                errors.append(f'{where}: source {", ".join(unknown)} is not in "sources"')
            if status == "Client" and not sources:
                errors.append(f"{where}: Client rows need a source")
            by_eye = [s for s in sources if s in unreadable]
            for cell in cells:
                visible = re.sub(r"\((/|#|tel:|mailto:|https?:)[^)]*\)", "", cell) if r["label"] not in ("Step",) else ""
                missing = sorted(n for n in numbers(visible) if n not in facts and not (len(re.sub(r"\D", "", visible)) >= 7 and re.sub(r"\D", "", visible) in digits))
                claims = sorted({m.group(0) for m in CLAIMS.finditer(visible) if squash(m.group(0)) not in words})
                missing += [e for e in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", cell) if e.lower() not in everything.lower()]
                for item in missing + claims:
                    message = f'{where}: "{item}" is not in the client\'s material'
                    (warnings if by_eye else errors).append(message + (f"; check {', '.join(by_eye)} by eye" if by_eye else ""))
                for target in re.findall(r"\((/[^)#\s]*)", cell):
                    if target.rstrip("/") not in [u.rstrip("/") for u in urls]:
                        errors.append(f"{where}: links to {target}, which is not a page in this plan")
    confirm = any(r.get("status") == "To confirm" for p in plan["pages"] for s in p["sections"] for r in s["rows"])
    if confirm and not plan.get("questions"):
        errors.append("there are items to confirm but no questions")
    return errors, warnings

def col(i):
    return "ABCDEFGHIJKLM"[i]

STYLES = '''<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3A4D"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3E8EC"/></patternFill></fill></fills>
<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="5"><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="2" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf fontId="1" fillId="3" applyFont="1" applyFill="1"/><xf fontId="3" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>
<dxfs count="3"><dxf><fill><patternFill><bgColor rgb="FFFFF2CC"/></patternFill></fill></dxf><dxf><fill><patternFill><bgColor rgb="FFF8CBAD"/></patternFill></fill></dxf><dxf><fill><patternFill><bgColor rgb="FFD9EAD3"/></patternFill></fill></dxf></dxfs></styleSheet>'''

def sheet_xml(rows, widths, statuses):
    out = []
    for n, (style, cells) in enumerate(rows, 1):
        # Everything is stored as text, so no cell can run as a formula.
        out.append(f'<row r="{n}">' + "".join(f'<c r="{col(i)}{n}" s="{s}" t="inlineStr"><is><t xml:space="preserve">{escape(re.sub(r"[^\t\n\x20-\ud7ff\ue000-\ufffd\U00010000-\U0010ffff]", "", v))}</t></is></c>'
                   for i, v in sorted(cells.items()) for s in [style if style in (2, 3) else 1 if i == 0 else 4 if i > 9 else 0]) + "</row>")
    last, extra = len(rows), ""
    if statuses:
        rules = "".join(f'<cfRule type="expression" dxfId="{d}" priority="{d + 1}"><formula>$L2="{s}"</formula></cfRule>' for d, s in enumerate(("Draft", "To confirm", "Approved")))
        extra = (f'<conditionalFormatting sqref="A2:M{last}">{rules}</conditionalFormatting>'
                 f'<dataValidations count="1"><dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="L2:L{last}"><formula1>"Client,Draft,To confirm,Layout,Approved"</formula1></dataValidation></dataValidations>')
    cols = "".join(f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>' for i, w in enumerate(widths, 1))
    return ('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
            f"<cols>{cols}</cols><sheetData>{''.join(out)}</sheetData>{extra}</worksheet>")

def page_rows(page):
    seo = page["seo"]
    rows = [(2, {0: "PAGE SEO", 1: page["name"], 9: "Section link", 10: "Behaviour and notes", 11: "Status", 12: "Source"}),
            (0, {0: "URL", 1: page["url"], 11: "Layout"}),
            (0, {0: "Meta Title", 1: seo["title"], 10: f'{len(seo["title"])} characters', 11: "Draft"}),
            (0, {0: "Meta Description", 1: seo["description"], 10: f'{len(seo["description"])} characters', 11: "Draft"}),
            (0, {0: "Primary Keyword", 1: seo.get("primaryKeyword", ""), 10: "Suggestion. Check search volume", 11: "Draft"}),
            (0, {0: "Secondary Keywords", 1: ", ".join(seo.get("secondaryKeywords", [])), 10: "Suggestions. Check search volume", 11: "Draft"}),
            (3, {4: "Website flow"})]
    for i, section in enumerate(page["sections"]):
        if i:
            rows.append((3, {4: "Section Break"}))
        for j, r in enumerate(section["rows"]):
            cells = {0: r["label"], **{1 + 2 * k: c for k, c in enumerate(r["cells"])}, 11: r["status"]}
            notes = " | ".join(x for x in ([f'Section: {section["name"]}'] if j == 0 else []) + [r.get("note", "")] if x)
            for k, v in ((9, r.get("sectionLink")), (10, notes), (12, r.get("source"))):
                if v:
                    cells[k] = v
            rows.append((0, cells))
    return rows

def build(ticket):
    if not re.fullmatch(r"[1-9]\d{0,9}", ticket):
        sys.exit("Give the ticket number.")
    folder = ROOT / f"specs/{ticket}/planning"
    plan = json.loads((folder / "plan.json").read_text(encoding="utf-8"))
    texts, unreadable = {"ticket": ticket_text()}, []
    unread = [f for f in client_files() if f not in plan.get("sources", [])]
    if unread:
        sys.exit(f"FAIL read these client files and add them to sources: {', '.join(unread)}")
    for name in plan.get("sources", []):
        if name == "ticket":
            continue
        path = (ROOT / name).resolve()
        if not any(path.is_relative_to((ROOT / d).resolve()) for d in ("intake", f"specs/{ticket}/planning/old-site")) or not path.is_file():
            sys.exit(f"FAIL source {name} must be a file in intake/ or the old-site folder")
        text = read(path)
        if text is None:
            unreadable.append(name)
        else:
            texts[name] = text
    errors, warnings = check(plan, texts, unreadable)
    for w in warnings:
        print("WARN", w)
    for e in errors:
        print("FAIL", e)
    if errors:
        sys.exit(f"{len(errors)} problems. No sheet was written.")
    pages = [(p, page_rows(p)) for p in plan["pages"]]
    count = lambda rows, s: sum(c.get(11) == s for _, c in rows)
    tabs = [("Overview", [(2, {0: "Page", 1: "URL", 2: "Purpose", 3: "Draft rows", 4: "To confirm"})] + [(0, {0: p["name"], 1: p["url"], 2: p.get("purpose", ""), 3: str(count(r, "Draft")), 4: str(count(r, "To confirm"))}) for p, r in pages]
             + [(0, {0: ""}), (0, {0: "How to review", 1: "Yellow rows are drafts written for you. Orange rows need a fact from you. Edit the text, then change Status to Approved. Nothing is built from a yellow or orange row."})], [22, 60, 60, 12, 12], False)]
    tabs += [(p["name"], r, [22, 34, 4, 34, 16, 34, 4, 34, 4, 26, 44, 13, 26], True) for p, r in pages]
    tabs.append(("Questions", [(2, {0: "Where", 1: "What we found", 2: "What we need", 3: "Blocks", 4: "Your answer"})] + [(0, {0: q["where"], 1: q["found"], 2: q["need"], 3: q["blocks"], 4: ""}) for q in plan.get("questions", [])], [26, 50, 50, 10, 50], False))
    names = []
    for name, *_ in tabs:
        base = re.sub(r"[\[\]:*?/\\']", " ", name).strip()[:28] or "Page"
        names.append(base if base.lower() not in [n.lower() for n in names] else f"{base} {len(names)}")
    out = folder / "architecture-sheet.xlsx"
    rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + "".join(f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for i in range(1, len(tabs) + 1)) + "</Types>")
        z.writestr("_rels/.rels", f'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="{rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>')
        z.writestr("xl/workbook.xml", f'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="{rel}"><sheets>' + "".join(f'<sheet name="{escape(n, {chr(34): "&quot;"})}" sheetId="{i}" r:id="rId{i}"/>' for i, n in enumerate(names, 1)) + "</sheets></workbook>")
        z.writestr("xl/_rels/workbook.xml.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + "".join(f'<Relationship Id="rId{i}" Type="{rel}/worksheet" Target="worksheets/sheet{i}.xml"/>' for i in range(1, len(tabs) + 1)) + f'<Relationship Id="rId{len(tabs) + 1}" Type="{rel}/styles" Target="styles.xml"/></Relationships>')
        z.writestr("xl/styles.xml", STYLES)
        for i, (_, rows, widths, statuses) in enumerate(tabs, 1):
            z.writestr(f"xl/worksheets/sheet{i}.xml", sheet_xml(rows, widths, statuses))
    print(f"{out.relative_to(ROOT)}: {len(pages)} pages, {sum(count(r, 'Draft') for _, r in pages)} draft rows, {sum(count(r, 'To confirm') for _, r in pages)} rows to confirm, {len(plan.get('questions', []))} questions.")

if sys.argv[1:] == ["prepare"]:
    prepare()
elif len(sys.argv) == 3 and sys.argv[1] == "build":
    build(sys.argv[2])
else:
    sys.exit(__doc__)
