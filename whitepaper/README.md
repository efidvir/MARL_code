# UNITY-6G White Paper — The AI-Native Agentic Framework (LaTeX)

The white paper of the UNITY-6G AI-native agentic framework, edition of December 2026. It presents the
concepts, obligations and their reasons; formats, interfaces and software belong to the companion
implementation specification.

## What this edition is built from

| Source | Date | Used for |
| --- | --- | --- |
| Framework specification, version 8 | 17 Nov 2026 | Chapters 1, 3–12 and 14, as the body |
| Consolidated framework sections of the deliverable (AI-native approach, framework, use cases) | 19 Nov 2026 | Chapter 2, Chapter 13, the drawings, and wording that is newer than version 8 |
| The owner's decisions: global agents in their owning AI/ML domain (8 Nov), the division of traffic between the bus, the bindings and the Data Continuum (15–17 Nov), the final review of conflicts, integration, evaluation, use cases and realization (22 Nov) | Nov 2026 | Edits across the chapters |
| Decisions recorded while realizing the framework (implementation specification 4.0 and its decision log) | to 22 Dec 2026 | Concept-level refinements, Chapter 15 |

The document wording rules apply throughout: positive, direct statements; responsibilities named by function;
no contributor or contributed algorithm named; KPIs named in words; requirements written as sentences; the
terms UNITY-6G, contributor, binding, delegation and owning AI/ML domain.

## Open in Overleaf

Upload `unity6g-whitepaper-overleaf.zip` (New Project → Upload Project), keep the compiler on **pdfLaTeX**
(the default), and compile `main.tex`. XeLaTeX and LuaLaTeX also work.

## Layout

| Path | Content |
| --- | --- |
| `main.tex` | Cover, front matter and the chapter list |
| `unity6g-whitepaper.sty` | All styling: fonts, colours, headings, requirement cards, tables |
| `frontmatter/abstract.tex` | Abstract, key points, edition note and reading guide |
| `source/*.md` | The chapters as pandoc Markdown: the text to edit |
| `sections/*.tex` | The chapters as LaTeX, generated from `source/` |
| `figures/*.pdf`, `figures/svg/` | The drawings as vector PDF, with their SVG sources |
| `figures/budget.tex` | The loop-budget drawing, in TikZ |
| `tools/build.py`, `tools/whitepaper.lua` | The converter from `source/` to `sections/` |
| `CHANGES.md` | What changed in this edition, the decisions it follows, and the points left to the owner |

## Editing and rebuilding

Edit the Markdown in `source/` and regenerate the LaTeX (pandoc 3.1 or later):

```
python3 -I tools/build.py
pdflatex main.tex && pdflatex main.tex
```

Conventions in the Markdown:

* Headings carry identifiers (`# Lifecycle {#sec:lc}`); `@sec:lc`, `@fig:arch` and `@tbl:costclasses`
  become "Chapter 10", "Figure 1.1" and "Table 14.1".
* A file whose first line is `<!-- fw8 -->` keeps the plain "Chapter N" references of the framework
  specification, version 8; the build turns each into a reference to that chapter, wherever it now stands.
* Each "Requirements" section states requirements as `**Name.** sentence` bullets under a bold group title;
  each group becomes a requirement card.
* Figures are `![Caption](any.png){#fig:id}`; `tools/build.py` maps each identifier to its drawing.

Edits made directly in `sections/*.tex` (for example in Overleaf) are overwritten by the next build: carry
them back to `source/` first.
