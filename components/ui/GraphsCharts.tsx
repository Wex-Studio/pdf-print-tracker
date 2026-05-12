"use client";

import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from "recharts";

type Props = {
  progressData: { date: string; daily: number; cumulative: number }[];
  velocityData: { date: string; pages: number }[];
  categoryData: { name: string; pct: number; printed: number; total: number }[];
  donutData: { name: string; value: number; color: string }[];
  sheetsData: { name: string; total: number; done: number; left: number }[];
  priorityData: { name: string; total: number; done: number; color: string }[];
  roundData: { name: string; total: number; done: number; pct: number }[];
  statusDonut: { name: string; value: number; color: string }[];
};

const hudTooltipStyle = {
  backgroundColor: "#0f172a",
  border: "1px solid rgba(34,211,238,0.3)",
  borderRadius: "8px",
  color: "#e2e8f0",
  fontSize: "11px",
};

function HudCard({ title, children, span2 }: { title: string; children: React.ReactNode; span2?: boolean }) {
  return (
    <div className={`hud-card rounded-xl ${span2 ? "md:col-span-2" : ""}`}>
      <p className="text-[10px] font-bold tracking-[0.25em] uppercase text-cyan-400/80 font-mono mb-3">
        {title}
      </p>
      {children}
    </div>
  );
}

function NoDataMsg({ text }: { text: string }) {
  return (
    <div className="h-36 flex items-center justify-center text-slate-600 dark:text-slate-500 text-xs font-mono text-center px-4">
      {text}
    </div>
  );
}

function GlowPie({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <div className="flex items-center gap-3">
      <ResponsiveContainer width="50%" height={150}>
        <PieChart>
          <defs>
            {data.map((d, i) => (
              <filter key={i} id={`glow-pie-${i}`}>
                <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor={d.color} floodOpacity="0.7" />
              </filter>
            ))}
          </defs>
          <Pie data={data} cx="50%" cy="50%" innerRadius={35} outerRadius={58} paddingAngle={3} dataKey="value">
            {data.map((d, i) => (
              <Cell key={i} fill={d.color} filter={`url(#glow-pie-${i})`} />
            ))}
          </Pie>
          <Tooltip contentStyle={hudTooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex-1 space-y-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color, boxShadow: `0 0 6px ${d.color}` }} />
            <span className="text-[10px] text-slate-400 font-mono truncate">{d.name}</span>
            <span className="text-[10px] text-slate-200 font-bold ml-auto">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GraphsCharts({
  progressData,
  velocityData,
  categoryData,
  donutData,
  sheetsData,
  priorityData,
  roundData,
  statusDonut,
}: Props) {
  const hasProgress = progressData.length > 1;
  const hasVelocity = velocityData.some((d) => d.pages > 0);
  const hasCats = categoryData.length > 0;
  const hasDonut = donutData.length > 0;
  const hasStatus = statusDonut.length > 0;
  const hasPriority = priorityData.length > 0;
  const hasRounds = roundData.length > 1;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

      {/* 1. Print Velocity */}
      <HudCard title="Print Velocity — Last 14 Days">
        {hasVelocity ? (
          <ResponsiveContainer width="100%" height={150}>
            <AreaChart data={velocityData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
                <filter id="velGlow"><feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#22d3ee" floodOpacity="0.6" /></filter>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={hudTooltipStyle} />
              <Area type="monotone" dataKey="pages" stroke="#22d3ee" strokeWidth={2}
                fill="url(#velGrad)" filter="url(#velGlow)" dot={false} activeDot={{ r: 4, fill: "#22d3ee" }} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <NoDataMsg text="Mark pages as printed to see velocity" />
        )}
      </HudCard>

      {/* 2. Cumulative Progress */}
      <HudCard title="Cumulative Progress">
        {hasProgress ? (
          <ResponsiveContainer width="100%" height={150}>
            <AreaChart data={progressData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="progGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4ade80" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
                </linearGradient>
                <filter id="progGlow"><feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#4ade80" floodOpacity="0.5" /></filter>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={hudTooltipStyle} />
              <Area type="monotone" dataKey="cumulative" name="Total Printed"
                stroke="#4ade80" strokeWidth={2} fill="url(#progGrad)" filter="url(#progGlow)"
                dot={false} activeDot={{ r: 4, fill: "#4ade80" }} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <NoDataMsg text="Print progress will appear here over time" />
        )}
      </HudCard>

      {/* 3. Completion by Category */}
      <HudCard title="Completion by Category">
        {hasCats ? (
          <ResponsiveContainer width="100%" height={Math.max(120, categoryData.length * 28)}>
            <BarChart data={categoryData} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
              <YAxis type="category" dataKey="name" tick={{ fill: "#94a3b8", fontSize: 9 }} tickLine={false} axisLine={false} width={70} />
              <Tooltip contentStyle={hudTooltipStyle} formatter={(v: any) => [`${v}%`, "Complete"]} />
              <Bar dataKey="pct" radius={[0, 4, 4, 0]}>
                {categoryData.map((entry, i) => (
                  <Cell key={i} fill={entry.pct === 100 ? "#4ade80" : entry.pct > 50 ? "#fbbf24" : "#f87171"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <NoDataMsg text="No categories yet" />
        )}
      </HudCard>

      {/* 4. Overall Status Donut */}
      <HudCard title="Overall Page Status">
        {hasStatus ? (
          <GlowPie data={statusDonut} />
        ) : (
          <NoDataMsg text="Add PDFs to see status breakdown" />
        )}
      </HudCard>

      {/* 5. Materials Overview Donut */}
      <HudCard title="Materials Overview">
        {hasDonut ? (
          <GlowPie data={donutData} />
        ) : (
          <NoDataMsg text="Add PDFs to see materials breakdown" />
        )}
      </HudCard>

      {/* 6. Priority Breakdown */}
      {hasPriority && (
        <HudCard title="Pages by Priority">
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={priorityData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={hudTooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 10, color: "#94a3b8" }} />
              <Bar dataKey="total" name="Total" fill="#334155" radius={[3, 3, 0, 0]} />
              <Bar dataKey="done" name="Done" radius={[3, 3, 0, 0]}>
                {priorityData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </HudCard>
      )}

      {/* 7. Round Completion — Radar */}
      {hasRounds && (
        <HudCard title="Progress by Print Round">
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={roundData} margin={{ top: 8, right: 30, left: 30, bottom: 8 }}>
              <PolarGrid stroke="rgba(148,163,184,0.15)" />
              <PolarAngleAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 10 }} />
              <Radar name="% Done" dataKey="pct" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.3} />
              <Tooltip contentStyle={hudTooltipStyle} formatter={(v: any) => [`${v}%`, "Complete"]} />
            </RadarChart>
          </ResponsiveContainer>
        </HudCard>
      )}

      {/* 8. Sheets by Paper Type (full width) */}
      {sheetsData.some((d) => d.total > 0) && (
        <HudCard title="Sheets by Paper Type — Total / Done / Left" span2>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={sheetsData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={hudTooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 10, color: "#94a3b8" }} />
              <Bar dataKey="total" name="Total" fill="#334155" radius={[3, 3, 0, 0]} />
              <Bar dataKey="done" name="Done" fill="#4ade80" radius={[3, 3, 0, 0]}>
                <filter id="greenGlow"><feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#4ade80" floodOpacity="0.5" /></filter>
              </Bar>
              <Bar dataKey="left" name="Left" fill="#fbbf24" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </HudCard>
      )}

      {/* 9. Daily Print Breakdown (bar) */}
      {hasProgress && (
        <HudCard title="Daily Pages Printed" span2>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={progressData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 9 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={hudTooltipStyle} />
              <Bar dataKey="daily" name="Pages" fill="#22d3ee" radius={[3, 3, 0, 0]}>
                <filter id="cyanGlow"><feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#22d3ee" floodOpacity="0.5" /></filter>
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </HudCard>
      )}
    </div>
  );
}
