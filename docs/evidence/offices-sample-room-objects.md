# C23F6 Sample room objects

Scope is the upper storey of D02, Buying office, at the Offices campus. Its programme comes from the [buying-office register](../campus-register/13-buying-office.json). The [visitor-centre register](../campus-register/23-visitor-centre.json) covers D01. The guard post is outside this fit-out.

The first 87 codes belong to the existing working line and E88–E99 to the guard post. The existing E76 tagging station now has one selectable tag tray, with both register entries pointing to it. The 36 other placements use E100–E135. Each number is explicit in the floor data and becomes a code through `objectCode`. Adding a placement leaves previously issued numbers intact.

## Installed kinds and evidence

Sizes give the installed object's outer width × height × depth in metres, including a box, tray or stand where shown. The [local reference notes](../../test-results/object-references.md) give comparators for other office equipment and general furniture. Their whiteboard and register-book entries do not establish the sizes of these particular boards, books or their mountings. Every dimension below is a design value, including the five dress-form configurations. Positions, shelf and bench arrangements, attachment heights, storage allocations, model details and practice forms are also design values.

| Section | Kind | Size (m) | Basis | Shown / registered | Open comparison |
| --- | --- | --- | --- | --- | --- |
| Library | Swatch register | 0.23 × 0.035 × 0.315 | Design | 1 book / 1 record | Book size, fields and shelf position |
| Library | Trim library register | 0.27 × 0.05 × 0.32 | Design | 1 binder / 1 record | Binder, fields and shelf position |
| Library | Reference issue record | 0.16 × 0.02 × 0.23 | Design | 1 pad / 1 record | Issue and return procedure |
| Colour | Lab-dip card | 0.42 × 0.15 × 0.30 per box | Design | 2 boxes representing 250 each / 500 cards | Card sizes, storage capacity and bench arrangement |
| Colour | Standard colour reference tile | 0.36 × 0.045 × 0.30 per tray | Design | 20 tile shapes in 1 tray / 20 tiles | Tile format, calibration, count and storage |
| Colour | Lab-dip approval record | 0.23 × 0.013 × 0.33 | Design | 1 clipboard / 1 record | Local approval and resubmission fields |
| Colour | Colour difference report, delta E | 0.16 × 0.02 × 0.23 | Design | 1 pad / 1 record | Local reporting fields and tolerances |
| Colour | Colour standard log | 0.23 × 0.035 × 0.315 | Design | 1 book / 1 record | Reference control and storage procedure |
| Pattern | Pattern ruler set | 0.58 × 0.018 × 0.28 per set | Design | 4 sets / 4 sets | Ruler profiles, set contents and table placement |
| Pattern | Pattern file | 0.27 × 0.05 × 0.32 | Design | 1 binder / 1 record | File format and version control |
| Pattern | Grading record | 0.23 × 0.013 × 0.33 | Design | 1 clipboard / 1 record | Grade-rule fields and handoff |
| Pattern | Pattern revision log | 0.23 × 0.035 × 0.315 | Design | 1 book / 1 record | Revision approval and issue procedure |
| Sample | Sample request | 0.23 × 0.013 × 0.33 | Design | 1 clipboard / 1 record | Request fields and routing to cutting |
| Sample | Sample tracking sheet | 0.23 × 0.013 × 0.33 | Design | 1 clipboard / 1 record | Tracking fields and work sequence |
| Sample | Sample dispatch note | 0.16 × 0.02 × 0.23 | Design | 1 pad / 1 record | Packing and dispatch procedure |
| Sample | Sample approval record | 0.27 × 0.05 × 0.32 | Design | 1 binder / 1 record | Approval and revision routing |
| Sample | Sample tag | 0.38 × 0.09 × 0.22 per tray | Design | 1 tray representing 300 / 300 tags, with 1 practice page / 1 record | Tag stock, storage, fields and attachment |
| Fit | Fit mannequin, size set | 0.46 × 1.58 × 0.46 (XS); 0.50 × 1.62 × 0.46 (S); 0.54 × 1.66 × 0.46 (M); 0.58 × 1.70 × 0.46 (L); 0.62 × 1.74 × 0.46 (XL) | Design | 5 forms / 5 forms | Actual grade and torso measurements, stands, working and escape clearances |
| Fit | Measuring tape | 0.37 × 0.043 × 0.18 per tray | Design | 10 tape coils in each of 2 trays / 20 tapes | Tape lengths, quantity and storage |
| Fit | Size chart display | 0.90 × 0.64 × 0.025 per board | Design | 2 boards / 2 displays | Board dimensions, chart layout and wall positions |
| Fit | Fit comment board | 0.90 × 0.64 × 0.025 per board | Design | 2 boards / 2 boards | Board dimensions, posting procedure and wall positions |
| Fit | Spec sheet | 0.27 × 0.05 × 0.32 | Design | 1 binder / 1 record | Points of measure and tolerance fields |
| Fit | Fit comment sheet | 0.23 × 0.013 × 0.33 | Design | 1 clipboard / 1 record | Fit feedback fields and revision handoff |
| Fit | Measurement chart | 0.23 × 0.013 × 0.33 | Design | 1 clipboard / 1 record | Measurement fields and method |
| Fit | Fit approval record | 0.16 × 0.02 × 0.23 | Design | 1 pad / 1 record | Release and rework procedure |
| Fit | Size set record | 0.23 × 0.035 × 0.315 | Design | 1 book / 1 record | Size-set sampling and release procedure |

The whole list produces 37 selectable props and 27 status targets. The practice pages use fictional IDs and sample values. They are read-only. Two lab-dip boxes and one tag tray represent bulk stock using repeated stacks. The tile and tape trays model the individual items in grouped meshes. The library has an open working shelf, the existing tagging bench supports the tag tray and two forms, and the fit tablet worktops support their papers and tape trays. Five dress forms stand beside the fit work area, and four boards mount against the fit side of its partition.

## Checks and open work

The Node scene and status checks cover code uniqueness, overlapping volumes, worktop and shelf contact, selection rays from clear floor positions, card rendering with the practice mark, and the status target and code for each register entry. The status target comes from the same placements as scene selection. E76 replaces the old bench-wide plaque target with the tray target, so both its equipment and record entries give the tray's code.

Final scoped tests passed 27 of 27 with zero failures or skips. The layout, scene, object-kind and floor-post files ran 26 tests together at concurrency one. The Sample tag status assertion ran separately. An earlier run of the broader status file exercised its existing HTTP test and started temporary loopback listeners that closed during teardown.

Browser input, camera framing, visual quality at different render tiers, physical device usability, live status publication and the real-world comparisons in the table remain open. Next factory reference needed is a Bangladesh buying-office sample floor with a measured layout or equipment list and examples of the workflow in each section. Counts in the register supply the quantities used here.
