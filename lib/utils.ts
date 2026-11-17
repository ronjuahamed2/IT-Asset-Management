import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPortalSubtitle(value?: string): string {
  const raw = (value || "").trim();
  if (!raw) return "IT Portal";
  return raw
    .split(/\s+/)
    .map((word) => {
      if (/^it$/i.test(word)) return "IT";
      if (/^[A-Z0-9&/.-]{2,}$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

