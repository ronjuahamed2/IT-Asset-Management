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

export function normalizeCompanyKey(value?: string | null): string {
  return (value || "")
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/\bprivate\b/g, "pvt")
    .replace(/\blimited\b/g, "ltd")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesSisterConcern(
  recordConcern: string | undefined | null,
  targetConcern: string,
  defaultCompany?: string
): boolean {
  if (!targetConcern || targetConcern === "All") return true;
  const effective = (recordConcern || "").trim() || (defaultCompany || "").trim();
  if (!effective) return false;
  return normalizeCompanyKey(effective) === normalizeCompanyKey(targetConcern);
}

export function resolveCanonicalSisterConcern(
  rawConcern: string | undefined | null,
  sisterConcerns?: Array<{ name: string; code?: string }>,
  fallbackCompany?: string
): string {
  const trimmed = (rawConcern || "").trim();
  if (!trimmed) return (fallbackCompany || "").trim();
  const key = normalizeCompanyKey(trimmed);
  const match = (sisterConcerns || []).find((sc) => {
    if (normalizeCompanyKey(sc.name) === key) return true;
    if (sc.code && sc.code.trim().toLowerCase() === trimmed.toLowerCase()) return true;
    return false;
  });
  return match ? match.name : trimmed;
}

const PLACEHOLDER_SERIALS = new Set([
  "-",
  "--",
  "---",
  "n/a",
  "na",
  "n.a",
  "n.a.",
  "none",
  "nil",
  "null",
  "tbd",
  "unknown",
  "auto",
  "blank",
  "missing",
]);

export function isValidAssetSerialNumber(value: unknown): boolean {
  const clean = String(value ?? "").trim();
  if (!clean) return false;
  return !PLACEHOLDER_SERIALS.has(clean.toLowerCase());
}

export function isValidIpv4(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  const parts = trimmed.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}
