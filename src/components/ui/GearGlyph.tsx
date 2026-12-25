"use client";

import React, { useId } from "react";

export type GearIconName =
  | "mouse"
  | "keyboard"
  | "headphones"
  | "webcam"
  | "speaker"
  | "receiver";

export function GearGlyph({
  name,
  className = "h-16 w-16",
}: {
  name: GearIconName;
  className?: string;
}) {
  const keyboardMaskId = `keyboard-mask-${useId().replace(/:/g, "")}`;

  if (name === "mouse") {
    return (
      <svg viewBox="0 0 24 24" className={`gear-svg gear-mouse ${className}`} aria-hidden="true">
        <defs>
          <path
            id="gear-mouse-shape"
            d="M12 2.5a7 7 0 0 0-7 7v5a7 7 0 0 0 14 0v-5a7 7 0 0 0-7-7zM12 5.7a1 1 0 0 1 1 1v2.6a1 1 0 0 1-2 0V6.7a1 1 0 0 1 1-1z"
          />
        </defs>
        <use href="#gear-mouse-shape" className="gh g3" />
        <use href="#gear-mouse-shape" className="gh g2" />
        <use href="#gear-mouse-shape" className="gh g1" />
        <use href="#gear-mouse-shape" className="mm" />
      </svg>
    );
  }

  if (name === "keyboard") {
    const keys = [
      [3.9, 6.2],
      [8.3, 6.2],
      [12.7, 6.2],
      [17.1, 6.2],
      [6.4, 10.5],
      [10.8, 10.5],
      [15.2, 10.5],
      [5.6, 14.8],
    ] as const;
    return (
      <svg viewBox="0 0 24 24" className={`gear-svg gear-keyboard ${className}`} aria-hidden="true">
        <defs>
          <mask id={keyboardMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
            <rect x="0" y="0" width="24" height="24" fill="white" />
            {keys.map(([x, y], index) => (
              <rect
                key={`${x}-${y}`}
                className="keycap"
                style={{ animationDelay: `${index * 0.08}s` }}
                x={x}
                y={y}
                width={index === 7 ? 12.8 : 3}
                height="3"
                rx="1"
                fill="black"
              />
            ))}
          </mask>
        </defs>
        <rect
          x="1.5"
          y="4"
          width="21"
          height="16"
          rx="2.8"
          mask={`url(#${keyboardMaskId})`}
        />
      </svg>
    );
  }

  if (name === "headphones") {
    return (
      <svg viewBox="0 0 24 24" className={`gear-svg gear-headphones ${className}`} aria-hidden="true">
        <path d="M12 3a9 9 0 0 0-9 9v5a3 3 0 0 0 3 3h1a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1H5a7 7 0 0 1 14 0h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1a3 3 0 0 0 3-3v-5a9 9 0 0 0-9-9z" />
        <g className="nt h1">
          <path d="M3.9 13.2V6.2c1.8.1 3.2.7 4.1 1.8v1.7c-.8-.9-1.8-1.5-2.9-1.7v5.2c0 1.7-1.6 3-3.2 2.5-1.5-.5-1.7-2.5-.3-3.3.8-.5 1.7-.3 2.3.2z" />
        </g>
        <g className="nt h2">
          <path d="M21.1 11.2V4.4c1.7.1 3.1.7 4 1.7v1.8c-.8-1-1.8-1.6-2.8-1.8v5.1c0 1.7-1.6 3-3.2 2.5-1.5-.5-1.7-2.5-.3-3.3.8-.5 1.7-.3 2.3.2z" />
        </g>
      </svg>
    );
  }

  if (name === "webcam") {
    return (
      <svg viewBox="0 0 24 24" className={`gear-svg gear-webcam ${className}`} aria-hidden="true">
        <g className="head">
          <path d="M8.5 3h7a6.5 6.5 0 0 1 0 13h-7a6.5 6.5 0 0 1 0-13zM12 5.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />
          <circle className="lens" cx="12" cy="9.5" r="2" />
        </g>
        <path d="M10.8 16h2.4v4h-2.4zM9.5 20h5a1 1 0 0 1 0 2h-5a1 1 0 0 1 0-2z" />
      </svg>
    );
  }

  if (name === "speaker") {
    return (
      <svg viewBox="0 0 24 24" className={`gear-svg gear-speaker ${className}`} aria-hidden="true">
        <path d="M7.5 2h9a2.5 2.5 0 0 1 2.5 2.5v15a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 19.5v-15A2.5 2.5 0 0 1 7.5 2zM12 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 13.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z" />
        <path className="wv s1" d="M4.5 9.5Q2.2 12 4.5 14.5" />
        <path className="wv s2" d="M19.5 9.5Q21.8 12 19.5 14.5" />
        <path className="wv s1-outer" d="M2 7Q-3 12 2 17" />
        <path className="wv s2-outer" d="M22 7Q27 12 22 17" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className={`gear-svg gear-receiver translate-y-[2px] ${className}`} aria-hidden="true">
      <g className="body">
        <path d="M6.5 .2h11a.5.5 0 0 1 .5.5V9H6V.7a.5.5 0 0 1 .5-.5zM8.2 2.1h1.7v1.8H8.2zM14.1 2.1h1.7v1.8h-1.7z" />
        <path d="M6 9h12a3 3 0 0 1 3 3v4.5a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V12a3 3 0 0 1 3-3zM13.1 11.2l-3.6 3.7q-.45.5.2.5h1.9l-.9 2.5q-.22.72.42.2l3.5-3.3q.5-.5-.2-.5h-1.9l.9-2.6q.2-.72-.32-.5z" />
      </g>
      <path className="wv w1" d="M9.4 1.4A4.2 4.2 0 0 1 14.6 1.4" />
      <path className="wv w2" d="M6.8 -2A8.5 8.5 0 0 1 17.2 -2" />
      <path className="wv w3" d="M4.1 -5A12.8 12.8 0 0 1 19.9 -5" />
    </svg>
  );
}
