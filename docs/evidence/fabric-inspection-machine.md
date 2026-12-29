# Fabric inspection machine

Added 2 December 2026 to the park's three cloth-inspection stations: F19 station 5 (grey cloth), F27 station 1 (finished rolls) and F30 station 2 (rolls before cutting). The floor catalogue already named them as inspection frames, but they were drawn and behaved as a light table. The owner pointed out the gap.

![The machine on F27](fabric-inspection-machine.jpg)

## Compared with real machines

| Aspect | Reference | In the park | Standing |
| --- | --- | --- | --- |
| What it is | Cloth unwinds from a roll, passes over a lit, sloping board in front of the inspector, is measured and re-rolled | The same path: let-off roll behind, guide rollers over the top, lit board, measuring wheel, take-up roll in front | Matches the principle |
| Working width | 1.8 to 3.2 m, La Meccanica LM79 (Italy) [1]; 1.8 to 4.0 m in a trade listing (India) [3] | 1.8 m | Within the range; the narrowest |
| Speed | Adjustable 0 to 60 m/min [1]; 5 to 60 m/min, Erhardt+Leimer (Germany) [2] | Runs at 20 m/min; rated speed recorded as 60 m/min | The running speed is a design value: a careful inspection pace, not a measured one |
| Board slope | 60° viewing angle in a trade listing [3] | 60° from the floor | From one unverified listing |
| Overall size | Not published by the maker. One listing gives 2.5 × 3.5 × 2.75 m for a machine up to 4.0 m wide [3] | 2.5 m wide, 2.2 m deep, 2.2 m high | **Design value** |
| Lighting | Lit board from below and lamps above | Lit board and an overhead lamp hood | Matches the principle; lamp type and brightness not modelled |
| Length counter | Measuring wheel and counter | Wheel on the cloth and a counter box at the inspector's right | The counter does not show a live reading yet |
| Controls | Start, stop, speed, forward and reverse, foot switch | Start, stop and emergency stop work; a foot switch is drawn | Speed and reverse are not built |
| Sound | Motor and rollers | The park's general drive hum | Not from a recording |

## The four ways it teaches

| Way | State |
| --- | --- |
| Watch it run | **Yes.** Rolls turn and seams and a chalk mark ride down the board with the cloth |
| Operate it | **Partly.** Start, stop and emergency stop from its own buttons. No speed control, no reverse, no marking of a fault, no four-point scoring |
| Open it | **No.** It has no guard or cover that opens |
| Trace what enters and leaves | **Partly.** The floor's process board says what arrives and where it goes; the rolls on the machine do not grow or shrink, and no roll is carried to or from it |

## Checked

- Unit tests: floors F19, F27 and F30 each hold this kind; it is a powered machine with a recorded maker, source and rated speed; its envelope is recorded as a design value; it fits each floor's aisles.
- Browser, `node tools/inspection-audit.mjs`: on each of the three floors it is present, running, 2.5 × 2.2 × 2.2 m, its cloth moves, and its stop and start buttons stop and restart it.
- Looked at by eye on F27 from both sides (picture above).

Not checked: against a machine on site, or against a maker's drawing.

## Sources

1. La Meccanica LM79, maker's catalogue page (Italy): <https://www.directindustry.com/prod/la-meccanica/product-172147-2006360.html>
2. Erhardt+Leimer inspection machine (Germany): <https://www.erhardt-leimer.com/in/en/products/stand-alone-machines/machines-for-the-textile-industry/inspection-machine-for-the-textile-industry/inspection-machine.html>
3. Trade listing of a fabric inspection machine (India), unverified: <https://www.tradeindia.com/products/simple-fabric-inspection-machine-1060516.html>
