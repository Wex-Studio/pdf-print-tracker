import { TOGGLE_CONFIG, ToggleKey } from "@/lib/utils";

type Props = {
  type: ToggleKey;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  disabledReason?: string;
};

export function FancyToggle({ type, value, onChange, disabled, disabledReason }: Props) {
  const config = TOGGLE_CONFIG[type];
  const Icon = config.icon;

  return (
    <div
      className="flex flex-col items-center gap-1.5"
      title={disabled && disabledReason ? disabledReason : config.desc}
    >
      <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400 font-medium">
        <Icon className="size-3.5 opacity-70" />
        <span>{config.label}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (disabled) return;
            onChange(!value);
          }}
          disabled={disabled}
          title={disabled && disabledReason ? disabledReason : undefined}
          className={`
            relative w-9 h-5 rounded-full border-2 transition-all duration-200
            ${disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"}
            ${value
              ? `${config.colors.on} border-transparent`
              : "bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600"
            }
          `}
        >
          <div
            className={`
              absolute top-0.5 size-3.5 rounded-full bg-white shadow transition-all duration-200
              ${value ? "left-[calc(100%-18px)]" : "left-0.5"}
            `}
          />
        </button>
        <span className={`text-xs font-semibold ${value ? "text-slate-700 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"}`}>
          {value ? "On" : "Off"}
        </span>
      </div>
    </div>
  );
}
