"use client";

import { LucideIcon } from "lucide-react";

type Props = {
  title: string;
  value: number | string;
  Icon: LucideIcon;
  IconProps?: React.ComponentProps<LucideIcon>;
};

export default function StatCard({ title, value, Icon, IconProps }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3">
      <Icon {...IconProps} />
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{title}</p>
        <p className="text-xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
          {typeof value === "number" ? value.toLocaleString() : value}
        </p>
      </div>
    </div>
  );
}
