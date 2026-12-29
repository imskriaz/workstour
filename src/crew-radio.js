import { cardFor } from "../core/identity.js";
import { chatLine } from "./together-lines.js";
import { offerCampusGuide } from "./crew-guide-actions.js";

// A conversation with the crew, a tab of the information panel, with a
// microphone and a voice beside it.
export function crewRadio(host, panel, cards = undefined, guide = undefined) {
  const form = document.createElement("form");
  form.id = "crew-radio";
  form.setAttribute("aria-label", "Conversation with the crew");
  form.innerHTML = `
    <header class="talk-person">
      <span class="id-chip" aria-hidden="true"></span>
      <span class="talk-who"><strong></strong><small></small></span>
      <button type="button" class="radio-sound" aria-label="Sound: read replies aloud" aria-pressed="false">Sound off</button>
      <button type="button" class="radio-end" aria-label="End conversation">End</button>
    </header>
    <div class="guide-actions" hidden>
      <button type="button" data-guide-action="accept">Accept guide</button>
      <button type="button" data-guide-action="decline">Continue alone</button>
    </div>
    <div class="radio-history talk-history" role="log" aria-live="polite"></div>
    <p class="radio-status talk-typing" role="status"></p>
    <button type="button" class="radio-play" hidden>Play reply</button>
    <div class="radio-compose talk-compose">
      <input maxlength="800" type="text" autocomplete="off" aria-label="Message to crew member" placeholder="Ask a question" />
      <button type="button" class="radio-mic" aria-label="Mic: record a voice question">Mic</button>
      <button type="submit">Send</button>
    </div>`;
  let active = null;
  const view = panel.add({
    id: "crew",
    order: 1,
    element: form,
    tabs: () =>
      active ? [{ key: "crew", title: active.userData.contact.name }] : [],
    key: () => "crew",
    select() {},
    // Closing the panel ends the conversation.
    closed: () => active && end(),
  });
  const find = (s) => form.querySelector(s),
    log = find(".radio-history"),
    input = find("input"),
    mic = find(".radio-mic"),
    status = find(".radio-status"),
    play = find(".radio-play");
  let recorder = null,
    stream = null,
    timer = 0,
    session = 0,
    busy = false,
    controller = null,
    restoreFocus = null,
    listen = false,
    lastReply = null,
    voiceRequest = null,
    playback = null;
  const guideActions = find(".guide-actions");
  const entry = (who, value) => {
    log.append(
      chatLine(": " + value, { who, kind: who === "You" ? "me" : "" }),
    );
    log.scrollTop = log.scrollHeight;
  };
  const replyStatus = (result) =>
    result?.mode === "floor notes" ? "From the floor notes" : "AI crew reply";
  function clearClip() {
    play.hidden = true;
    if (!playback) return;
    const { audio, url } = playback;
    playback = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    audio.remove();
    URL.revokeObjectURL(url);
  }
  function stopVoice() {
    voiceRequest?.abort();
    voiceRequest = null;
    window.speechSynthesis?.cancel();
    clearClip();
  }
  function deviceVoice(result, request) {
    if (request.signal.aborted) return;
    clearClip();
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      status.textContent = "Voice unavailable. The reply is above.";
      return;
    }
    status.textContent = "Preparing device voice…";
    const speech = new SpeechSynthesisUtterance(result.text);
    speech.lang = /[\u0980-\u09ff]/.test(result.text) ? "bn-BD" : "en";
    speech.onstart = () => {
      if (!request.signal.aborted)
        status.textContent = "Reading with device voice";
    };
    speech.onend = () => {
      if (!request.signal.aborted) status.textContent = replyStatus(result);
    };
    speech.onerror = () => {
      if (!request.signal.aborted)
        status.textContent = "Voice unavailable. The reply is above.";
    };
    window.speechSynthesis.speak(speech);
  }
  async function playClip(clip) {
    if (!clip) return;
    try {
      await clip.audio.play();
      if (clip !== playback) return;
      play.hidden = true;
      status.textContent = "Playing crew reply";
    } catch (error) {
      if (clip !== playback) return;
      if (error.name === "NotAllowedError") {
        status.textContent = "Voice reply ready";
        play.hidden = false;
        return;
      }
      deviceVoice(clip.result, clip.request);
    }
  }
  async function say(result) {
    stopVoice();
    if (!listen || !result) return;
    const request = (voiceRequest = new AbortController());
    if (!result.speechId) {
      deviceVoice(result, request);
      return;
    }
    status.textContent = "Preparing crew voice…";
    try {
      const res = await fetch("/api/crew/speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ speechId: result.speechId }),
        signal: request.signal,
      });
      if (!res.ok) throw Error("Voice service unavailable.");
      const blob = await res.blob();
      if (request.signal.aborted) return;
      const url = URL.createObjectURL(blob),
        audio = new Audio(url),
        clip = { audio, url, result, request };
      playback = clip;
      audio.hidden = true;
      form.append(audio);
      audio.addEventListener(
        "ended",
        () => {
          if (clip !== playback) return;
          clearClip();
          status.textContent = "Crew reply played";
        },
        { once: true },
      );
      audio.addEventListener(
        "error",
        () => {
          if (clip === playback) deviceVoice(result, request);
        },
        { once: true },
      );
      await playClip(clip);
    } catch {
      deviceVoice(result, request);
    }
  }
  function sound(on) {
    listen = on;
    const b = find(".radio-sound");
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? "Sound on" : "Sound off";
    if (!on) {
      if (voiceRequest && lastReply)
        status.textContent = replyStatus(lastReply);
      stopVoice();
    }
  }
  play.onclick = () => playClip(playback);
  find(".radio-sound").onclick = () => {
    sound(!listen);
    if (listen && !busy && !recorder) say(lastReply);
  };
  function stopMedia() {
    clearTimeout(timer);
    if (recorder) {
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
    }
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    recorder = null;
    mic.textContent = "Mic";
  }
  // The conversation is over; the panel may stay open on something else.
  function end() {
    session++;
    controller?.abort();
    stopMedia();
    stopVoice();
    if (active) active.userData.talking = false;
    active = null;
    input.blur();
    busy = false;
    listen = false;
    restoreFocus?.focus?.({ preventScroll: true });
    restoreFocus = null;
  }
  function close() {
    if (!active) return;
    const showing = view.showing;
    end();
    // It was opened by selecting the person, so it closes with them.
    if (showing) panel.close();
    else view.changed();
  }
  function open(actor) {
    if (active) close();
    const c = actor.userData.contact;
    if (!c) return;
    active = actor;
    offerCampusGuide(guide, c, guideActions, entry);
    actor.userData.talking = true;
    view.open();
    restoreFocus = host.querySelector("canvas");
    lastReply = null;
    sound(false);
    log.replaceChildren();
    find("strong").textContent = c.name;
    // Their ID card's colour says what they are.
    const card = cardFor(c, cards);
    find(".id-chip").style.background = card.colour;
    find(".id-chip").title = card.label + " card";
    find("small").textContent = c.site;
    input.value = "";
    mic.textContent = "Mic";
    status.textContent = "";
    entry(
      c.name,
      c.greeting ||
        "I’m working at " + c.site + ". What would you like to know?",
    );
    find(".radio-end").focus({ preventScroll: true });
    return panel.aside();
  }
  guideActions.querySelector('[data-guide-action="accept"]').onclick = () => {
    const result = guide?.accept();
    if (result?.changed) entry("Guide", result.message);
    guideActions.hidden = true;
  };
  guideActions.querySelector('[data-guide-action="decline"]').onclick = () => {
    const result = guide?.decline();
    if (result?.changed) entry("Guide", result.message);
    guideActions.hidden = true;
  };
  async function api(path, body, type) {
    const response = await fetch("/api/crew/" + path, {
      method: "POST",
      headers: { "Content-Type": type },
      body,
      signal: controller.signal,
    });
    const result = await response.json();
    if (!response.ok)
      throw Error(result.error || "The service is unavailable.");
    return result;
  }
  async function exchange(q, clip) {
    if (!active || busy || recorder || (!q && !clip)) return;
    stopVoice();
    busy = true;
    const version = session,
      contact = active.userData.contact;
    controller = new AbortController();
    try {
      if (clip) {
        status.textContent = "Transcribing…";
        q = (await api("transcribe", clip, clip.type)).text;
      }
      if (version !== session) return;
      entry("You", q);
      input.value = "";
      status.textContent = "Waiting for reply…";
      const result = await api(
        "talk",
        JSON.stringify({
          contact: {
            floor: contact.floor,
            job: contact.job,
            index: contact.index,
          },
          question: q,
          guide: Boolean(contact.guide),
          guideCampus: contact.campus,
          currentFloor: contact.floor,
          destination: contact.guideDestination,
        }),
        "application/json",
      );
      if (version !== session) return;
      entry(contact.name, result.text);
      status.textContent = replyStatus(result);
      lastReply = result;
      say(result);
    } catch (error) {
      if (version === session) {
        status.textContent = error.message;
        if (q) input.value = q;
      }
    } finally {
      if (version === session) busy = false;
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!busy) exchange(input.value.trim());
  };
  find(".radio-end").onclick = close;
  mic.onclick = async () => {
    if (!active || busy) return;
    if (recorder) {
      if (recorder.state === "recording") recorder.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      status.textContent =
        "Microphone unavailable in this browser. Type below.";
      return;
    }
    const version = session;
    busy = true;
    stopVoice();
    sound(true);
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      if (version !== session) {
        acquired.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = acquired;
      const mime = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find((t) => MediaRecorder.isTypeSupported(t));
      const r = (recorder = new MediaRecorder(
          stream,
          mime ? { mimeType: mime } : {},
        )),
        parts = [];
      r.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      r.onstop = () => {
        acquired.getTracks().forEach((t) => t.stop());
        if (version !== session) return;
        clearTimeout(timer);
        stream = recorder = null;
        mic.textContent = "Mic";
        exchange("", new Blob(parts, { type: r.mimeType || "audio/webm" }));
      };
      r.onerror = () => {
        if (version === session) {
          stopMedia();
          status.textContent =
            "Microphone recording failed. Try again or type below.";
        }
      };
      r.start();
      mic.textContent = "Finish";
      status.textContent = "Recording · tap Finish to send";
      timer = setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 30000);
    } catch {
      if (version === session) {
        stopMedia();
        status.textContent =
          "Microphone unavailable. Check permission or type below.";
      }
    } finally {
      if (version === session) busy = false;
    }
  };
  form.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") e.stopPropagation();
  });
  return {
    open,
    close,
    get active() {
      return active;
    },
    dispose() {
      if (active) end();
      view.remove();
    },
  };
}
