"""Build the local e-Caraka index from the CC0 mula TEI and chapter directories."""
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

BASE = "https://sushrutaproject.github.io/eTexts/eCaraka/"
ROOT = Path(__file__).resolve().parents[1]
sections = "sutrasthanam nidanasthanam vimanasthanam sarirasthanam indriyasthanam cikitsasthanam kalpasthanam siddhisthanam".split()


def read(name, path):
    if len(sys.argv) > 1:
        return (Path(sys.argv[1]) / name).read_bytes()
    with urllib.request.urlopen(BASE + path, timeout=30) as response:
        return response.read()


def clean(element):
    return " ".join("".join(element.itertext()).split())


root = ET.fromstring(read("mula.xml", "assets/tei/carakasamhita-mula.xml"))
# Exclude editorial notes, preserving text after each note.
for note in root.findall(".//{*}note"):
    tail = note.tail
    note.clear()
    note.tail = tail

chapters = []
for section in root.findall(".//{*}div[@type='sthana']"):
    number = int(section.get("n"))
    slug = sections[number - 1]
    directory = read(slug, slug + "/").decode()
    paths = set(re.findall('href="/eTexts/eCaraka/' + slug + '/([^"/]+)/"', directory))
    for chapter in section.findall("{*}div"):
        n = int(chapter.get("n"))
        for part in chapter.findall("{*}div") or [chapter]:
            prefix = f"{n:02d}-"
            key = f"{number}.{n}"
            if part is not chapter:
                prefix += part.get("n") + "-"
                key += "." + part.get("n")
            path, = [x for x in paths if x.startswith(prefix)]
            units = []
            for block in part.findall("{*}ab"):
                # Keep unnumbered material, including half-verses, without assigning guessed numbers.
                if (block.text or "").strip():
                    units.append([None, " ".join(block.text.split())])
                for child in block:
                    if clean(child):
                        units.append([child.get("n") if child.tag.endswith("}seg") else None, clean(child)])
                    if (child.tail or "").strip():
                        units.append([None, " ".join(child.tail.split())])
            assert units, key
            chapters.append(dict(key=key, title=clean(part.find("{*}head")), url=BASE+slug+"/"+path+"/", units=units))

assert len({tuple(x["key"].split(".")[:2]) for x in chapters}) == 120
assert sum(bool(n) for x in chapters for n, _ in x["units"]) == len(root.findall(".//{*}seg"))
out = ROOT / "data" / "charaka.json"
out.write_text(json.dumps(chapters, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
print(len(chapters), "chapter and quarter links,", sum(len(x["units"]) for x in chapters), "entries")
