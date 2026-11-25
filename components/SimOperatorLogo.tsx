"use client";

import { cn } from "@/lib/utils";

export type BdSimOperator =
  | "Grameenphone"
  | "Robi"
  | "Banglalink"
  | "Airtel"
  | "Teletalk";

interface OperatorVisualMeta {
  name: BdSimOperator;
  shortMark: string;
  markClassName: string;
  emblemBg: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  ringColor: string;
}

const OPERATOR_META: Record<BdSimOperator, OperatorVisualMeta> = {
  Grameenphone: {
    name: "Grameenphone",
    shortMark: "gp",
    markClassName: "font-black lowercase tracking-tighter italic",
    emblemBg: "bg-gradient-to-br from-[#00A3E0] to-[#0070C0] text-white shadow-[#0078CF]/25",
    badgeBg: "bg-[#0078CF]/10 dark:bg-[#00A3E0]/15",
    badgeText: "text-[#005FA3] dark:text-[#56C8FF]",
    badgeBorder: "border-[#0078CF]/25 dark:border-[#00A3E0]/30",
    ringColor: "ring-[#0078CF]",
  },
  Robi: {
    name: "Robi",
    shortMark: "robi",
    markClassName: "font-black lowercase tracking-tight text-[0.72em]",
    emblemBg: "bg-gradient-to-br from-[#F01E3C] to-[#B80F2A] text-white shadow-[#E31837]/25",
    badgeBg: "bg-[#E31837]/10 dark:bg-[#F01E3C]/15",
    badgeText: "text-[#B80F2A] dark:text-[#FF6B81]",
    badgeBorder: "border-[#E31837]/25 dark:border-[#F01E3C]/30",
    ringColor: "ring-[#E31837]",
  },
  Banglalink: {
    name: "Banglalink",
    shortMark: "BL",
    markClassName: "font-black uppercase tracking-tight",
    emblemBg: "bg-gradient-to-br from-[#FF8500] to-[#E65100] text-white shadow-[#F36F21]/25",
    badgeBg: "bg-[#F36F21]/10 dark:bg-[#FF8500]/15",
    badgeText: "text-[#C2410C] dark:text-[#FFB067]",
    badgeBorder: "border-[#F36F21]/30 dark:border-[#FF8500]/30",
    ringColor: "ring-[#F36F21]",
  },
  Airtel: {
    name: "Airtel",
    shortMark: "airtel",
    markClassName: "font-extrabold lowercase tracking-tighter italic text-[0.62em]",
    emblemBg: "bg-gradient-to-br from-[#ED1C24] to-[#B70911] text-white shadow-[#E40000]/25",
    badgeBg: "bg-[#E40000]/10 dark:bg-[#ED1C24]/15",
    badgeText: "text-[#B70911] dark:text-[#FF787D]",
    badgeBorder: "border-[#E40000]/25 dark:border-[#ED1C24]/30",
    ringColor: "ring-[#E40000]",
  },
  Teletalk: {
    name: "Teletalk",
    shortMark: "TT",
    markClassName: "font-black uppercase tracking-tight",
    emblemBg: "bg-gradient-to-br from-[#00A859] to-[#006B37] text-white shadow-[#008B47]/25",
    badgeBg: "bg-[#008B47]/10 dark:bg-[#00A859]/15",
    badgeText: "text-[#006B37] dark:text-[#5EE09E]",
    badgeBorder: "border-[#008B47]/25 dark:border-[#00A859]/30",
    ringColor: "ring-[#008B47]",
  },
};

export function normalizeOperatorName(raw?: string | null): BdSimOperator {
  const clean = (raw || "").trim().toLowerCase();
  if (clean.includes("robi") || clean === "018") return "Robi";
  if (clean.includes("banglalink") || clean === "bl" || clean === "019" || clean === "014")
    return "Banglalink";
  if (clean.includes("airtel") || clean === "016") return "Airtel";
  if (clean.includes("teletalk") || clean === "tt" || clean === "015") return "Teletalk";
  return "Grameenphone";
}

export function getOperatorMeta(raw?: string | null): OperatorVisualMeta {
  return OPERATOR_META[normalizeOperatorName(raw)];
}

interface SimOperatorLogoProps {
  operator?: string | null;
  variant?: "badge" | "icon" | "card";
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export default function SimOperatorLogo({
  operator,
  variant = "badge",
  size = "sm",
  className,
}: SimOperatorLogoProps) {
  const meta = getOperatorMeta(operator);

  if (variant === "icon") {
    const dim =
      size === "xs"
        ? "w-4 h-4 text-[8px] rounded-[5px]"
        : size === "sm"
        ? "w-5 h-5 text-[9px] rounded-md"
        : size === "lg"
        ? "w-9 h-9 text-[12px] rounded-xl"
        : "w-7 h-7 text-[10px] rounded-lg";

    return (
      <span
        title={meta.name}
        aria-label={meta.name}
        className={cn(
          "inline-flex items-center justify-center shrink-0 shadow-2xs select-none leading-none",
          meta.emblemBg,
          dim,
          className
        )}
      >
        <span className={meta.markClassName}>{meta.shortMark}</span>
      </span>
    );
  }

  if (variant === "card") {
    return (
      <div
        title={meta.name}
        className={cn(
          "w-11 h-11 rounded-2xl flex flex-col items-center justify-center shrink-0 shadow-sm select-none leading-none",
          meta.emblemBg,
          className
        )}
      >
        <span className={cn("text-[13px]", meta.markClassName)}>{meta.shortMark}</span>
        <span className="text-[7px] font-bold uppercase tracking-widest opacity-85 mt-0.5">
          SIM
        </span>
      </div>
    );
  }

  // Default: "badge" (branded emblem + operator company name)
  const emblemSize =
    size === "xs"
      ? "w-4 h-4 text-[7px] rounded-[4px]"
      : size === "md"
      ? "w-6 h-6 text-[10px] rounded-md"
      : size === "lg"
      ? "w-7 h-7 text-[11px] rounded-lg"
      : "w-5 h-5 text-[8.5px] rounded-[5px]";

  const textSize =
    size === "xs"
      ? "text-[10px]"
      : size === "md"
      ? "text-xs"
      : size === "lg"
      ? "text-xs"
      : "text-[11px]";

  const pad =
    size === "xs"
      ? "pl-1 pr-1.5 py-0.5 gap-1"
      : size === "md"
      ? "pl-1.5 pr-2.5 py-1 gap-2"
      : "pl-1 pr-2 py-0.5 gap-1.5";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg border font-bold whitespace-nowrap shrink-0",
        meta.badgeBg,
        meta.badgeText,
        meta.badgeBorder,
        pad,
        className
      )}
    >
      <span
        className={cn(
          "inline-flex items-center justify-center shrink-0 shadow-2xs select-none leading-none",
          meta.emblemBg,
          emblemSize
        )}
      >
        <span className={meta.markClassName}>{meta.shortMark}</span>
      </span>
      <span className={cn("leading-none", textSize)}>{meta.name}</span>
    </span>
  );
}
