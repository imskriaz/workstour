# Campus register

The 23 programme registers cover 21 public campuses. The visitor-centre, buying-office and teaching-block registers supply the three buildings at [Offices](../evidence/offices-campus.md). The container-depot register still belongs to C14.

The complete list, campus by campus, of every section, every machine, every piece of handling equipment, every role and every record. [STATUS.md#campus-scope](../STATUS.md#campus-scope) explains each campus; this register is what must exist when it is built, and a check fails if something a real factory has is missing.

```powershell
node tools/check-register.mjs
```

The unit suite checks this structure and separately enforces the [real-world review](../evidence/real-world-checks.md) on the roadmap. A listed count describes the plan. Verify it against a named source and the installed scene before accepting it.

## Files

One JSON file per campus, `NN-slug.json`, numbered as in STATUS.md#campus-scope section 1. `site-standard.json` holds the sections every factory campus shares (gate, offices, welfare, fire, utilities, general stores, workshop, transport); a campus file lists only its own.

## Shape

```json
{
  "campus": 5,
  "slug": "woven-fabric-mill",
  "name": "Woven fabric mill",
  "size": "120 air-jet looms, about 40,000 m of cloth a day",
  "handles": ["yarn", "fabric", "chemicals"],
  "sections": [
    {
      "id": "grey-inspection",
      "name": "Grey fabric inspection and batching",
      "kind": "inspection",
      "in": "Cloth rolls from the looms on roll trolleys",
      "out": "Graded, numbered batches on A-frames to pretreatment",
      "machines": [
        {
          "name": "Fabric inspection machine",
          "count": 4,
          "basis": "design",
          "does": "Unrolls cloth over a lit board at a set speed, measures length and re-rolls it"
        }
      ],
      "equipment": [
        { "name": "A-frame", "count": 12 },
        { "name": "Roll trolley", "count": 8 }
      ],
      "people": [
        { "role": "Grey inspection supervisor", "level": "supervisor", "count": 1, "does": "Assigns rolls, signs the grading" },
        { "role": "Fabric inspector", "level": "quality", "count": 4, "does": "Marks and scores faults by the four-point system" },
        { "role": "Inspection helper", "level": "helper", "count": 4, "does": "Loads and doffs rolls, stitches batches" }
      ],
      "records": ["Grey inspection report (four-point)", "Roll tag", "Batch card opened"]
    }
  ]
}
```

- **Sections** are in the order material moves, then the support sections.
- `kind` is one of: gate, receiving, store, inspection, preparation, production, finishing, quality, laboratory, sample, design, planning, maintenance, utilities, effluent, despatch, office, welfare, safety, transport, teaching.
- `handles` is any of: fibre, yarn, fabric, garments, chemicals. It switches on checks: a campus that handles fabric must have a fabric inspection machine and a fabric weight cutter; one that handles garments must also have a needle or metal detector, a broken-needle control point and a light box; one that handles chemicals must have an eye-wash, spill containment and an effluent section; one that handles yarn must have count and strength tests.
- A **machine** is anything powered or fixed that does work, including the small ones: inspection machines, sample cutters, balances, winders, presses, conveyors. `count` is for the size stated. `basis` is `sourced` (then give `source`: a link, or the name of an evidence sheet) or `design`.
- **Equipment** is what material is carried, held or stored in, and safety items: trolleys, cans, racks, bins, pallets, scales, extinguishers, eye-wash stations.
- A **role** has a `level`: manager, officer, supervisor, operator, helper, quality, technician, store, security, admin, medical, cleaner, driver. `count` is people per shift for the size stated. Use the names Bangladesh factories use where they are known.
- **Records** are everything written, tagged or logged in the section.
- An office, a laboratory or a depot that is not a factory sets `"siteStandard": false` and gives a `siteStandardReason`.

## What the check requires

Every section says what comes in and goes out, has at least one role and one record, and has a machine or equipment. A section that inspects, prepares, produces, finishes, tests, samples, maintains, supplies utilities or treats effluent has at least one machine. A preparation, production or finishing section has an operator and a supervisor. A factory campus, with the shared sections, has a gate, receiving, a store, inspection, production, quality, maintenance, utilities, despatch, an office, welfare and safety, and people at the manager, supervisor, operator, helper, quality, technician, store, security, admin, medical and cleaner levels.

**At every gate and on every floor.** Every campus with a gate has a reception at the gate with a receptionist, a security gate with a guard and a barrier or turnstile, and a security guard on every floor (a section marked `perFloor`, whose counts are for one floor). A place with no gate, such as a lane of weavers' homes, sets `openSite` and says why.

## How a register is written

1. List every section a real factory of this kind has, from at least two independent descriptions (a factory's own department list, an industrial training report, a textbook). Include the ones a walk-through forgets: receiving and incoming inspection, quarantine and stores, sample room, laboratory, planning, work study, maintenance, needle or spare-parts store, rework, despatch.
2. For each section, list every machine from the first to the last operation, then the auxiliary ones, then the handling equipment.
3. List every role, from the section head to the helper and the cleaner, with the headcount for the stated size.
4. List every record raised there.
5. Run the check. Fix what it names.

Counts without a source are design values and say so. Nothing is left out because no Bangladesh example was found: the reference comes from another country.
