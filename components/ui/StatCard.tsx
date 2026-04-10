"use client";

import { LucideIcon } from "lucide-react";

type Props = {
  title: string;
  value: number | string;
  Icon: LucideIcon;
  IconProps?: React.ComponentProps<LucideIcon>
};

export default function StatCard({ title, value, Icon , IconProps}: Props) {
  return (
    <div className="flex flex-row justify-start items-center gap-4 rounded-xl border border-gray-200 bg-white p-2 px-4">
                
        <Icon {...IconProps} />
      <div>
        <h3 className="text-lg text-gray-500">{title}</h3>
        <p className="text-xl font-bold">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      </div>
    </div>
  );
}
