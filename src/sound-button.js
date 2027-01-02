// The one sound button, for the 3D views of Library and Status and the park.
// Its bars are the level: as many are lit as the sound is loud, so that it is
// read without the slider, and they pulse while something sounds. A press
// turns the sound on and opens the slider.
import "./sound-button.css";
import { node } from "./info-blocks.js";
import {
  getSharedVolume,
  onVolumeChange,
  setSharedVolume,
} from "./park-sound.js";

// The height of each bar, as a share of the icon.
const BARS = [0.34, 0.5, 0.82, 0.46, 1, 0.62, 0.5, 0.82, 0.3];

export function createSoundButton({
  className = "detail-button",
  onPress,
} = {}) {
  const bars = BARS.map((height, i) => {
    const bar = node("i");
    bar.style.setProperty("--h", height);
    bar.style.setProperty("--i", i);
    return bar;
  });
  const wave = node("span", bars, "sound-wave");
  wave.ariaHidden = "true";
  const press = node("button", [wave], `${className} sound-press`);
  press.type = "button";
  const slider = node("input");
  Object.assign(slider, { type: "range", min: 0, max: 100, step: 1 });
  slider.setAttribute("aria-label", "Sound volume");
  const level = node("strong"),
    popover = node("div", [slider, level], "sound-slider"),
    root = node("span", [press, popover], "sound-control");
  popover.hidden = true;
  let sounding = false;

  function paint() {
    const volume = getSharedVolume(),
      percent = Math.round(volume * 100),
      lit = percent ? Math.max(1, Math.round(volume * bars.length)) : 0;
    bars.forEach((bar, i) => bar.classList.toggle("is-lit", i < lit));
    root.classList.toggle("is-sounding", sounding && percent > 0);
    slider.value = percent;
    slider.style.setProperty("--fill", `${percent}%`);
    slider.setAttribute("aria-valuetext", percent ? `${percent}%` : "Off");
    level.textContent = percent ? `${percent}%` : "Off";
    press.title = percent ? `Sound ${percent}%` : "Sound off";
    press.setAttribute("aria-label", `${press.title}. Change the volume`);
    press.setAttribute("aria-expanded", String(!popover.hidden));
  }
  function open(shown) {
    popover.hidden = !shown;
    paint();
  }
  press.onclick = () => {
    onPress?.();
    open(popover.hidden);
  };
  slider.oninput = () => setSharedVolume(slider.valueAsNumber / 100);
  const outside = (event) => {
    if (!popover.hidden && !root.contains(event.target)) open(false);
  };
  const keys = (event) => {
    if (event.key !== "Escape" || popover.hidden) return;
    event.stopPropagation();
    open(false);
    press.focus();
  };
  document.addEventListener("pointerdown", outside, true);
  root.addEventListener("keydown", keys);
  const off = onVolumeChange(paint);
  paint();
  return {
    root,
    // Something is being heard, so the bars move.
    setSounding(on) {
      if (sounding === on) return;
      sounding = on;
      paint();
    },
    dispose() {
      off();
      document.removeEventListener("pointerdown", outside, true);
      root.remove();
    },
  };
}
