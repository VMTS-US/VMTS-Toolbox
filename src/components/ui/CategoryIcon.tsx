'use client'

import React from "react";
import { BookOpen, type Icon, type IconProps } from "@phosphor-icons/react";
import * as AllIcons from "@phosphor-icons/react";

interface CategoryIconProps {
  name?: string | null;
  className?: string;
  size?: number;
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
}

const iconsSource = "default" in AllIcons ? (AllIcons as Record<string, unknown> & { default?: Record<string, unknown> }).default ?? AllIcons : AllIcons;
const iconMapLower = new Map<string, Icon>();

for (const [key, value] of Object.entries(iconsSource)) {
  if (
    value &&
    (typeof value === "function" || typeof value === "object") &&
    key !== "IconContext" &&
    key !== "SSR" &&
    !key.startsWith("use")
  ) {
    const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    iconMapLower.set(cleanKey, value as Icon);
  }
}

function resolveIcon(name: string): Icon | undefined {
  if (!name) return undefined;
  const clean = name.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

  if (iconMapLower.has(clean)) {
    return iconMapLower.get(clean);
  }

  // Also try with "Icon" suffix or stripping "Icon" suffix (e.g. "acornicon" -> "acorn")
  const stripped = clean.replace(/icon$/, "");
  if (iconMapLower.has(stripped)) {
    return iconMapLower.get(stripped);
  }

  return undefined;
}

/**
 * Renders a Phosphor icon by PascalCase icon name (e.g., "ShieldCheck", "BookOpen", "Wrench").
 * Falls back to "BookOpen" if the icon name is missing or invalid.
 */
export default function CategoryIcon({
  name,
  className = "w-5 h-5",
  size,
  weight = "bold",
}: CategoryIconProps) {
  const icon = name ? resolveIcon(name) : undefined;
  const props: IconProps = { className, size, weight };
  return React.createElement(icon ?? BookOpen, props);
}

