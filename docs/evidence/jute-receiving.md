# Jute receiving and moisture grading

C2F1 covers `raw-jute-grading` in the [Jute register](../campus-register/02-jute-mill.json).

## What is sourced

The KPM Aqua-Boy JFM I is modelled at its published envelope of 0.170 m long,
0.115 m wide and 0.050 m thick. The maker sheet shows the analogue moisture
scale, the white read control and red battery-test control, with 6–30% range and
9 V battery. The app labels the practice values as moisture regain (%) because
the Bangladesh process manual describes this calibration in regain terms.

- [Aqua-Boy JFM I datasheet](https://enercorp.com/wp-content/uploads/2020/02/aqua-boy_moisture_meter_JFMI.pdf)
- [KPM operating instructions](https://proses.com.tr/urunlerr/KPM/brosurler/Type-SeriesAqua-Boy.pdf#page=4)
- [KPM electrode 207 drawing and 100 mm needle dimension](https://proses.com.tr/urunlerr/KPM/brosurler/Aqua-Boy_Brochure_EN.pdf#page=15)
- [UNIDO Bangladesh jute process quality manual, pp. 127–128](https://downloads.unido.org/ot/48/09/4809612/15001-20000_15054.pdf#page=131)
- [UNIDO Bangladesh jute field equipment report, Annex 4](https://downloads.unido.org/ot/48/39/4839864/10001-15000_14628.pdf#page=32)

The field report identifies JFM I equipment for jute testing. It does not establish
that every receiving bay uses two meters. The register therefore keeps the
two-meter count marked basis design.

## Layout decision

The two receiving tables are placed on opposite sides of the centre aisle, with a
staged bale and bale hooks at each table. The visitor enters from the floor reader,
compares a purchase sample, selects probe points A, B and C, presses the physical
white read control and files the moisture entry on the grading sheet. The meter's
red control performs the battery test. The rear inspection control disconnects the
electrode, opens the 9 V compartment, and requires the cover to close before the
meter can be used again. Incoming bales are staged on the weighbridge side and
graded stock is staged toward the godown side. The table, aisle and approach
dimensions are design values pending a measured Bangladesh mill plan.

## Acceptance scope

The [shed](jute-building.md), layout, staffing, samples and record format are design choices. Readings are deterministic practice values.

On 7 December, desktop mouse at high quality and direct touch with Pixel 7
emulation at adaptive low quality passed on Chromium 158.0.8127.108. Both
visitors reached `jute-mill/D01/1` through the physical card reader, compared
the purchase sample, checked the battery, measured A, B and C and filed the
entry. They disconnected the probe for battery inspection, closed the cover,
reconnected and re-entered after unloading the floor. Keyboard movement cleared
the door threshold before the visitor selected the table again. The readings
survived re-entry and the second station still offered its first probe point.
The two local reports are `test-results/jute-receiving.json` and
`test-results/jute-receiving-touch.json`.

Repeat Watch through the grader’s full probe, read and file cycle. Material hand-off, grade-by-stack acceptance and the downstream godown
and despatch floors remain open for the campus gate.
