// The park's side of a payment: list what visitors say they have sent, and
// mark each verified or rejected after checking it against the wallet's own
// statement. A verified floor is on that visitor's pass at once.
//
//   npm run payments                 the requests waiting to be checked
//   npm run payments -- all          every request
//   npm run payments -- verify P0003
//   npm run payments -- reject P0003
import { existsSync } from "node:fs";
import { floorCode } from "../shared/campus.js";
import { loadConfig } from "./config.js";
import { createActivity } from "./activity.js";
import { createPayments, paymentCampusName } from "./payments.js";
import { recordsFor } from "./records.js";

const envFile = process.env.PARK_ENV_FILE ?? ".env.local";
if (envFile && existsSync(envFile)) process.loadEnvFile(envFile);
const config = loadConfig(),
  records = await recordsFor(config),
  payments = createPayments(records.payments),
  [command = "waiting", id] = process.argv.slice(2);

const line = (entry) =>
  [
    entry.id,
    entry.state.padEnd(8),
    entry.username.padEnd(16),
    what(entry).padEnd(10),
    `${entry.currency} ${entry.price}`.padEnd(9),
    entry.mode.padEnd(7),
    entry.transaction.padEnd(20),
    entry.until ? "until " + entry.until.slice(0, 10) : entry.asked,
  ].join("  ");
// What a request pays for, in a few letters.
function what(entry) {
  return entry.plan === "floor"
    ? floorCode(entry.floor)
    : entry.plan === "campus"
      ? "campus " + paymentCampusName(entry)
      : entry.plan === "ai"
        ? "AI crew"
        : "all";
}

try {
  if (command === "waiting" || command === "all") {
    const shown = payments
      .all()
      .filter((entry) => command === "all" || entry.state === "pending");
    console.log(
      shown.length
        ? shown.map(line).join("\n")
        : command === "all"
          ? "No payment requests."
          : "No payment requests are waiting.",
    );
  } else if (command === "verify" || command === "reject") {
    if (!id)
      throw Error(`Say which request: npm run payments -- ${command} P0001`);
    const entry = await payments.decide(
      id,
      command === "verify" ? "verified" : "rejected",
    );
    await createActivity(records).note(
      entry.username,
      "payment-" + entry.state,
      {
        floor: entry.floor,
        campus: entry.campus,
        detail: `${entry.id} · ${entry.plan}`,
      },
    );
    console.log(line(entry));
    console.log(
      entry.state === "verified"
        ? `${what(entry)} is on ${entry.username}'s pass until ${entry.until.slice(0, 10)}.`
        : `${entry.username} is told it could not be verified.`,
    );
  } else
    throw Error(
      `Unknown command "${command}". Use: waiting, all, verify <id>, reject <id>`,
    );
} finally {
  await records.close();
}
