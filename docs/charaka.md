# Charaka Samhita study chat

The source is the [Suśruta Project e-Caraka](https://sushrutaproject.github.io/eTexts/eCaraka/) [base text in TEI](https://sushrutaproject.github.io/eTexts/eCaraka/assets/tei/carakasamhita-mula.xml), dated 23 September 2026. NIIMH, CCRAS digitized and transliterated the text. The Suśruta Project produced the web and TEI edition and marks the XML [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

The local index covers eight sections and 120 chapters. The first two Cikitsā chapters have four separately linked quarters each. All 9,685 numbered units are indexed. Unnumbered text stays unnumbered. Editorial notes and commentary are excluded. Rebuild from the repository root with Python 3 using `python3 server/scripts/import-charaka.py`.

Ask “What are the three doshas?” or “Explain CS 1.1.57”. Numbers mean section, chapter and textual unit. Include a quarter for subdivided chapters, e.g. CS 6.1.3.1. Links point to the reading edition, where commentary is also displayed.

Common questions use hand-selected passage references. Other topics use Gemini to suggest Sanskrit search stems for a local text search. The model receives selected passages and returns an explanation and passage IDs. The server checks the IDs and constructs the links. Only an excerpt of long passages is sent. Explanations are generated interpretations and may miss relevant passages or mistranslate them. The citation check verifies source identity, not the interpretation. Historical descriptions are unsuitable for diagnosis, dosing or treatment. Medical profile review remains separate.
