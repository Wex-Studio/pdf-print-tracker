"use client";

type Props = {
  printed: number;
  total: number;
};

export default function ProgressCard({ printed, total }: Props) {
  const percentage = total > 0 ? Math.round((printed / total) * 100) : 0;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Overall Print Progress
        </h2>
        <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {percentage}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
        className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3 overflow-hidden"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            percentage === 100
              ? "bg-green-500"
              : percentage > 0
              ? "bg-indigo-600"
              : "bg-slate-400"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
        {printed.toLocaleString()} of {total.toLocaleString()} pages printed
      </p>
    </div>
  );
}
