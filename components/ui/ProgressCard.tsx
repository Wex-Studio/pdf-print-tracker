"use client";

type Props = {
  printed: number;
  total: number;
};

export default function ProgressCard({ printed, total }: Props) {

  const percentage = Math.round((printed / total) * 100);
  return (
    <div className="flex flex-col gap-6 rounded-xl border border-gray-300 bg-white p-6">
      <h2 className="text-lg font-semibold mb-4">Print Progress</h2>

      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">
            {printed} of {total} pages printed
          </span>
          <span className="text-sm font-semibold">{percentage}%</span>
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
          className="bg-black/20 relative w-full overflow-hidden rounded-full h-3 border-gray-600 "
        >
          <div
            className="bg-black h-full transition-all rounded-full"
            style={{
              width: `${percentage}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}