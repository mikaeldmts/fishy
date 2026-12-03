"use client";

import { avatarDataUri, type AvatarAction } from "@/lib/habbo/avatar";

export function HabboAvatar({
  figure,
  direction = 4,
  action = "std",
  frame = 0,
  headOnly = false,
  className,
  style,
}: {
  figure: string;
  direction?: number;
  action?: AvatarAction;
  frame?: number;
  headOnly?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const src = avatarDataUri(figure, { direction, action, frame, headOnly });
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden
      draggable={false}
      className={className}
      style={{ imageRendering: "auto", ...style }}
    />
  );
}
