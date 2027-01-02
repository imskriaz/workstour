import assert from "node:assert/strict";
import net from "node:net";
import test from "node:test";
import { createServer } from "../server/services.js";

const PNG_1PX =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const ADMIN_PASSWORD = "test-admin-password-123";

async function unusedPort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function startTestServer(env = {}) {
  const kernel = createServer({
    env: {
      PORT: String(await unusedPort()),
      PARK_HOST: "127.0.0.1",
      PARK_DATABASE_URL: "memory",
      PARK_ADMIN_PASSWORD: ADMIN_PASSWORD,
      PARK_FILES: "dist",
      ...env,
    },
  });
  await kernel.start();
  const { port } = kernel.get("http").address;
  const base = `http://127.0.0.1:${port}`;
  return { base, stop: () => kernel.stop() };
}

test("visitors behind the tunnel each have a message limit of their own", async () => {
  const { base, stop } = await startTestServer({
    PARK_CLIENT_HEADER: "cf-connecting-ip",
  });
  const send = (from) =>
    fetch(`${base}/api/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": from },
      body: JSON.stringify({ source: "website", message: "Hello there" }),
    }).then((answer) => answer.status);
  try {
    for (let i = 0; i < 10; i++) assert.equal(await send("203.0.113.5"), 201);
    assert.equal(await send("203.0.113.5"), 429);
    assert.equal(await send("203.0.113.6"), 201);
  } finally {
    await stop();
  }
});

test("community feedback, library wiki, and admin support routes work end to end", async () => {
  const { base, stop } = await startTestServer();
  try {
    // Public config exposes platform toggles
    const cfg = await fetch(`${base}/api/config`).then((r) => r.json());
    assert.equal(cfg.platform.feedbackEnabled, true);
    assert.equal(cfg.platform.supportEnabled, true);
    assert.equal(cfg.platform.libraryEnabled, true);
    assert.equal(cfg.platform.public3dEnabled, true);

    // Feedback rejects SVG data URLs
    const badFb = await fetch(`${base}/api/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "website",
        message: "Bad image test",
        imageData: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
      }),
    });
    assert.equal(badFb.status, 400);

    // Valid app feedback with screenshot & attachment persists
    const okFb = await fetch(`${base}/api/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "app",
        category: "ui",
        message: "Tested auto screenshot flyout.",
        context: { cluster: "visitor-centre" },
        screenshotData: PNG_1PX,
        imageData: PNG_1PX,
      }),
    });
    assert.equal(okFb.status, 201);
    const fbJson = await okFb.json();
    assert.match(fbJson.id, /^FB-/);

    // Public library index & search work; 3D viewer is gated logged-out
    const libIdx = await fetch(`${base}/api/library/index`).then((r) =>
      r.json(),
    );
    assert.ok(libIdx.totals.clusters >= 20);
    assert.ok(libIdx.totals.objects > 100);

    const firstLesson = libIdx.academy?.[0];
    assert.ok(firstLesson);
    const lessonSearch = await fetch(
      `${base}/api/library/search?q=${encodeURIComponent(firstLesson.title)}&category=lesson`,
    ).then((r) => r.json());
    assert.ok(
      lessonSearch.results.some((result) => result.id === firstLesson.id),
    );
    const lessonPage = await fetch(
      `${base}/api/library/item/lesson/${encodeURIComponent(firstLesson.id)}`,
    ).then((r) => r.json());
    assert.equal(lessonPage.type, "lesson");
    assert.equal(lessonPage.item.id, firstLesson.id);
    assert.ok(lessonPage.item.steps.length >= 3);

    const search = await fetch(
      `${base}/api/library/search?q=security&limit=5`,
    ).then((r) => r.json());
    assert.ok(search.results.length > 0);

    // SEO & AI discovery endpoints serve valid responses
    const robotsTxt = await fetch(`${base}/robots.txt`).then((r) => r.text());
    assert.ok(robotsTxt.includes("https://workstour.com/sitemap.xml"));
    assert.ok(robotsTxt.includes("GPTBot"));
    const llmsTxt = await fetch(`${base}/llms.txt`).then((r) => r.text());
    assert.ok(llmsTxt.includes("Works Tour"));
    const sitemap = await fetch(`${base}/sitemap.xml`).then((r) => r.text());
    assert.ok(sitemap.includes("<loc>https://workstour.com/</loc>"));
    assert.ok(sitemap.includes("/library/campus/"));
    const firstObj = search.results.find((r) => r.type === "object");
    assert.ok(firstObj);

    const objPage = await fetch(
      `${base}/api/library/item/object/${encodeURIComponent(firstObj.id)}`,
    ).then((r) => r.json());
    assert.equal(objPage.access.canView3d, true);
    assert.equal(objPage.access.accessReason, "public");

    // Process payload includes upstream/downstream trees & section groupings
    const firstProc = libIdx.processes?.find(
      (process) => process.campusCode && process.campusCode !== "GLOBAL",
    );
    assert.ok(firstProc);
    const procPage = await fetch(
      `${base}/api/library/item/process/${encodeURIComponent(firstProc.id)}`,
    ).then((r) => r.json());
    assert.ok(Array.isArray(procPage.item.upstream));
    assert.ok(Array.isArray(procPage.item.downstream));
    assert.ok(Array.isArray(procPage.item.fromSections));
    assert.ok(Array.isArray(procPage.item.toSections));
    assert.equal(procPage.access.canView3d, true);

    // Public discussion posts require Name + valid Email; email never leaks publicly.
    const badPub = await fetch(
      `${base}/api/library/item/object/${encodeURIComponent(firstObj.id)}/post`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "feedback",
          body: "Missing name and email.",
        }),
      },
    );
    assert.equal(badPub.status, 400);

    const okPub = await fetch(
      `${base}/api/library/item/object/${encodeURIComponent(firstObj.id)}/post`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "feedback",
          authorName: "Tariq",
          authorEmail: "tariq@example.com",
          body: "Looks accurate on site.",
        }),
      },
    );
    assert.equal(okPub.status, 201);
    const pubId = (await okPub.json()).post.id;

    const okReply = await fetch(
      `${base}/api/library/item/object/${encodeURIComponent(firstObj.id)}/post`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "feedback",
          authorName: "Nadia",
          authorEmail: "nadia@example.com",
          replyTo: pubId,
          body: "Confirmed on the floor.",
        }),
      },
    );
    assert.equal(okReply.status, 201);

    const reloaded = await fetch(
      `${base}/api/library/item/object/${encodeURIComponent(firstObj.id)}`,
    ).then((r) => r.json());
    const replyEntry = reloaded.posts.find((p) => p.replyTo === pubId);
    assert.ok(replyEntry);
    assert.equal(
      JSON.stringify(reloaded.posts).includes("tariq@example.com"),
      false,
    );

    // Admin routes reject unauthenticated callers
    assert.equal((await fetch(`${base}/api/admin/feedback`)).status, 401);
    assert.equal((await fetch(`${base}/api/admin/support`)).status, 401);
    assert.equal((await fetch(`${base}/api/admin/config`)).status, 401);

    // Sign in as admin
    const loginRes = await fetch(`${base}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: ADMIN_PASSWORD }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get("set-cookie").split(";")[0];

    const configRes = await fetch(`${base}/api/admin/config`, {
      headers: { Cookie: cookie },
    }).then((r) => r.json());
    assert.ok(configRes.settings.some((s) => s.name === "PARK_RENDER_QUALITY"));
    assert.equal(typeof configRes.platform.aiEndpoint, "string");
    assert.equal(typeof configRes.platform.aiModel, "string");
    assert.ok(
      configRes.settings.some(
        (s) =>
          s.name === "PARK_ADMIN_PASSWORD" && s.private && s.value === null,
      ),
    );
    assert.equal(typeof configRes.communication.ai, "boolean");

    // Admin reads feedback inbox & updates state
    const inbox = await fetch(`${base}/api/admin/feedback`, {
      headers: { Cookie: cookie },
    }).then((r) => r.json());
    assert.equal(inbox.entries.length, 1);
    assert.equal(inbox.entries[0].id, fbJson.id);
    assert.equal(inbox.entries[0].screenshotData, PNG_1PX);

    const resolveRes = await fetch(`${base}/api/admin/feedback/${fbJson.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ state: "resolved", note: "Checked" }),
    });
    assert.equal(resolveRes.status, 200);

    // Admin toggles WhatsApp number & switches feedback + public 3D OFF live
    const supRes = await fetch(`${base}/api/admin/support`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        whatsappNumber: "+880 1700-000111",
        feedbackEnabled: false,
        public3dEnabled: false,
      }),
    }).then((r) => r.json());
    assert.equal(supRes.settings.whatsappNumber, "8801700000111");
    assert.equal(supRes.settings.feedbackEnabled, false);
    assert.equal(supRes.settings.public3dEnabled, false);

    // Signed-out 3D access gates immediately when public3dEnabled is turned OFF
    const gatedObj = await fetch(
      `${base}/api/library/item/object/${encodeURIComponent(firstObj.id)}`,
    ).then((r) => r.json());
    assert.equal(gatedObj.access.canView3d, false);
    assert.equal(gatedObj.access.accessReason, "login-required");
    await fetch(`${base}/api/admin/support`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ public3dEnabled: true }),
    });

    // Feedback endpoint honors live OFF toggle
    const disabledFb = await fetch(`${base}/api/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "website", message: "Should be off" }),
    });
    assert.equal(disabledFb.status, 404);

    // AI support chat answers product questions without WhatsApp handoff and
    // triggers handoff when a human is requested
    const botRes = await fetch(`${base}/api/support/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "How much are passes?" }),
    }).then((r) => r.json());
    assert.equal(botRes.handoff, false);
    assert.ok(botRes.reply.includes("20 taka"));
    const humanRes = await fetch(`${base}/api/support/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "I want to talk to a human please" }),
    }).then((r) => r.json());
    assert.equal(humanRes.handoff, true);
    assert.ok(humanRes.reply.toLowerCase().includes("whatsapp"));

    // Wiki post moderation works when admin posts & approves
    const postRes = await fetch(
      `${base}/api/library/item/object/${encodeURIComponent(firstObj.id)}/post`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({
          kind: "edit",
          title: "Update count note",
          body: "Verified on floor walk.",
          proposedChanges: { Count: "2" },
        }),
      },
    );
    assert.equal(postRes.status, 201);
    const wikiList = await fetch(`${base}/api/admin/wiki`, {
      headers: { Cookie: cookie },
    }).then((r) => r.json());
    assert.equal(wikiList.entries.length, 3);

    // Process library entries link campuses, floors, objects and accept posts
    assert.ok(libIdx.totals.processes > 0);
    assert.ok(libIdx.processes.length > 0);
    const procId =
      libIdx.processes.find(
        (process) => process.campusCode && process.campusCode !== "GLOBAL",
      )?.id ?? libIdx.processes[0].id;
    const procItem = await fetch(
      `${base}/api/library/item/process/${procId}`,
    ).then((r) => r.json());
    assert.equal(procItem.type, "process");
    assert.equal(procItem.id, procId);
    assert.ok(procItem.item.fromFloor?.code);
    assert.ok(procItem.item.toFloor?.code);
    assert.ok(procItem.item.campuses.length > 0);
    assert.ok(procItem.item.fromObjects.length > 0);
    assert.ok(procItem.item.relatedProcesses.length > 0);
    const linkedCampus = await fetch(
      `${base}/api/library/item/campus/${procItem.item.campuses[0].slug}`,
    ).then((r) => r.json());
    assert.ok(linkedCampus.item.processes.length > 0);
    const linkedFloor = await fetch(
      `${base}/api/library/item/floor/${procItem.item.fromFloor.code}`,
    ).then((r) => r.json());
    assert.ok(linkedFloor.item.processes.length > 0);
    const linkedObj = await fetch(
      `${base}/api/library/item/object/${encodeURIComponent(procItem.item.fromObjects[0].id)}`,
    ).then((r) => r.json());
    assert.ok(linkedObj.item.processes.length > 0);
    const procPost = await fetch(
      `${base}/api/library/item/process/${procId}/post`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({
          kind: "discussion",
          body: "Confirmed handoff sequence.",
        }),
      },
    );
    assert.equal(procPost.status, 201);

    // Comma-separated feed kinds group updates cleanly without losing items.
    const updatesFeed = await fetch(
      `${base}/api/social/feed?kind=wiki,status`,
    ).then((r) => r.json());
    assert.ok(updatesFeed.entries.length > 0);
    assert.ok(
      updatesFeed.entries.every(
        (e) => e.eventType === "wiki" || e.eventType === "status",
      ),
    );
    const postsAndGroupsFeed = await fetch(
      `${base}/api/social/feed?kind=post,group`,
    ).then((r) => r.json());
    assert.ok(
      postsAndGroupsFeed.entries.every(
        (e) => e.eventType === "post" || e.eventType === "group",
      ),
    );
  } finally {
    await stop();
  }
});

test("administrator checks AI providers and keeps saved keys private and endpoint-bound", async (t) => {
  const { base, stop } = await startTestServer();
  t.after(stop);
  const fetchLocal = globalThis.fetch;
  const aiEndpoint = "https://provider.example/v1";
  const aiModel = "test-chat-model";
  const draftKey = "draft-provider-secret";
  const savedKey = "saved-provider-secret";
  const rejectedKey = "rejected-provider-secret";
  const upstreamDetail = "private upstream error details";
  const providerCalls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const request = new Request(url, options);
    const authorization = request.headers.get("authorization");
    const body = request.body ? await request.json() : null;
    if (
      request.url.endsWith("/chat/completions") &&
      Object.hasOwn(body, "temperature")
    )
      return Response.json(
        { error: { message: "Unsupported temperature" } },
        { status: 400 },
      );
    providerCalls.push({
      url: request.url,
      method: request.method,
      authorization,
      model: body?.model,
    });
    if (authorization === `Bearer ${rejectedKey}`)
      return Response.json(
        { error: { message: `${upstreamDetail}: ${rejectedKey}` } },
        { status: 401 },
      );
    if (request.url === `${aiEndpoint}/models` && request.method === "GET")
      return Response.json({
        data: [{ id: aiModel }, { id: `debug-${authorization?.slice(7)}` }],
      });
    if (
      request.url === `${aiEndpoint}/chat/completions` &&
      request.method === "POST"
    )
      return Response.json({ choices: [{ message: { content: "Ready" } }] });
    return Response.json({}, { status: 404 });
  });

  const login = await fetchLocal(`${base}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: ADMIN_PASSWORD }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const adminGet = (path) =>
    fetchLocal(`${base}/api/admin/${path}`, { headers: { Cookie: cookie } });
  const adminPost = (path, body) =>
    fetchLocal(`${base}/api/admin/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify(body),
    });
  async function privateJson(response, status = 200) {
    assert.equal(response.status, status);
    const content = await response.text();
    for (const privateValue of [
      draftKey,
      savedKey,
      rejectedKey,
      upstreamDetail,
    ])
      assert.equal(
        content.includes(privateValue),
        false,
        "A response exposed private provider data",
      );
    return JSON.parse(content);
  }

  const draft = { aiEndpoint, aiModel, aiKey: draftKey };
  assert.deepEqual(await privateJson(await adminPost("ai/models", draft)), {
    models: [aiModel],
  });
  assert.deepEqual(await privateJson(await adminPost("ai/test", draft)), {
    ok: true,
  });
  assert.equal(
    (await privateJson(await adminGet("support"))).communication.savedKey,
    false,
  );
  assert.deepEqual(providerCalls, [
    {
      url: `${aiEndpoint}/models`,
      method: "GET",
      authorization: `Bearer ${draftKey}`,
      model: undefined,
    },
    {
      url: `${aiEndpoint}/chat/completions`,
      method: "POST",
      authorization: `Bearer ${draftKey}`,
      model: aiModel,
    },
  ]);

  const rejected = await privateJson(
    await adminPost("ai/test", { ...draft, aiKey: rejectedKey }),
    502,
  );
  assert.match(rejected.error, /provider.*key/i);

  assert.equal(
    (
      await privateJson(
        await adminPost("support", { ...draft, aiKey: savedKey }),
      )
    ).ok,
    true,
  );
  assert.equal(
    (await privateJson(await adminGet("support"))).communication.savedKey,
    true,
  );
  await privateJson(await adminGet("config"));
  await privateJson(await fetchLocal(`${base}/api/config`));

  assert.deepEqual(
    await privateJson(
      await adminPost("ai/models", { aiEndpoint: `${aiEndpoint}/`, aiModel }),
    ),
    { models: [aiModel] },
  );
  assert.equal(providerCalls.at(-1).authorization, `Bearer ${savedKey}`);

  // A local FAQ fallback also returns 200. Require the upstream response.
  for (const model of ["gpt-6.2-sol", "gpt-6-luna"]) {
    await privateJson(await adminPost("support", { aiModel: model }));
    const response = await fetchLocal(`${base}/api/support/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "How do I open the Library?" }),
    });
    assert.deepEqual(await privateJson(response), {
      reply: "Ready",
      handoff: false,
      source: "ai",
    });
    assert.equal(providerCalls.at(-1).model, model);
  }

  const callCount = providerCalls.length;
  const otherEndpoint = "https://provider.example/other-tenant/v1";
  await privateJson(
    await adminPost("ai/test", {
      aiEndpoint: otherEndpoint,
      aiModel,
    }),
    400,
  );
  assert.equal(providerCalls.length, callCount);
  await privateJson(
    await adminPost("support", { aiEndpoint: otherEndpoint }),
    400,
  );
  const support = await privateJson(await adminGet("support"));
  assert.equal(support.settings.aiEndpoint, aiEndpoint);
  assert.equal(support.communication.savedKey, true);

  assert.equal(
    (await privateJson(await adminPost("support", { clearAiKey: true }))).ok,
    true,
  );
  assert.equal(
    (await privateJson(await adminGet("support"))).communication.savedKey,
    false,
  );
});
