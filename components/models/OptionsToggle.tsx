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
    <div onClick={() => onChange(!value)} className={`flex flex-col gap-2 rounded-lg p-2 items-center ${config.colors.bg} cursor-pointer hover:scale-105 transition-transform`}>
        <div className={`flex flex-row items-center justify-between gap-2`}>
          {/* ICON + LABEL */}
          <div className="flex items-center gap-1 text-sm">
            <Icon className="size-4 opacity-80" />
            <span>{config.label}</span>
          </div>
          {/* SWITCH */}
          <div className="flex gap-2">
              <button
                type="button"
                className={`
                  relative w-10 h-5 rounded-full border transition-all cursor-pointer
                  ${value ? config.colors.on : config.colors.off}
                `}
              >
                <div
                  className={`
                    absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-all duration-150 -translate-y-0.25
                    ${value ? "translate-x-5" : ""}
                  `}
                />
              </button>
          </div>
        
        </div>
          {/* DESCRIPTION */}
          <p className="text-xs text-gray-500 text-center">{config.desc}</p>
    </div>
  );
}