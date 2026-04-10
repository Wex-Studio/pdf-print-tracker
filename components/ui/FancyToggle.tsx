import { TOGGLE_CONFIG, ToggleKey } from "@/lib/utils";

type Props = {
  type: ToggleKey;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
};

export function FancyToggle({ type, value, onChange, disabled }: Props) {
  const config = TOGGLE_CONFIG[type];
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-start gap-2">
      {/* ICON + LABEL */}
      <div className="flex items-center gap-1 text-sm">
        <Icon className="size-4 opacity-80" />
        <span>{config.label}</span>
      </div>

      {/* SWITCH */}
      <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              if (disabled) return;
              onChange(!value);
            }}
            disabled={disabled}
            className={`
              relative w-10 h-5 rounded-full border transition-all
              ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
              ${value ? config.colors.on : config.colors.off}
            `}
          >
            <div
              className={`
                absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-all duration-150 -translate-y-px
                ${value ? "translate-x-5" : ""}
              `}
            />
          </button>
          {/* YES / NO */}
          <span className="text-sm font-medium">
            {value ? "Yes" : "No"}
          </span>
      </div>
    </div>
  );
}