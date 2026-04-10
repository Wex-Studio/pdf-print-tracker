"use client";

import { useState, useEffect } from "react";
import { FileText, Sparkles, Clipboard, Layers } from "lucide-react";

const OPTIONS = [
  { id: "normal", label: "Normal Paper", icon: FileText },
  { id: "bristol", label: "Bristol Board", icon: Clipboard }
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
    if (onChange) {
      onChange(id);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-xl font-bold text-gray-700">Paper Type
        <span className="text-indigo-500 font-semibold text-sm ms-2"> {OPTIONS.find((o) => o.id === selected)?.label || "—"} </span>
      </p>

      <div className="grid grid-cols-3 gap-3">
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = selected === opt.id;

          return (
            <button
            type="button"
              key={opt.id}
              onClick={() => handleChange(opt.id)}
              className={`
                p-4 rounded-xl border text-left transition-all
                flex flex-col gap-2 cursor-pointer hover:scale-110

                ${
                  active
                    ? "bg-gradient-to-br from-green-600 to-lime-500 text-white border-transparent shadow-md scale-[1.02]"
                    : "bg-gray-50 hover:bg-gray-100 border-gray-300 text-gray-700"
                }
              `}
            >
              <Icon className={`size-5 ${active ? "text-white" : "text-gray-500"}`} />

              <span className="text-sm font-medium">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}