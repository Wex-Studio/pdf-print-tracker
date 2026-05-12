"use client";

import { useState, useEffect } from "react";
import { Clipboard, FileText } from "lucide-react";

const OPTIONS = [
  { id: "normal", label: "Normal Paper", icon: FileText },
  { id: "bristol", label: "Bristol Board", icon: Clipboard },
];

type Props = {
  value?: string;
  onChange?: (value: string) => void;
};

export default function PaperTypeSelect({ value, onChange }: Props) {
  const [selected, setSelected] = useState("normal");

  useEffect(() => {
    if (value !== undefined && value !== selected) {
      setSelected(value);
    }
  }, [value]);

  const handleChange = (id: string) => {
    setSelected(id);
    onChange?.(id);
  };

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
        Paper Type
        <span className="ml-1.5 text-indigo-600 dark:text-indigo-400 font-medium">
          {OPTIONS.find((o) => o.id === selected)?.label}
        </span>
      </p>

      <div className="grid grid-cols-2 gap-2">
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = selected === opt.id;

          return (
            <button
              type="button"
              key={opt.id}
              onClick={() => handleChange(opt.id)}
              className={`
                p-3 rounded-xl border text-left transition-all cursor-pointer hover:scale-[1.02] flex items-center gap-2.5
                ${active
                  ? "bg-gradient-to-br from-emerald-600 to-teal-500 text-white border-transparent shadow-md"
                  : "bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-700/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                }
              `}
            >
              <Icon className={`size-4 flex-shrink-0 ${active ? "text-white" : "text-slate-500 dark:text-slate-400"}`} />
              <span className="text-sm font-medium">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
