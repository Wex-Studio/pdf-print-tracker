"use client";

export type RadioOption = {
  value: string;
  label: string;
  activeClass: string;
  inactiveClass: string;
};

type Props = {
  value: string;
  onChange: (v: string) => void;
  options: RadioOption[];
  size?: "xs" | "sm";
};

export default function RadioPills({ value, onChange, options, size = "xs" }: Props) {
  const text = size === "xs" ? "text-[10px] font-semibold" : "text-xs font-semibold";
  const pad = size === "xs" ? "px-2 py-1" : "px-3 py-1.5";

  return (
    <div className="flex">
      {options.map((opt, i) => {
        const active = value === opt.value;
        const isFirst = i === 0;
        const isLast = i === options.length - 1;
        const roundClass = isFirst
          ? "rounded-l-lg"
          : isLast
          ? "rounded-r-lg"
          : "";
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`${pad} ${text} ${roundClass} border transition cursor-pointer select-none
              ${active ? opt.activeClass : `${opt.inactiveClass} hover:brightness-95`}
              ${!isFirst ? "-ml-px" : ""}
            `}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export const PRIORITY_OPTIONS: RadioOption[] = [
  {
    value: "low",
    label: "Low",
    activeClass: "bg-slate-500 dark:bg-slate-600 text-white border-slate-500 dark:border-slate-500 z-10 relative",
    inactiveClass: "bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-600",
  },
  {
    value: "normal",
    label: "Normal",
    activeClass: "bg-indigo-500 dark:bg-indigo-600 text-white border-indigo-500 dark:border-indigo-500 z-10 relative",
    inactiveClass: "bg-white dark:bg-slate-800 text-indigo-500 dark:text-indigo-400 border-slate-300 dark:border-slate-600",
  },
  {
    value: "high",
    label: "High",
    activeClass: "bg-red-500 dark:bg-red-600 text-white border-red-500 dark:border-red-500 z-10 relative",
    inactiveClass: "bg-white dark:bg-slate-800 text-red-500 dark:text-red-400 border-slate-300 dark:border-slate-600",
  },
];

export const PAPER_TYPE_OPTIONS: RadioOption[] = [
  {
    value: "normal",
    label: "Normal",
    activeClass: "bg-slate-600 dark:bg-slate-500 text-white border-slate-600 dark:border-slate-500 z-10 relative",
    inactiveClass: "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-600",
  },
  {
    value: "bristol",
    label: "Bristol",
    activeClass: "bg-amber-500 dark:bg-amber-600 text-white border-amber-500 dark:border-amber-600 z-10 relative",
    inactiveClass: "bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 border-slate-300 dark:border-slate-600",
  },
];
