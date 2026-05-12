import { TOGGLE_CONFIG, ToggleKey } from "@/lib/utils";

type Props = {
  type: ToggleKey;
  value: boolean;
  onChange: (v: boolean) => void;
};

export function OptionsToggle({ type, value, onChange }: Props) {
  const config = TOGGLE_CONFIG[type];
  const Icon = config.icon;

  return (
    <div
      onClick={() => onChange(!value)}
      title={config.desc}
      className={`flex flex-col gap-2 rounded-xl p-3 items-center cursor-pointer hover:scale-[1.03] transition-transform border
        ${value
          ? "border-transparent ring-2"
          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50"
        }
        ${value ? config.colors.bg : ""}
      `}
    >
      <div className="flex items-center justify-between w-full gap-2">
        <div className="flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
          <Icon className="size-4 opacity-80" />
          <span className="font-medium">{config.label}</span>
        </div>
        <button
          type="button"
          className={`relative w-9 h-5 rounded-full border-2 transition-all flex-shrink-0 ${value ? `${config.colors.on} border-transparent` : "bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600"}`}
        >
          <div
            className={`absolute top-0.5 size-3.5 rounded-full bg-white shadow transition-all duration-200 ${value ? "left-[calc(100%-18px)]" : "left-0.5"}`}
          />
        </button>
      </div>
      <p className="text-xs text-slate-400 dark:text-slate-500 text-center leading-snug">
        {config.desc}
      </p>
    </div>
  );
}
