# Gate reception, security gate and floor guards

The 2 December 2026 baseline below covers the common gate. See the [Offices practice visit](real-world/campus-visitor-centre-route.md) and [guard post comparisons](office-guard-post.md) for later configurations.

![The gate reception and security booth](gate-reception.png)

## Original gate and floor design

| Thing | Where in the park | Standing |
| --- | --- | --- |
| Reception: counter under a canopy, visitor register, two signs | 4.35 m east and 2 m south of the gate point, inside the gate | Design value |
| Gate receptionist | Behind the counter | Answers for the role when selected |
| Visitor kit tray: a visitor card on a ribbon in the visitor's own colour, ear defenders, a tent card | On the counter beside the receptionist, 4.7 m east and 2.1 m south of the gate point | Design value: contents and sizes; the card is ID-1 size |
| Security booth with windows and a sign | East side of the gateway | Design value |
| People's lane: two posts and a pass reader | Beside the booth; a visitor can walk through to the fence line | Design value. The reader on the inner face of the east post reads the card as the visitor walks through, lights green, and the gate logs the crossing in or out (request 159) |
| Vehicle boom with a pivot post | Across the middle of the gateway | Design value. Down until a vehicle is let through: it rises for the visitor's car leaving, and for the car arriving only after the gate guard has checked the pass (request 158) |
| Gate security guard | By the boom | Answers for the role when selected |
| Floor security guard | Outside each floor's door on the gallery, 2.55 m from the door's centre on the side away from the card reader, with a register in hand | One per floor. He acts on the reader's answer: stays at his post for a good pass, steps into the doorway for one that does not cover the floor (request 158). Design value: position and pace |

## Compared with real factories

The [site standard](../campus-register/site-standard.json), [records](campus-research/site-standard-and-records.md) and [review log](campus-research/register-review-site-and-services.md) call for gate search, registration, pass issue and a guard per floor. Positions, pace, equipment sizes and timings are design values. No measured gatehouse was available.

## What it does not do yet

- The common gate offers the [first visit](first-visit.md) briefing and kit. The figure wears issued defenders around the neck outdoors and over the ears indoors. Account permissions govern doors independently of kit or practice badge.
- The pedestrian reader logs crossings without refusing signed-in visitors. Delivery trucks stay on campus roads. Verify searches, employee entry, time office, waiting, lockers, actual return and departure records at each site.
- The guard logs the floor, card and reader result. The simulated check does not establish exit patrols. Compare local uniforms and duties at each post.

## Checked

- Unit tests: the two gate roles and the floor guard exist as roles for every floor.
- Browser, `node tools/browser-audit.mjs --gate`: the visitor turns to the gate, selects the receptionist and the gate guard in turn, asks what they do, and reads each one's own answer.
- Browser, `node tools/browser-audit.mjs --floors`: each of the 64 floors has exactly one security guard and room to place them.
- Browser, the perimeter audit: a visitor can still walk through the people's lane to the fence line and is stopped there.
- Looked at by eye from the visitor's starting point (picture above).
- Browser, `map-entry`: the counter tray issued the visitor card and ear defenders by mouse and by touch, once ([first visit](first-visit.md#checked)).

## The boom and the floor guard after the car arrives (request 158)

On 9 December the arriving car stopped at the lowered boom until the guard check finished (2.4 s design hold, `regionalDesign.gateCheck`). The boom blocks the car. One `gate:checked` event precedes travel to the berth.

The shared figure moved from 4 m inside the protected interior to the gallery so a visitor without access can meet the guard. The reader alone decides access. Refusal brought the guard into the doorway and back after 4.2 s in this trial. A refused visitor could ask about the guard’s job without receiving protected floor notes. See [current post equipment and duties](office-guard-post.md).
