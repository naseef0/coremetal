#!/usr/bin/env python3
"""Turns an .xlsx or .csv file into one CSV per tab, keeping original row numbers, and saves the original beside the folder. No packages needed.
python3 .agentic/scripts/sheet_to_rows.py <file> --out <folder>"""
import argparse, csv, re, shutil, sys, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

M = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"

def parse(z, name):
    if z.getinfo(name).file_size > 100_000_000:
        sys.exit("The file is too large.")
    data = z.read(name)
    # Other encodings could hide a DOCTYPE from this check.
    try:
        data.decode("utf-8")
    except UnicodeDecodeError:
        sys.exit("The file is not UTF-8.")
    if b"\0" in data or re.search(rb"encoding=[\"'](?!utf-8|us-ascii)", data[:200], re.I) or b"<!DOCTYPE" in data or b"<!ENTITY" in data:
        sys.exit("The file contains unsafe XML.")
    return ET.fromstring(data)

def column(ref):
    n = 0
    for ch in re.match(r"[A-Z]+", ref).group():
        n = n * 26 + ord(ch) - 64
    return n - 1

def text(node):
    # Skips phonetic hints (rPh), which are not cell text.
    return "".join(t.text or "" for part in node for t in ([part] if part.tag == M + "t" else part.findall(M + "t") if part.tag == M + "r" else []))

def xlsx(path):
    with zipfile.ZipFile(path) as z:
        shared = [text(s) for s in parse(z, "xl/sharedStrings.xml")] if "xl/sharedStrings.xml" in z.namelist() else []
        rels = {r.get("Id"): r.get("Target") for r in parse(z, "xl/_rels/workbook.xml.rels")}
        for sheet in parse(z, "xl/workbook.xml").iter(M + "sheet"):
            target = rels[sheet.get(R + "id")].lstrip("/")
            root = parse(z, target if target.startswith("xl/") else "xl/" + target)
            links = {}
            relname = re.sub(r"([^/]+)$", r"_rels/\1.rels", target if target.startswith("xl/") else "xl/" + target)
            if relname in z.namelist():
                targets = {r.get("Id"): r.get("Target") for r in parse(z, relname)}
                links = {h.get("ref"): targets.get(h.get(R + "id"), "") for h in root.iter(M + "hyperlink")}
            rows, last = [], 0
            for row in root.iter(M + "row"):
                last = int(row.get("r") or last + 1)
                cells = {}
                for i, c in enumerate(row.findall(M + "c")):
                    ref, kind, v = c.get("r"), c.get("t"), c.find(M + "v")
                    if kind == "inlineStr":
                        value = text(next(c.iter(M + "is"), []))
                    elif v is None:
                        value = ""
                    else:
                        value = shared[int(v.text)] if kind == "s" else v.text or ""
                    if links.get(ref):
                        value = f"{value} <{links[ref]}>"
                    cells[column(ref) if ref else i] = value
                if any(v.strip() for v in cells.values()):
                    rows.append((last, [cells.get(i, "") for i in range(max(cells) + 1)]))
            yield sheet.get("name"), sheet.get("state", "visible"), rows

def main():
    p = argparse.ArgumentParser()
    p.add_argument("file", type=Path)
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    # Only the client's files, and only into a ticket's own folder.
    root = Path.cwd().resolve()
    if not any(a.file.resolve().is_relative_to(root / d) for d in ("intake", "specs")):
        sys.exit("The file must be in intake/ or specs/.")
    parts = a.out.resolve().relative_to(root).parts if a.out.resolve().is_relative_to(root) else ()
    if len(parts) < 3 or parts[0] != "specs" or not parts[1].isdigit():
        sys.exit("--out must be a folder inside specs/<ticket>/.")
    if a.file.suffix.lower() == ".xlsx":
        tabs = xlsx(a.file)
    elif a.file.suffix.lower() == ".csv":
        with a.file.open(newline="", encoding="utf-8-sig") as f:
            tabs = [(a.file.stem, "visible", [(i, r) for i, r in enumerate(csv.reader(f), 1) if any(c.strip() for c in r)])]
    else:
        sys.exit("Use .xlsx or .csv. Export Google Sheets or older Excel files first.")
    a.out.mkdir(parents=True, exist_ok=True)
    original = a.out.parent / a.file.name
    if original.resolve() != a.file.resolve():
        if original.exists() and original.read_bytes() != a.file.read_bytes():
            sys.exit(f"{original} is another file already. Nothing was changed.")
        shutil.copyfile(a.file, original)
    for n, (name, state, rows) in enumerate(tabs, 1):
        out = a.out / f"{n:02d}-{re.sub(r'[^A-Za-z0-9]+', '-', name).strip('-') or 'tab'}.csv"
        with out.open("w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["source_row"] + [f"col_{i + 1}" for i in range(max((len(r) for _, r in rows), default=0))])
            w.writerows([i, *r] for i, r in rows)
        print(f"{out}: {len(rows)} rows with content{'' if state == 'visible' else f' (tab is {state})'}")

if __name__ == "__main__":
    main()
