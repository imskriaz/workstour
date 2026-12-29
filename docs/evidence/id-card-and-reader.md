# ID card and reader

2 December 2026 · [Ribbon](card-ribbon.png) · [F01 grant](card-tap-granted.png) · [Refusal](card-tap-refused.png) · [Checkout](card-checkout.png) · [Verification](card-verified.png)

The server assigns a card by package unless the account specifies one. `PARK_RIBBONS` sets colours. Door, sign and reader selections share the approach and tap. The tested floor doors allowed exit without presentation. Lift cars had readers beside their panels. See [payment administration](database-and-visitor-log.md#administration-and-checkout).

## Compared with the real world

| Aspect | Reference | What matches, what does not |
| --- | --- | --- |
| How the card is worn | The owner's photograph of Bangladesh ID cards (red printed ribbons, a metal clip, an upright card in a coloured holder), 2 December 2026 | Upright card, holder, clip and a ribbon in one colour match. The ribbon is plain, not printed; it is drawn in four straight runs and rides with the chest rather than swinging |
| Card size | ISO/IEC 7810 ID-1, 85.60 × 53.98 mm, the bank-card size | The card is drawn 54 × 85.6 mm. The standard was not opened in this session; the figure is the widely published one |
| Ribbon width, holder, clip | No measured source | Design values: 20 mm ribbon, 62 × 96 mm holder, 12 × 30 mm clip. Drawn thicker than life so they read at a distance |
| How near the card is held | Proximity cards to ISO/IEC 14443 read within a few centimetres | The card stops 35 mm from the reader. Design value; the standard was not opened in this session |
| Reader size, mounting height, light colours, tones | No measured source | Design values: 84 × 122 × 24 mm, 1.2 m, blue at rest, green for read, red for refused |
| Which colour means what | No Bangladesh factory's own scheme was found | Design values. The scheme is the park's to set, which is how the owner described it |
| Free exit without a card | The register's site standard lists a door access card reader at each floor's security post ([site-standard.json](../campus-register/site-standard.json)); escape doors opening without a key or card is general fire-safety practice, not checked against the Bangladesh code here | Entry needs a tap; leaving does not |

## Checked

- [Identity tests](../../tests/identity.test.js) covered package mapping, account override, invalid cards, packages and colours, server-issued cards and ribbon settings.
- [Card audits](../../tools/card-audit.mjs) used isolated accounts. Mouse, direct touch and E approached F01, presented the card and granted entry with a note. Refusal kept the door shut and named the floor, pass and card. A one-month floor, campus or all-campus pass cost BDT 20, 100 or 500 in this fixture. Unknown coupons and malformed transaction IDs failed. A valid coupon reduced the recorded amount. Pending payment kept access closed. CLI verification and Check again showed expiry and all 64 fixture floors. The next tap opened F01.
- [Payment tests](../../tests/payments.test.js) distinguished two campuses, checked short-month expiry, duplicate transactions and pending requests, rejection and retry, expired grants, live tool changes, session and wallet requirements, already-covered floors and zero-price withdrawal. Client price and verification claims did not override the server.

## Limits

[Original test scope](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/id-card-and-reader.md). The Bangladesh photo supports appearance only. The original test omitted shoulder-view arm motion, staff taps, gate turnstiles, personalised cards, guard procedures and cart/lift enforcement. It left expiry during a live session, receipts, refunds and notifications open. Compare [later gate checks](gate-and-floor-security.md) and the [visitor log](database-and-visitor-log.md#visitor-log).
