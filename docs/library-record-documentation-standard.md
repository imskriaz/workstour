# Works Tour record documentation standard

This document is the content contract for the internal Library. It applies to every current and future record. A page is unfinished when one required section is missing, a link is stale, a source does not support the claim, or a design value is shown as an installed fact.

## Universal article shape

Every page starts with a plain-language definition, then shows the record code, type, campus or module, status, one-sentence purpose, key figures, related records, and source citations. The body is a compact wiki article with headings, tables and ordered steps. Each page ends with sources, revision date, open questions and the acceptance state.

Required universal fields are `id`, `code`, `title`, `kind`, `status`, `summary`, `content`, `sourceIds`, `relatedIds`, `revision`, `owner`, and `openGaps`.

## Object and product documentation

Every machine, equipment item, record, role and visitor-facing fixture needs these sections.

1. **About**. What it is, where it is used, what it receives, and what it produces or records.
2. **Role in the route**. Upstream input, downstream output, operator, supervisor, quality check and handoff.
3. **Construction and parts**. Frame, guards, drive, controls, sensors, vessels, rollers, tables, access doors and service points. Separate confirmed parts from design geometry.
4. **Operation**. Start-up, normal cycle, material path, stop, reset, isolation and safe opening. State what mouse, touch and keyboard actions do in the visitor scene.
5. **Parameters**. Capacity, speed, pressure, temperature, width, count, power, utilities and tolerances. Every number includes unit, source and whether it is measured, manufacturer, design or unknown.
6. **Placement**. Count, coordinates or bay, orientation, operator reach, service clearance, material lane, escape route, door and lift relationship.
7. **People and handoff**. Working headcount, role names, supervision, access permission, incoming material, outgoing material and record ownership.
8. **Variants**. All known named configurations. Mark one `closest`, the rest `alternative`, and expose a render option only when a matching asset exists.
9. **Inspection**. Software, responsive, source comparison, dimensions, placement, staffing, handoff, factory and 3D gates. Keep the page Unverified when any required evidence is open.
10. **Sources and gaps**. Folded citations with publisher, page or section, URL, date checked, supported claim and unresolved conflict.

## Process documentation

Every process route has a route card and a full article.

- Purpose, scope, department and route code.
- Inputs with material state, quantity or batch basis, source and predecessor.
- Ordered operations with machine, operator, control point, safety point and expected duration.
- Quality gates with sampling, test method, acceptance rule and record.
- Outputs with state, quantity, destination and handoff owner.
- Waste, rework, by-product, utilities, chemical and ETP path.
- Alternative routes and when they are selected.
- Linked floors, objects, people, lessons and formulas.
- Bangladesh-first factory evidence and international comparison.
- Browser route and a no-broken-link check.

## Lesson and chapter documentation

Every lesson is an article, not a short label.

- Learning outcome and prerequisite knowledge.
- Factory context and why the topic matters.
- A detailed explanation of the mechanism or production decision.
- Ordered Make, See and Remake activities.
- Worked example with named inputs, units and result.
- Formula links embedded in the explanation, with assumptions and limits.
- Defect or fault examples and corrective action.
- Safety, quality, sustainability and role responsibilities.
- Checks, reflection questions and a practical evidence task.
- Linked process, floor, object, product variant and source records.
- A source list where each citation supports a specific paragraph or table.

## Formula and calculator documentation

Every formula page includes name, code, expression, variable table, units, assumptions, valid range, dimensional check, worked example, rounding rule, edge cases, interpretation, linked lessons and linked processes. An interactive calculator must validate blank, zero, negative, boundary and unit-mismatch inputs and show the same worked result as the article. A formula without a calculator remains a documented equation and is never represented as an interactive tool.

## Tool and workbench documentation

Every internal tool has a purpose, input contract, output contract, calculation notes, validation rules, example case, export format, linked formulas, linked lessons, source basis and limitations. The public toolkit uses internal Works Tour routes. Source URLs are folded citations only. Tool cards do not open a third-party page.

Current workbench records are Fabric Engineering Advisor, Garment Costing & BOM Sheet, Dyeing Recipe & Liquor Lab, Spinning Waste Cascade, Carbon/Water/Energy Estimator, Textile Fault Diagnostics Finder and the Works Tour AI assistants. Each must keep its calculation logic, examples and limitations beside the UI implementation.

## Role and staffing documentation

Every role page states title, department, shift or duty, authority, training, PPE, workstation, supervisor, handoffs, headcount basis, access boundaries, emergency duty and conversation response. A role model never changes machine state or floor access through conversation.

## Floor, building and campus documentation

Every place page includes purpose, access, receiving and dispatch points, sections, machine and equipment counts, roles, records, material order, alternative/service/sample flows, utilities, safety equipment, escape paths, reception and security controls. Each floor has a guard post and each campus gate has reception plus security intake. Floor and campus claims require named register evidence.

## Source and evidence documentation

A source record contains publisher, title, URL, country, source type, publication or access date, page or section, supported claim, extracted figures, confidence, conflict notes and reviewer. Evidence records distinguish factory observation, installation drawing, manufacturer specification, Bangladesh supplier or international reference. A product source can support form or dimensions, but cannot prove local count, placement or staffing.

## Acceptance record

Use one shared review object for Status and Library.

| Gate | Required evidence |
| --- | --- |
| Software | correct route, shared data, controls and state transitions |
| Source match | named source, closest-match decision, silhouette, parts, materials, flow and proportions |
| Responsive | 1152×720, 390×844 and 844×390 with readable labels and 44px targets |
| Dimensions | measured drawing or observed measurement, with units and uncertainty |
| Placement | count, bay, orientation, reach, service space, material lane and escape path |
| Staffing | working headcount, supervision, access and handoff in process order |
| Factory | Bangladesh-first presence and real-world comparison, then international gap fill |
| 3D | calibrated model, camera bounds, run, isolate, X-ray and separate/join behavior |
| Motion | documented material/mechanism order, stop, reset and interlock |

A browser audit only closes the tested interaction or layout. It never closes source matching, factory acceptance or measured 3D.

## Link rules

- Internal record links use `/library/...`, `/products`, `/docs` or `/status`.
- Product selection uses `/library/object/<id>?model=<modelId>`.
- Source citations remain visible inside the source or evidence fold and never become a public tool-card destination.
- Every relation is bidirectional where appropriate. A process links to its lessons and objects, and those records link back to the process.
- Link checks must cover direct navigation, encoded IDs, missing records, empty states and back navigation.

## Documentation completion test

A record is documented only when a validator can enumerate every required field, resolve every internal link, find at least one supporting source for each factual claim, distinguish measured from design values, and list every open gap. This contract is used by the next content and browser-audit slices.
