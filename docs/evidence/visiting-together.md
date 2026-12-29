# Visiting together

9 December 2026 · requests 161–164. [Plan](../PLAN.md#visiting-together--multi-player) · [original configuration and review](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/visiting-together.md)

The `together` feature uses `POST /api/presence` at four polls per second. The client advances the reported position by up to 0.6 s at up to 30 m/s. Figures hide within 0.7 m. Nearby range defaults to 60 m on the same campus and floor. Visitors intercept selections without blocking walking. Messages cannot operate equipment.

Design settings in `shared/presence.js` include the 2.4 m follow gap, 30 s seat wait, eight-person group, three-minute Away threshold, 4 s typing status and 6 s speech bubble. These and the two cart seats lack a measured Bangladesh factory reference. There is no measured tolerance for disagreement between views. UI references were World of Warcraft and Final Fantasy XIV for channels, Roblox for bubbles, Fortnite and Destiny 2 for groups and Steam and Xbox for privacy.

## Checked

9 December 2026, Chromium 158.0.8127.108, two separate browsers on one audit server (`node tools/together-audit.mjs`), desktop high quality, mouse and keyboard. Accounts: two demo passes; no real visitor data.

| Step | Result |
| --- | --- |
| Both signed in at the same gate | Each listed the other as near |
| The guest walked with the arrow keys | The host saw the guest's figure, with its name, come to rest within 0.3 m of where the guest stood ([picture](together-seen.png)) |
| An off-center click on the guest's figure | Opened the panel titled with the guest's name; messages went both ways; "shit" arrived as "****" and the sender's own echo was starred too; a wave arrived |
| Follow me | The guest took Follow and kept within 3.6 m of the host as the host walked 2.6 s away; walking with the keys ended following |
| Offer a seat | Seated in the called cart, the host selected the guest and offered a seat; the guest took it and sat 1.2 m from the cart's centre, facing forward ([host's view](together-passenger.png)) |
| The host drove off from the cart's own console | At one moment the guest sat 0.32 m from the car's centre as the guest's park drew it (the seat offset) and the guest's park showed the car 1.07 m from where the host's park had it, at 4.4 m/s and accelerating ([guest's view](together-moving.png)). Before the age was counted the same gap was 2.6 m |
| Get out where it parked | The guest stood beside the car; the host was told |

Direct touch (`node tools/together-audit.mjs --finger`, 844 × 390, adaptive quality) passed the same steps by tapping the figure and the panel's buttons: the guest sat 0.31 m from the car's centre and the guest's park showed the car 1.01 m from the host's at 4.3 m/s. The first touch run found a defect: on a phone held sideways the panel lay under the touch buttons and Stop covered Send. The panel now stands beside the action buttons on a wide screen and above them on a narrow one ([picture](together-touch-heard.png)).

## On a floor and on the road

9 December 2026, the same browser and audit server, `node tools/together-places-audit.mjs --floor` and `--road`, each also with `--finger`.

| Check | Result |
| --- | --- |
| Floor, mouse and keyboard; floor, direct touch | Both visitors went through F01's door the way any visitor does: the atlas took them to the reader, an off-center click or a tap read the card, and the arrow key walked them in. Inside, each saw the other ([host's view](together-floor-met.png)); selecting the guest opened the conversation and a message arrived |
| Mute and unmute | Muted, the guest's received count did not change and the host's message never appeared; unmuted, the next one arrived |
| Report | The report was written to the park's report log (now the `visitor_reports` table), naming who reported whom, and the reported visitor was muted |
| Road, mouse and keyboard | The host called the car to the Jute mill from the atlas and, while it came, offered the guest a seat; the guest took it and walked with the host through the lane to the curb. The host boarded, the guest sat beside them, and the car left for the road. Halfway along the 1,306.91 m road the guest sat 0.31 m from the car's centre as the guest's park drew it, on the same road. At the Jute mill gate both arrived in the one car: the guest was in the host's car, not in one of their own ([guest's view at the gate](together-road-arrived.png)) |
| Road, direct touch | The same steps by tapping: halfway the guest sat 0.32 m from the car's centre, facing the way the car went (0.00003 rad off) ([guest's view on the road](together-road-guest.png)). The first touch run found the guest looking backwards: the view had been set to the car's heading once, at the seat, and did not turn with the car. It now turns with the car, as a passenger's does, and the audit checks it |
| Repeats | Desktop road: 3 of 4 runs passed; in one, the driver's car stood 42.8 m into the road for 400 s while reporting 2.6 m/s. The cause is not found; the next run passed |

Visitors, labels and cars were moved onto the floor layer. Independent doors can still hide another visitor on the threshold.

## Social controls

`node tools/together-social-audit.mjs` (and `--finger` for direct touch) runs two browsers at the same gate, the guest first stepping away with the arrow key. Both runs passed on 9 December 2026, desktop at 1152 × 720 and touch at 844 × 390 with a Pixel 7 profile, the guest's last frames at 390 × 844.

| Check | Result |
| --- | --- |
| People list | The People button counted one visitor nearby; the list showed them with their distance and the connection with its time ([host's list](together-social-people.png)) |
| Private conversation and group | From the guest's row the host opened a private tab and invited them; the guest's window opened on the invitation with Accept and Decline ([guest's view](together-social-invited.png)); accepted, both were in one group led by the host |
| Group channel | The host wrote in the Group tab; the guest's Group tab counted it unread, then showed it |
| Nearby channel and bubble | The host's words in the Nearby tab showed in a bubble over the host's figure in the guest's park ([guest's view](together-social-bubble.png)) and in the guest's Nearby tab; the guest's clap showed over the guest's figure and as "weaver claps." ([host's view](together-social-emote.png)) |
| Notice | With the guest reading the Group tab, the host's Follow me came as a notice at the top with its own Follow button ([guest's view](together-social-notice.png)); taking it started following and the notice went |
| Leave group | Leaving from the people list told the host, and the group of one ended |
| Do not disturb | Set by the guest, the host's message was refused with "That visitor is not available."; set back to available, the next message arrived |
| Block | Each visitor vanished from the other's park; the people list showed Unblock ([host's list](together-social-blocked.png)), which brought them back |
| Typing | As the host typed in the private tab, the guest's window showed "visitor is typing…" ([guest's view](together-social-typing.png)); once sent, the message arrived and the line went |
| Travel to them | With the guest moved to the Jute mill, the host's list showed them as "Jute mill, on the grounds"; Travel to them called the car for the road there ([host's view](together-social-travel.png)) |
| Go to them, to a floor | With the host inside F01, the guest chose them in the people list ("This campus, inside a floor") and Go to them: the guest walked from the gate to F01's door and stopped within 0.8 m of where the reader is read ([guest's view](together-floor-at-door.png)), then went in the usual way (`together-floor`, by mouse and by touch) |
| Phone | At 390 × 844 the chat filled the width ([chat](together-social-phone-chat.png)), and opening the people list closed it ([list](together-social-phone-people.png)) |

A grounds run missed the first message within 15 s. The next passed. The audit saves guest state on failure. Review fixes kept tabs stable between polls, labels at constant screen size, status updates from reopening chat and seat offers from shifting other controls. Repeat focus and compact-panel checks after UI changes.

## Not checked or not built

- A driver who leaves the road part-way (closes the page) puts the guest down beside the driver's car where the guest's park last showed it, with a note saying the driver left the road. This is in the code and not exercised by an audit.
- Doors and machines are each visitor's own; one visitor opening a door does not open it for another.
- Voice, an administrator page for the message and report logs, and part 3 (shared machines, class sessions) are not built.
- Capacity: 200 visitors is the default limit (`PARK_PRESENCE_MAX`), a design value; it has not been measured under load.
