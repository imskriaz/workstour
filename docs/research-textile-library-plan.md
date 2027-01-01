# Works Tour internal textile library plan

Updated 1 January 2027. This plan turns the supplied LMS directory and the researched factory sources into a complete internal Library. The visitor-facing site keeps its tools, formulas, products and documents inside Works Tour. External URLs are source records for research and evidence, not navigation targets in the public toolkit.

## Goal

Build one shared, searchable library for the full textile and garment chain. Each record must connect its process, lesson, formula, product or equipment variants, people, floor inventory, operating steps, source evidence and browser route. Bangladesh factory references lead the comparison. Named international manufacturer or standards references fill a documented gap. A missing installation measurement stays unverified.

## Supplied directory coverage

The supplied `docs/textile-garment-engineering-lms-master-directory.md` is the curriculum blueprint. It defines six library pillars and the Make–See–Remake loop.

| Module | Internal records to complete | 3D and evidence focus |
| --- | --- | --- |
| 00 Foundations | fibre, yarn, fabric, garment, safety vocabulary, roles | orientation, reception, safety induction, material route |
| 01 Spinning | opening, blow room, carding, drawing, combing, roving, ring, rotor, winding, testing | machine internals, sliver/yarn flow, operator reach, waste route |
| 02 Fabric | warping, sizing, weaving, knitting, nonwovens, inspection | loom/knit geometry, beam and roll handling, aisle and service clearance |
| 03 Wet processing | pretreatment, dyeing, printing, finishing, recipes, ETP | vessels, pumps, dosing, liquor/material flow, chemical handling |
| 04 Garment | CAD, marker, spreading, cutting, sewing, pressing, washing, packing | operator stations, line balance, WIP handoff, quality gates |
| 05 PPC and supply chain | order, BOM, planning, stores, dispatch, traceability | records, racks, forklifts/carts, material and document handoff |
| 06 IE and lean | SMV, capacity, OEE, takt, line balance, ergonomics, Kaizen | work study, safe reach, travel distance, visual controls |
| 07 Testing and sustainability | fibre/yarn/fabric/garment tests, standards, chemical and energy records | lab equipment, samples, calibration, waste and compliance records |
| 08 Reference library | manuals, standards, source notes, glossary, worked examples | citation trail and revision history |

## Source hierarchy

1. **Bangladesh factory or Bangladesh supplier evidence**. Use a named factory profile, machine supplier, installation page, drawing, photograph or process description. Examples include Monno Fabrics, Hossain Dyeing, Momin Textile Mills, Chorka Textile, NTTML, Dysin, Spark Tex, Universal Textile Machinery and Spintex.
2. **Bangladesh safety and compliance bodies**. Use RMG Sustainability Council and the Bangladesh programme of the International Accord for structural, electrical, fire, life-safety and boiler requirements.
3. **Manufacturer manuals and product pages**. Use a named model to support form, controls, dimensions, capacity and maintenance. It does not prove the Works Tour installation.
4. **International standards and technical guidance**. Use ILO, ISO, AATCC, OECD and UNIDO for process, testing, safety and sustainability context.
5. **Secondary explainers**. Use only for terminology or a gap, with the primary source listed beside it.

## Researched source register

| Source | Use in Works Tour | Target records |
| --- | --- | --- |
| [RSC Bangladesh](https://rsc-bd.org/about-us/) | structural, electrical, fire, life-safety, boiler and safety committee evidence | reception, security gate, floor guard, safety lessons, factory acceptance |
| [International Accord Bangladesh](https://internationalaccord.org/countries/bangladesh/) | Bangladesh safety programme and worker rights context | safety modules, inspection checklist, remediation records |
| [ILO textile and garment OSH code](https://www.ilo.org/sector/Resources/codes-of-practice-and-guidelines/WCMS_828429/lang--en/index.htm) | hazard, machine, chemical, ergonomic and building safety content | Module 00 and Module 07 lessons, object safety tabs |
| [Monno Fabrics](https://monno-group.com/our-businesses/monno-fabrics/) | integrated spinning, knitting, dyeing, printing, finishing and garment-washing sequence | Modules 01–04 process routes and machinery families |
| [Hossain Dyeing spinning and weaving](https://www.hossaindyeing.com/spinning-weaving/) | Bangladesh spinning capacity, spindle/rotor context and weaving operations | spinning and weaving capacity examples, layout checks |
| [Momin woven dyeing and finishing](https://www.momingroupbd.com/our-units/woven-dyeing-finishing) | pretreatment, CPB, thermosol, jigger, dosing, washing and finishing sequence | Module 03 machines, process and recipe links |
| [Chorka Textile](https://www.chorkatextile.com/strength-details/6) | Bangladesh dyeing and finishing machinery families and capacity | dyeing, finishing and factory comparison records |
| [NTTML features](https://nttml.com/features) | integrated production, ETP, weaving, dyeing, stitching, embroidery and packing context | Modules 02–04 and sustainability records |
| [Dysin machinery](https://dysin.com/about-machinery/) | Bangladesh machinery supply and service context for printing, laboratory and garment washing | product variants, maintenance and service roles |
| [Spark Tex machine solutions](https://www.sparktexbd.com/machine-solutions/) | Bangladesh machine-family catalogue for yarn dyeing, woven dyeing, weaving, jute, printing and garment washing | Products & models alternatives and process links |
| [Universal Textile Machinery](https://www.universaltextilemachinery.com/) | Bangladesh agency coverage for dyeing, printing, weaving, spinning, winding and knitting | product-family variants and supplier notes |
| [Spintex Technology](https://www.asiamachinery.net/supplier/profile.asp?SupID=6791) | Bangladesh installation and after-sales context, Picanol and wet-processing families | loom and wet-processing alternatives |
| [OECD textile finishing flow](https://www.oecd.org/content/dam/oecd/en/publications/reports/2014/09/textile-finishing_g1g4855e/9789264221185-en.pdf) | fibre-to-finished-goods process order and input/output flow | process routes and material handoff diagrams |
| [UNIDO textile energy manual](https://www.unido.org/publications/ot/9657950/pdf) | production stages and energy conservation teaching context | Modules 01–04 and sustainability lessons |
| [ISO 6330](https://www.iso.org/cms/live/live/en/sites/isoorg/contents/data/standard/07/59/75934.html?browse=tc) | domestic washing and drying test procedures | garment and fabric testing records |
| [ISO 15797](https://www.iso.org/standard/65152.html) | industrial laundering test procedures | workwear and finishing lessons |
| [AATCC testing](https://www.aatcc.org/testing/) | textile evaluation methods and quality-control tools | lab equipment, quality lessons and formulas |
| [Textile Exchange Materials Matter](https://textileexchange.org/materials-matter-standard/) | fibre/material traceability, climate, nature, people, animals and governance | Module 07 sustainability and material records |
| [Textile Exchange materials matrix](https://textileexchange.org/about-materials-matrix/) | comparison framework for fibre and raw-material impacts | fibre alternatives and sustainability tools |

## Internal data model

Every record should carry these fields in the shared source of truth.

- `id`, `code`, `title`, `kind`, `module`, `status`
- `summary`, `content`, `steps`, `checks`, `inputs`, `outputs`
- `formulaIds`, `processIds`, `lessonIds`, `objectIds`, `floorIds`
- `products` with `name`, `source`, `sourceUrl`, `match`, `dimensions`, `capacity`, `renderKind`
- `evidence` with `country`, `site`, `date`, `claim`, `source`, `confidence`, `supports`
- `references` with title, publisher, URL, page or section and the supported claim
- `review` with software, responsive, placement, staffing, handoff, factory and 3D gates

The public Library renders the records internally. Source URLs remain folded citations in source and evidence views. Public tool cards, calculator rows and machinery catalogues use Works Tour routes and never open a third-party page.

## Implementation sequence

1. Freeze the source register and map each supplied-directory module to current curriculum, process, lesson, formula and object IDs.
2. Fill the source and evidence records, starting with Bangladesh factory profiles and safety bodies.
3. Build internal calculator records from the existing formula registry. Every calculator gets an equation, units, inputs, worked example, validation and a linked lesson or process.
4. Build the internal machinery catalogue from product variants. Show closest match, alternatives, source basis, measured/design dimensions, and a render option only when a matching model exists.
5. Expand process pages into input, operation, control point, output, handoff, staffing, safety and source sections.
6. Expand lessons into article content, steps, checks, formula links, object links and citations. Keep formulas inside lesson content where they are part of the explanation.
7. Add lab, safety, sustainability, PPC and IE tools as internal pages with saved inputs and reproducible outputs.
8. Run shared-data checks so Status, Library, tree, product pages and viewer use the same records.
9. Audit desktop, portrait and landscape layouts, direct links, filters, empty states, keyboard, tap and drag behavior.
10. Re-run software, measured placement, staffing, factory and 3D gates. Keep the record Unverified when any evidence is missing.

## Completion criteria

- Every supplied-directory module has linked curriculum, lessons, processes, formulas, products, roles and references.
- Every process has a real input/output order and a named handoff.
- Every lesson has substantial article content, checks, source citations and linked records.
- Every calculator is internal and usable. Unsupported calculations are marked as planned, never presented as completed.
- Every known product/configuration variant is listed with closest or alternative status.
- Every public link resolves to a Works Tour route or a deliberately folded citation.
- No placeholder model is shown as installed, and no software review closes a factory or measured gate.
- The release passes `npm run check`, browser audits at 1152×720, 390×844 and 844×390, and live Status verification.

## Current gaps to keep open

- Measured installation drawings and observed factory placement are still required for most objects.
- Production is returning HTTP 502 and the deployment pipeline must be repaired before a live release can be signed off.
- Some source pages describe a machine family or factory capability without proving the exact Works Tour installation, count or dimensions. Those records remain reference-level.
