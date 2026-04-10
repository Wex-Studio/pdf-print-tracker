"use client";

import { useEffect, useState } from "react";

type Props = {
  duration?: number; // ms
  className?: string;
};

export default function NewBadge({ duration = 3000, className }: Props) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), duration);
    return () => clearTimeout(t);
  }, [duration]);

  if (!visible) return null;

  return (
    <span
      onMouseEnter={() => setVisible(false)}
      className={`absolute -top-2 -right-2 text-[10px] px-2 py-0.5 rounded-full bg-red-600 text-white shadow-sm animate-pulse cursor-pointer ${className}`}
    >
      NEW
    </span>
  );
}