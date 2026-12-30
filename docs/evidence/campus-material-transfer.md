# Cotton spinning to woven fabric mill

The first regional material transfer follows packed yarn from Cotton spinning’s
dispatch bay to incoming inspection at the woven fabric mill. The spinning
register’s `finished-goods-despatch` section takes cartons and pallets from
the finished yarn store and releases a loaded covered van with its delivery
challan. The woven mill’s `yarn-receiving` section receives yarn cones and
packages from spinning mills by covered van and checks the lot before storage.
[Spinning register](../campus-register/01-spinning.json) · [Woven mill register](../campus-register/05-woven-fabric-mill.json)

The campus plan specifies yarn cartons or pallets travelling between these sites
in a covered van. The research names Noman Weaving Mills in Bangladesh as an
example of yarn sourcing for weaving. The installed endpoints, carrier and
transport route in the park are design values. [Campus transfers](../STATUS.md#campus-scope#5-how-goods-move-between-campuses) · [Register research](campus-research/register-review-fabric.md)

Atlas and campus map must both be enabled. Register identities survive floor renumbering. Selecting a link targets the other building. Shuttle travel and physical floor permission remain separate.

The Jute dispatch register identifies a destination at the container depot.
The depot's existing receiving and stuffing sections describe cartons. A
recipient section for pressed jute bales still needs confirmation before its
material link is authored. [Jute register](../campus-register/02-jute-mill.json) · [Depot register](../campus-register/14-container-depot.json)

## Browser verification

On 8 December, Chromium 158.0.8127.108 passed the desktop high and Pixel 7
adaptive touch audits. The two atlas panels showed the same material, carrier
and direction. Clicking or tapping the outgoing row kept the visitor in
place and selected the remote building. Keyboard activation on desktop and
a tap on the phone selected the sender again. Loading its authorized section
register recovered after a simulated failure. A limited pass kept the source
locked while the transfer remained readable. Switching off regional travel
hid the car action and switching off the transfer feature hid both rows. The
public map showed the factory reference without the signed-in transfer
controls. A remote grant still kept the distant floor in exterior view.

The audits are `npm run audits campus-process-links campus-process-links-touch`.
The local reports and frames carry the audit names under `test-results/`.
These checks exercised the available car call button. The particular
passenger journey to the woven mill and any physical freight movement remain
open.
