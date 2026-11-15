"use client";

import Image from "next/image";
import { useSettings } from "@/context/SettingsContext";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: number;
  className?: string;
  alt?: string;
}

export default function BrandLogo({
  size = 36,
  className,
  alt,
}: BrandLogoProps) {
  const { settings } = useSettings();
  const label = alt || `${settings.companyName || "Mainetti IT"} Logo`;

  if (settings.logoDataUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={settings.logoDataUrl}
        alt={label}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className={cn("object-contain", className)}
      />
    );
  }

  return (
    <Image
      src="/assets/aistudio/download_98cde22c.jpg"
      alt={label}
      width={size}
      height={size}
      className={cn("object-contain", className)}
      referrerPolicy="no-referrer"
    />
  );
}
