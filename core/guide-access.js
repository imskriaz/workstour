const accessControlReference = {
  title: "Axis Communications, commercial access control systems",
  url: "https://newsroom.axis.com/en-us/blog/commercial-access-control-systems",
  supports:
    "Explains the roles of credentials, readers, controllers, locks and administrative permissions in a physical access system.",
};

const industrialSecurityReference = {
  title: "Aegis Bangladesh, security for industrial premises",
  url: "https://aegis.com.bd/services/security-for-industrial-premises/",
  supports:
    "Lists factory security training in radio communication, CCTV operation, registers, gate passes and goods dispatch documents.",
};

const cardReaderSources = [
  {
    title: "Touch IT Bangladesh, ZKTeco ProID10BE proximity exit reader",
    url: "https://touchit.com.bd/zkteco-proid10be-rfid-card-exit-reader",
    supports:
      "Documents an RFID reader with visual and audible presentation feedback and a connection to an access controller.",
  },
  accessControlReference,
];

const workerGateSources = [industrialSecurityReference, accessControlReference];

const radioSources = [
  industrialSecurityReference,
  {
    title: "Motorola Solutions, APX 4000 Model 2 portable radio guide",
    url: "https://www.pa.gov/content/dam/copapwp-pagov/en/dgs/documents/facilities/dgs-managed-facilties/documents/apx4000-model2-userguide.pdf#page=37",
    supports:
      "Identifies the reference handset's push-to-talk button, channel control, status indicators, microphone and speaker.",
  },
];

const accessPanelSources = [
  {
    title: "Touch IT Bangladesh, ZKTeco C3-200 Plus access control panel",
    url: "https://touchit.com.bd/zkteco-c3-200-plus-access-control-panel",
    supports:
      "Lists separate interfaces for compatible credential readers, door sensors, locks and exit controls on a reference panel.",
  },
  accessControlReference,
];

const passPrinterSources = [
  {
    title: "Star Tech Bangladesh, Zebra ZC300 card printer",
    url: "https://www.startech.com.bd/zebra-zc300-dual-sided-card-printer",
    supports:
      "Describes a Bangladesh-market printer for printing visible information on both sides of plastic ID cards.",
  },
  {
    title: "Zebra, ZC300 card printer specification for Asia Pacific",
    url: "https://www.zebra.com/content/dam/zebra_dam/en/spec-sheets/zc300-spec-sheet-la-apac-emea-en-us.pdf#page=3",
    supports:
      "Specifies direct-to-card thermal printing, supported media, resolution and test conditions for rated print throughput.",
  },
];

const intercomSources = [
  {
    title: "Star Tech Bangladesh, Hellotel TS-150 PABX telephone set",
    url: "https://www.startech.com.bd/hellotel-ts-150-pabx-and-intercom-telephone-set",
    supports:
      "Lists a wired telephone handset compatible with PABX extensions for internal building calls.",
  },
  {
    title: "Axis Communications, intercom answering unit",
    url: "https://newsroom.axis.com/news/intercom-answering-unit",
    supports:
      "Describes an answering station for a network intercom that allows staff to communicate with a visitor at an entrance.",
  },
];

const cameraSources = [
  industrialSecurityReference,
  {
    title: "Axis Communications, pixel density and IEC 62676-4:2025",
    url: "https://whitepapers.axis.com/en-us/pixel-density-based-on-iec-62676-4-2025",
    supports:
      "Relates pixels per metre in the captured scene to surveillance detail and explains why resolution alone cannot establish coverage.",
  },
];

const yardCameraSources = [
  {
    title: "Star Tech Bangladesh, Hikvision DS-2CD1027G3-LIU outdoor IP camera",
    url: "https://www.startech.com.bd/hikvision-ds-2cd1027g3-liu-2mp-ip-camera",
    supports:
      "Lists weather resistance, wide dynamic range, supplementary lighting and IP video for a Bangladesh-market outdoor reference camera.",
  },
  {
    title: "Axis Communications, wide dynamic range in video surveillance",
    url: "https://whitepapers.axis.com/en-us/wide-dynamic-range",
    supports:
      "Explains how cameras capture bright and dark parts of entrance scenes and how motion and light affect the result.",
  },
];

const recorderSources = [
  {
    title:
      "Star Tech Bangladesh, Hikvision DS-7608NI-Q2 network video recorder",
    url: "https://www.startech.com.bd/hikvision-ds-7608ni-q2-8-channel-nvr",
    supports:
      "Lists IP camera input, local video output and playback specifications for a Bangladesh-market reference recorder.",
  },
  {
    title: "Axis Communications, network video recorders",
    url: "https://newsroom.axis.com/blog/network-video-recorder",
    supports:
      "Explains how network recorders receive and store encoded video from IP cameras for review and export.",
  },
];

const scannerSources = [
  {
    title: "Star Tech Bangladesh, Zebra DS2278 handheld barcode scanner",
    url: "https://www.startech.com.bd/zebra-ds2278-2d-barcode-scanner",
    supports:
      "Lists a cordless imaging scanner supporting both linear and two-dimensional barcodes.",
  },
  {
    title: "GS1, checks for barcode quality",
    url: "https://support.gs1.org/support/solutions/articles/43000734141-what-should-i-check-to-ensure-good-quality-barcodes-",
    supports:
      "Identifies contrast, clear margins, print damage, size and placement as factors in barcode readability.",
  },
];

const guide = (principle, control, example, handoff, sources) => ({
  principle,
  control,
  example,
  handoff,
  sources,
});

export const accessGuides = {
  "Door access card reader": guide(
    "At a floor security post, the reader detects a presented credential and passes it to an access controller. The controller evaluates the credential for that door and time.",
    "Reader feedback marks the credential interaction. The controller decision and the door contact report separate facts, which help a guard distinguish an access denial from a door that did not open.",
    "In 12 supervised trial presentations, 11 yield a credential reading. If one of those 11 receives an authorised denial, the record shows 10 grants, one denial and one presentation with no read.",
    "The floor guard receives the decision and, when available, the door state. An exception goes to security control with the door, time and observed result.",
    cardReaderSources,
  ),
  "Two-way radio handset": guide(
    "A portable two-way radio carries short voice calls between posts and the security desk. In push-to-talk use, the handset transmits while speaking and returns to listening afterward.",
    "A shift check can establish both directions of communication and confirm who acknowledged the message. Battery condition and audio quality affect whether a call is usable.",
    "If five of six posts correctly repeat a test message back to the desk, the confirmation rate is 5 ÷ 6, or about 83%. The sixth stays open in the shift record pending a confirmed check.",
    "The receiving post confirms the location and action in the message. The duty log carries any unresolved radio or response issue to the next shift.",
    radioSources,
  ),
  "Access card reader": guide(
    "An entrance reader captures a badge credential for the access system. The decision uses the entry point and assigned permissions, while security staff handle visitor and badge exceptions.",
    "A readable badge can have expired or be assigned to a different entrance. Reviewing the decision alongside the reception record helps distinguish an authorisation issue from a read fault.",
    "In a teaching audit of 20 badge presentations, 18 are granted and two receive recorded denials. All 20 have an access decision, and the grant rate is 90%.",
    "Reception records which visitor received a badge. Gate staff refer exceptions to the person responsible for the visit or credential record.",
    cardReaderSources,
  ),
  "Card reader, worker gate": guide(
    "A worker gate reader links a presented staff badge to an entry decision. The guard uses the access result as one part of the worker entrance process.",
    "A gate may collect more badge presentations than entries when people retry. Reconcile the controller record with the gate's record at the same entry point and over the same time interval.",
    "A teaching shift records 112 presentations from 108 distinct badges. There are four presentations beyond one per badge. The number of people entering still comes from the confirmed passage record.",
    "The worker gate guard sends unresolved badge cases to security administration. Any separate attendance record is reconciled by its assigned records owner.",
    workerGateSources,
  ),
  "Access control panel": guide(
    "The access control panel processes reader and door-sensor inputs. It applies configured permissions, signals the corresponding lock, and records entry decisions and door states.",
    "During an authorised commissioning check, compare the credential decision, lock output and sensor event for the same door and timestamp. Each describes a different step in the sequence.",
    "In a demonstration, a grant is logged at 09:00:12, an open contact at 09:00:14 and a closed contact at 09:00:19. The opening followed the grant by two seconds, and the door was open for five seconds.",
    "Security control receives the controller events. A mismatch is handed to the person responsible for the affected door with the related event times.",
    accessPanelSources,
  ),
  "Visitor pass printer": guide(
    "A reception printer puts approved visit information onto a physical pass. A direct-to-card printer, such as the reference model, transfers the visible markings onto a blank card.",
    "Check the output against the approved visitor record for legibility, matching pass reference and the agreed expiry information. Electronic permissions are handled by the access system where applicable.",
    "If 24 blank cards produce 23 acceptable passes and one misprint, the first-pass yield is 23 ÷ 24, or about 96%. The issue register accounts for the misprint separately.",
    "Reception issues the checked pass after confirming the visit and records its identifier for the gate. Check-out closes the corresponding issue record.",
    passPrinterSources,
  ),
  "Intercom and telephone set": guide(
    "An intercom connects an entrance call station to an answering point. A telephone on a private branch exchange can call the host or another desk by extension.",
    "A ringing handset shows that the call reached the desk. A clear response in both directions and confirmation from the correct host establish that the visit query was understood.",
    "A practice inquiry arrives at 14:03 and the host confirms at 14:06. The three-minute interval measures reception follow-up time. Arrival and gate clearance use their own timestamps.",
    "Reception records the host response and hands the confirmed visit to the gate or escort. Unanswered inquiries stay in the reception queue.",
    intercomSources,
  ),
  "CCTV camera": guide(
    "A CCTV camera captures a view of a security post or entrance and sends it to the monitoring and recording system. The lens and sensor determine how much detail appears in that view.",
    "A test image at an authorised checkpoint reveals whether the image has enough detail for its agreed purpose. Focus, lighting and motion affect usefulness alongside pixel density.",
    "If a 1,920-pixel-wide image spans 8 m along a test line, average density there is 240 pixels per metre. That figure describes the test plane and should be checked against sample footage.",
    "Security control receives footage indexed by camera and time. When a clip is needed for an authorised review, the gate provides the event and relevant interval.",
    cameraSources,
  ),
  "CCTV camera, gate and yard": guide(
    "A yard camera gives security staff a view of arrivals and traffic around the gate. Outdoor video has to remain usable as daylight, weather and vehicle lighting change.",
    "Compare footage of the agreed yard checks during daylight and at night. A wide overview describes vehicle movement, while a closer view may be required for document or vehicle-detail review.",
    "In a demonstration, 1,920 pixels across a 24 m yard test line give 80 pixels per metre. Across a 6 m test line the same width gives 320 pixels per metre, with a narrower view.",
    "The gate office provides the vehicle reference and event time to authorised control-room staff. Any issued clip stays linked to the original camera and observation.",
    yardCameraSources,
  ),
  "Network video recorder": guide(
    "A network video recorder receives encoded streams from IP cameras and stores them with timestamps. Operators use camera and time indexes to find footage for authorised review.",
    "Compare live status with recorded playback and report missing intervals. Retention depends on the actual stream rates, schedule, storage and the site's approved retention period.",
    "Four cameras averaging 2 megabits per second each produce 8 megabits per second total. That is about 86.4 GB per day before storage overhead at continuous recording.",
    "The control room matches the incident time to the camera recording. Authorised exports carry the original time range, camera identifier and release record.",
    recorderSources,
  ),
  "Handheld barcode scanner": guide(
    "At a receiving dock, an imaging scanner decodes a cargo label and passes the identifier to the receiving application. The application matches it to the expected shipment record.",
    "A scan can decode successfully while the application rejects an unexpected or repeated identifier. Print contrast, damage and clear margins affect the earlier decoding step.",
    "For a teaching shipment of 40 cartons, 41 scan attempts can contain one duplicate and still cover all 40 unique carton labels. The receipt count comes from the accepted unique matches.",
    "Receiving posts matched cartons to the goods receipt. Unreadable or unmatched labels go into an exception record for the warehouse to reconcile with the shipment documents.",
    scannerSources,
  ),
};
