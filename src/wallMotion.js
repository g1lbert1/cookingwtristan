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
