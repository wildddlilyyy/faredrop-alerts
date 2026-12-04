import { useSyncExternalStore } from "react";

import { messages } from "@/lib/messages";

export type Lang = "zh" | "en";

export const LANGUAGES: { value: Lang; label: string }[] = [
  { value: "zh", label: "繁體中文" },
  { value: "en", label: "English" },
];

const STORAGE_KEY = "lang";
const listeners = new Set<() => void>();

// 預設繁體中文（台灣市場優先）；只有使用者自己選過才用英文。
function readStored(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

let current = readStored();

function applyToDocument() {
  document.documentElement.lang = current === "en" ? "en" : "zh-Hant";
}
applyToDocument();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getLang = () => current;

export function setLang(next: Lang) {
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // 無法儲存時（例如封鎖儲存空間），本次瀏覽仍會切換。
  }
  applyToDocument();
  listeners.forEach((listener) => listener());
}

export function useLang() {
  return useSyncExternalStore(subscribe, getLang);
}

export function useMessages() {
  return messages[useLang()];
}

/** For code outside React's render, such as the error boundary. */
export function getMessages() {
  return messages[current];
}
