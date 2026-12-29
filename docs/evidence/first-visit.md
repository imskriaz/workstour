# First minute at the gate

9 December 2026 · requests 152, 153 and 155. `first-visit` listens for walking, gate reception, kit issue and Atlas in any order. Skip or completion persists in `tourfactory.guided`. Disable with `PARK_FEATURES=-first-visit`. Audit fixtures opt in with `?guide`.

The briefing covers walkways, hard hats, hearing protection, floor guards and card presentation. The tray issues a card and ear defenders once. Access is unchanged and the figure already wears a card and hard hat. Door practice is outside this guide. The briefing, issue sequence, kit and neckband dimensions are design choices pending a [named procedure and equipment comparison](campus-comparison-gaps.md).

## Checked

| Check | Result |
| --- | --- |
| Desktop, mouse and keyboard | `map-entry` (production build, Chromium 158, high tier at 1440 × 900): the card appeared with no step done; the arrow keys ticked Walk and an off-center ground click announced `ground:chosen`; selecting the receptionist ticked Talk and showed the briefing; opening the atlas completed the guide, hid it under the atlas and stored it; after closing the atlas "You are ready" showed and the card left by itself. |
| Phone, direct touch | The same audit on a Pixel 7 profile at 390 × 844, adaptive low tier: one tap walked and ticked Walk; the conversation replaced the card and the briefing returned when it ended; the atlas finished the guide. |
| Pass and kit (request 153) | `map-entry`, desktop: the mouse resting on the tray showed the prompt "Collect your visitor pass and ear defenders"; an off-center click issued the kit with the visitor standing still, `kit:issued` counted once, the kit step ticked and the note appeared above the prompt, clear of the guide. Phone: one direct tap did the same. A second selection of the empty tray announced nothing more. |
| Skip | An off-center click on Skip on a fresh page hid the guide and stored it. |
| Other journeys from the gate | `walkthrough`, `gate`, `point` and `point-touch` passed with the guide, and again with the kit tray. |
| Unit tests | 132 passed, including the new feature switch. |

| Desktop, during the briefing | Phone, after the conversation |
| --- | --- |
| ![Guide with briefing beside the receptionist's terminal](first-visit-desktop.jpg) | ![Guide above the touch controls with the briefing](first-visit-phone.jpg) |

| Tray before collection | Tray issued, desktop | Tray issued, phone |
| --- | --- | --- |
| ![The tray with ear defenders and the coiled ribbon](gate-kit-desktop-before.jpg) | ![The empty tray outlined, with the note above the prompt](gate-kit-desktop-issued.jpg) | ![The kit step ticked on the phone guide](gate-kit-phone-issued.jpg) |

## Ear defenders on the figure

Request 155. The pointing audits, by mouse and by direct touch, turned from the path to the F01 entrance, selected the reception tray out of reach and walked there to collect it: telemetry reported the defenders `neck`. Inside F01 it reported `on`. The entry audit reported `neck` after the tray at the Cotton spinning gate. A unit test checks that the worn pair rides the head bone and the hung pair the chest, that they switch by state, and that the cups sit at ear height either side of the head. The third-person captures below were taken by those audits (V switches the view).

| Round the neck, at the gate (desktop) | Over the ears, on F01 (phone) |
| --- | --- |
| ![Band behind the neck, a yellow cup each side of the collar](ear-defenders-neck.png) | ![Cups over the ears under the hard hat brim](ear-defenders-on.png) |

The 4.2 s completion delay (design value) starts when Atlas closes.

## Not checked

- Chromium only. The guide was not tried on a physical phone.
- The ear defenders were looked at from behind and at a distance; no close front view was captured. One run of the touch pointing audit timed out waiting for the tray to issue; the rerun and the mouse run passed, and the cause was not found.
- The card on the tray is small at counter distance; the tray, its tent card and the outline carry the selection. The tent card's text is not legible from where the visitor stands.
- The ear defenders are not compared with a named model; they follow the common neckband pattern.
- A visitor who arrives by the regional car rather than at the gate also sees the guide if it is not done; its first step still applies, but the receptionist is at that campus's own gate.
