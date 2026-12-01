// The end-of-rest chime. Real ask: rest-timer alerts.
//
// Scheduled in ADVANCE with Web Audio at the moment a set is checked off: that
// tap is the user gesture browsers require before they'll play any sound, and
// a sound scheduled on the audio clock fires on time even while the page's own
// timers are being throttled (screen dimmed, phone in a pocket). It cannot
// fire once the app is closed — that needs server push notifications.
//
// Kept in its own module so tests can replace it; jsdom has no audio at all,
// and everything here quietly does nothing where audio isn't available.
const MUTE_KEY = "overload_rest_chime_muted";
let ctx = null;
let pending = [];

export function isRestChimeMuted() {
  try { return localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { return false; }
}

export function setRestChimeMuted(muted) {
  try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
  if (muted) cancelRestChime();
}

export function cancelRestChime() {
  pending.forEach((osc) => { try { osc.stop(); } catch (e) {} });
  pending = [];
  chimeEndAt = null;
}

// Back in the app mid-rest: set the chime up again for the time that's left.
export function rescheduleRestChime() {
  if (chimeEndAt === null) return;
  const left = (chimeEndAt - Date.now()) / 1000;
  if (left > 0.5) scheduleRestChime(left);
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") rescheduleRestChime();
  });
}

// Real report: "the rest timer is inconsistent whether it dings or not."
// iPhone puts the sound in an "interrupted" state after a call, a video, Siri
// or switching apps — not "suspended", which was the only one woken up — so
// one interruption silenced every rest after it. Anything but "running" is
// woken now, and a closed one is replaced.
function liveContext() {
  const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  if (!ctx || ctx.state === "closed") ctx = new AC();
  if (ctx.state !== "running") { try { ctx.resume(); } catch (e) {} }
  return ctx;
}

// The end time of the chime that's set up, so it can be set up again after
// the app comes back from the background (the sound clock stops while it's
// away, which can lose or delay what was set up before).
let chimeEndAt = null;

export function scheduleRestChime(secondsFromNow) {
  cancelRestChime();
  chimeEndAt = Date.now() + Math.max(0, Number(secondsFromNow) || 0) * 1000;
  if (isRestChimeMuted()) return;
  try {
    const ctx = liveContext();
    if (!ctx) return;
    const at = ctx.currentTime + Math.max(0, Number(secondsFromNow) || 0);
    // Real report: "I don't notice the rest timer." Two short notes were easy
    // to miss over gym music, so they're louder and played three times
    // (about two seconds in all).
    [0, 0.7, 1.4].flatMap((r) => [[r, 880], [r + 0.18, 1175]]).forEach(([offset, freq]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at + offset);
      gain.gain.exponentialRampToValueAtTime(0.6, at + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + offset + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(at + offset);
      osc.stop(at + offset + 0.32);
      pending.push(osc);
    });
  } catch (e) {
    // Audio is a nicety; never let it break the workout screen.
  }
}

// A buzz as well (Android vibrates; iPhones get the haptic taps above). Not
// tied to the sound's mute button — the buzz is the point on silent. Called when the countdown actually reaches zero.
// Also the backstop for the chime: if the sound was asleep when the rest
// ended (so what was set up never played), it's woken and played now.
// iPhones (iOS 18 and later) give a system haptic tap when a "switch" style
// checkbox is toggled — the only way a web app can make an iPhone buzz.
// Real report: "it isn't aggressive enough on silent mode." Used in a burst
// when the countdown hits zero with the app open; does nothing elsewhere.
export function iosHapticTap() {
  try {
    if (typeof document === "undefined" || !document.body) return;
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    label.appendChild(input);
    label.style.cssText = "position:fixed;opacity:0;pointer-events:none;width:1px;height:1px;overflow:hidden";
    document.body.appendChild(label);
    label.click();
    label.remove();
  } catch (e) {}
}
// Three quick groups of taps, about a second and a half in all.
export const HAPTIC_BURST_MS = [0, 90, 180, 600, 690, 780, 1200, 1290, 1380];

export function buzzRestDone() {
  try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 300]); } catch (e) {}
  try { HAPTIC_BURST_MS.forEach((ms) => setTimeout(iosHapticTap, ms)); } catch (e) {}
  try {
    if (!isRestChimeMuted() && ctx && ctx.state !== "running") {
      Promise.resolve(ctx.resume()).then(() => { if (ctx.state === "running") scheduleRestChime(0); }).catch(() => {});
    }
  } catch (e) {}
}
