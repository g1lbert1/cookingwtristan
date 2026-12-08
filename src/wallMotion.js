import { useSyncExternalStore } from "react";

//Whether the visitor has paused the home page's drifting photo wall. The
//button lives in the nav bar and the wall on the landing page, so the flag
//sits here where both can read it. The choice is remembered on this device;
//if storage is unavailable (private mode, blocked) it lasts for the visit.

const KEY = "cwt:wall-paused";

const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

let paused = read();
const listeners = new Set();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const setWallPaused = (next) => {
  paused = next;
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {
    //Not remembered; still applies for this visit.
  }
  listeners.forEach((listener) => listener());
};

export const useWallPaused = () => useSyncExternalStore(subscribe, () => paused);

//Whether the photo wall is shown at all. Phone-sized screens (under 640px
//wide, Tailwind's sm) get the plain black page: the wall and its pause
//button are not rendered there, so none of its photos are downloaded.
const WIDE = "(min-width: 640px)";
const subscribeWide = (listener) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
export const useWallShown = () => useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches);
