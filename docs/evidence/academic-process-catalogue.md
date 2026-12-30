# Academic process catalogue

## Scope

The Library keeps the registered process graph as the operational record. It supplies the installed floor order, route direction, connected flows and object links. The academic catalogue is a separate set of reusable lessons so the same operation is explained once rather than repeated as generic prose on every route.

The current catalogue has 30 lessons across fibre preparation, staple and alternative spinning, man-made fibre, jute, wool, silk, recycling, weaving, warp preparation, knitting, nonwovens, dyeing, printing, finishing, wet processing and apparel production. Each lesson records its inputs, outputs, four or more working steps, checks and at least one external reference. References include Bangladesh Technical Education Board, Bangladesh University of Textiles, BGMEA, Fair Wear, CottonWorks, ASTM, ISO and IIT Delhi NPTEL sources.

## Linking rule

An academic lesson links to a registered floor only when its anchored named match equals a floor section, machine or object section. An unmatched lesson remains available in the catalogue without being presented as installed evidence. A process page collects the lesson IDs from its origin and destination floors, so a route can show the relevant academic tab without manufacturing a new process or claiming that a textbook replaces the register.

## Visitor surface

The Library home has a compact **Lessons** catalogue grouped by category. Each lesson has its own `/library/lesson/:id` page with **Overview**, **Steps**, **Sources**, **Content** and **History** tabs, plus links to registered floors and process routes. Each process page has **Academic**, **Formula**, **Objects & links**, **Content** and **History** tabs. Formula shows the registered checks and labels them as recipe or design guidance. Objects & links exposes the actual origin and destination object links plus upstream and downstream process records.

## Checks and open gate

`tests/process-content.test.js` verifies all 960 registered routes retain route content and that the academic set is independent, source-linked and exact-match based. The local API returned 960 processes and 30 lessons after the build. The detector object slice passed its focused software tests. The built `library-academy` browser audit passed the Lessons and Process filters, shared cards, per-lesson tabs and process academic tabs. Physical Bangladesh measurements, installation counts, placement and the 1152×720, 390×844 and 844×390 pixel comparison remain open under the real-world and pixel-perfect gates.


