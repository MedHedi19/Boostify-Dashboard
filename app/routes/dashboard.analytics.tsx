import { useLoaderData } from "react-router";
import { useState } from "react";
import {
  getAdminAnalytics,
  type AnalyticsMonth,
  type DailySignupPoint,
  type RankedCatalogItem,
} from "~/lib/analytics.server";

export async function loader() {
  return getAdminAnalytics();
}

function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

function formatMonth(month: string | null) {
  if (!month) return "No data";
  const date = new Date(`${month}-01T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? month
    : date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function formatShortDay(dateStr: string) {
  const date = new Date(`${dateStr}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? dateStr
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function MetricCard({
  label,
  value,
  hint,
  tone = "indigo",
  badge,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "indigo" | "green" | "orange" | "blue" | "purple" | "rose";
  badge?: string;
}) {
  const toneText = {
    indigo: "text-indigo-600",
    green: "text-emerald-600",
    orange: "text-orange-600",
    blue: "text-blue-600",
    purple: "text-purple-600",
    rose: "text-rose-600",
  }[tone];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        {badge && (
          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">
            {badge}
          </span>
        )}
      </div>
      <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900">{value}</p>
      <p className={`mt-1 text-xs font-medium ${toneText}`}>{hint}</p>
    </div>
  );
}

function DailyBarChart({ daily }: { daily: DailySignupPoint[] }) {
  const maxVal = Math.max(...daily.map((d) => d.registrations), 1);

  return (
    <div>
      <div className="flex h-44 items-end gap-1.5 pt-4">
        {daily.map((day) => {
          const heightPct = Math.max(
            day.registrations > 0 ? 8 : 3,
            Math.round((day.registrations / maxVal) * 100)
          );
          return (
            <div
              key={day.date}
              className="group relative flex flex-1 flex-col items-center justify-end h-full"
              title={`${formatShortDay(day.date)}: ${day.registrations} signups`}
            >
              <div
                className={`w-full rounded-t-md transition-all ${day.registrations > 0
                  ? "bg-blue-600 group-hover:bg-blue-700"
                  : "bg-gray-200"
                  }`}
                style={{ height: `${heightPct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-gray-500">
        <span>{daily[0] ? formatShortDay(daily[0].date) : ""}</span>
        <span>{daily[14] ? formatShortDay(daily[14].date) : ""}</span>
        <span>{daily.at(-1) ? formatShortDay(daily.at(-1)!.date) : ""}</span>
      </div>
    </div>
  );
}

function MonthlyCurveChart({
  monthly,
  hasStoreData,
}: {
  monthly: AnalyticsMonth[];
  hasStoreData: boolean;
}) {
  const data = monthly.slice(-12);
  const width = 900;
  const height = 280;
  const padding = { top: 20, right: 24, bottom: 42, left: 42 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(
    ...data.flatMap((item) => [
      item.registeredUsers,
      item.discCompleted,
      item.challengesStarted,
      hasStoreData ? item.installs + item.appleInstalls : 0,
    ]),
    1
  );
  const x = (index: number) =>
    padding.left +
    (data.length === 1 ? chartWidth / 2 : (index / (data.length - 1)) * chartWidth);
  const y = (value: number) =>
    padding.top + chartHeight - (value / maxValue) * chartHeight;
  const points = (getValue: (item: AnalyticsMonth) => number) =>
    data.map((item, index) => `${x(index)},${y(getValue(item))}`).join(" ");

  if (!data.length) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500">
        No monthly history available yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="min-w-[680px] w-full"
        role="img"
        aria-label="Monthly platform growth curve"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const val = Math.round(maxValue * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y(maxValue * ratio)}
                y2={y(maxValue * ratio)}
                stroke="#e5e7eb"
                strokeDasharray="4 6"
              />
              <text
                x={padding.left - 8}
                y={y(maxValue * ratio) + 4}
                textAnchor="end"
                className="fill-gray-400 text-[10px]"
              >
                {val}
              </text>
            </g>
          );
        })}
        <polyline
          points={points((item) => item.registeredUsers)}
          fill="none"
          stroke="#2563eb"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={points((item) => item.discCompleted)}
          fill="none"
          stroke="#8b5cf6"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={points((item) => item.challengesStarted)}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {hasStoreData && (
          <polyline
            points={points((item) => item.installs + item.appleInstalls)}
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {data.map((item, index) => (
          <g key={item.month}>
            <circle cx={x(index)} cy={y(item.registeredUsers)} r="4.5" fill="#2563eb">
              <title>{`${formatMonth(item.month)}: ${item.registeredUsers} registered`}</title>
            </circle>
            <circle cx={x(index)} cy={y(item.discCompleted)} r="4" fill="#8b5cf6">
              <title>{`${formatMonth(item.month)}: ${item.discCompleted} DISC completed`}</title>
            </circle>
            <circle cx={x(index)} cy={y(item.challengesStarted)} r="4" fill="#f59e0b">
              <title>{`${formatMonth(item.month)}: ${item.challengesStarted} challenges started`}</title>
            </circle>
            {hasStoreData && (
              <circle cx={x(index)} cy={y(item.installs + item.appleInstalls)} r="4" fill="#10b981">
                <title>{`${formatMonth(item.month)}: ${item.installs + item.appleInstalls} store installs`}</title>
              </circle>
            )}
            <text
              x={x(index)}
              y={height - 14}
              textAnchor="middle"
              className="fill-gray-500 text-[11px]"
            >
              {formatMonth(item.month)}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-5 text-xs text-gray-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Registered users
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> DISC completed
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> 21-day challenges started
        </span>
        {hasStoreData && (
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Store installs
          </span>
        )}
      </div>
    </div>
  );
}

function RankedList({
  title,
  items,
  emptyLabel,
}: {
  title: string;
  items: RankedCatalogItem[];
  emptyLabel: string;
}) {
  const max = Math.max(...items.map((i) => i.count), 1);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">{emptyLabel}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-gray-900">{item.label}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${item.catalogVersion === "2030"
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-gray-100 text-gray-600"
                        }`}
                    >
                      {item.catalogVersion === "2030" ? "2030" : "Legacy"}
                    </span>
                  </div>
                  {item.subLabel && (
                    <p className="truncate text-xs text-gray-500">{item.subLabel}</p>
                  )}
                </div>
                <span className="font-semibold text-gray-900">{item.count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className={`h-full rounded-full ${item.catalogVersion === "2030" ? "bg-indigo-600" : "bg-slate-400"
                    }`}
                  style={{ width: `${Math.max(4, Math.round((item.count / max) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Sparkline({
  values,
  stroke = "#2563eb",
}: {
  values: number[];
  stroke?: string;
}) {
  if (!values.length) {
    return <div className="mt-3 h-10 rounded bg-gray-100/70" />;
  }
  const width = 220;
  const height = 44;
  const max = Math.max(...values, 1);
  const x = (i: number) => (values.length === 1 ? width / 2 : (i / (values.length - 1)) * width);
  const y = (v: number) => height - 4 - (v / max) * (height - 8);
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const area = `0,${height} ${line} ${width},${height}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-11 w-full overflow-visible">
      <polygon points={area} fill={stroke} fillOpacity="0.1" />
      <polyline
        points={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StoreStatCard({
  label,
  value,
  changePct,
  subtitle,
  series,
  stroke = "#0284c7",
}: {
  label: string;
  value: string;
  changePct?: number | null;
  subtitle?: string;
  series?: number[];
  stroke?: string;
}) {
  const formattedPct =
    changePct === null || changePct === undefined
      ? null
      : `${changePct >= 0 ? "+" : ""}${changePct}%`;

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
      <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">{label}</p>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="text-2xl font-bold text-gray-900">{value}</span>
        {formattedPct && (
          <span
            className={`text-xs font-semibold ${changePct! >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
          >
            {formattedPct}
          </span>
        )}
      </div>
      {subtitle && <p className="text-[11px] text-gray-500">{subtitle}</p>}
      {series && <Sparkline values={series} stroke={stroke} />}
    </div>
  );
}

export default function Analytics() {
  const analytics = useLoaderData<typeof loader>();
  const [chartTab, setChartTab] = useState<"daily" | "monthly">("daily");

  const hasStoreData = analytics.monthly.some(
    (m) => m.installs > 0 || m.appleInstalls > 0 || m.appleActiveUsers > 0
  );
  const totalStoreInstalls = analytics.monthly.reduce(
    (sum, m) => sum + m.installs + m.appleInstalls,
    0
  );

  const mtdLabel =
    analytics.mtdGrowth === null
      ? `${analytics.currentMonthMtd} this month`
      : `${analytics.mtdGrowth >= 0 ? "+" : ""}${analytics.mtdGrowth}% vs same period last month`;

  const funnelSteps = [
    { label: "Registered Accounts", count: analytics.funnel.registered, color: "bg-blue-600" },
    { label: "Onboarding Guide Completed", count: analytics.funnel.guideCompleted, color: "bg-indigo-600" },
    { label: "DISC Personality Completed", count: analytics.funnel.discCompleted, color: "bg-violet-600" },
    { label: "7P Coaching Started", count: analytics.funnel.quiz7pStarted, color: "bg-purple-600" },
    { label: "7P Coaching Completed (All 7)", count: analytics.funnel.quiz7pCompleted, color: "bg-fuchsia-600" },
    { label: "21-Day Challenge Started", count: analytics.funnel.challengesStarted, color: "bg-amber-500" },
    { label: "21-Day Challenge Completed", count: analytics.funnel.challengesCompleted, color: "bg-emerald-600" },
    { label: "VARK Test Completed", count: analytics.funnel.varkCompleted, color: "bg-teal-600" },
  ];

  const discTotal = Object.values(analytics.distributions.disc).reduce((a, b) => a + b, 0);
  const discItems = [
    { key: "R", label: "Red — Dominant (D)", count: analytics.distributions.disc.R, bar: "bg-red-500" },
    { key: "J", label: "Yellow — Influent (I)", count: analytics.distributions.disc.J, bar: "bg-yellow-400" },
    { key: "V", label: "Green — Stable (S)", count: analytics.distributions.disc.V, bar: "bg-green-500" },
    { key: "B", label: "Blue — Conscientious (C)", count: analytics.distributions.disc.B, bar: "bg-blue-500" },
  ];

  const varkTotal = Object.values(analytics.distributions.vark).reduce((a, b) => a + b, 0);
  const varkItems = [
    { key: "V", label: "Visual", count: analytics.distributions.vark.V, bar: "bg-sky-500" },
    { key: "A", label: "Auditory", count: analytics.distributions.vark.A, bar: "bg-indigo-500" },
    { key: "R", label: "Read / Write", count: analytics.distributions.vark.R, bar: "bg-amber-500" },
    { key: "K", label: "Kinesthetic", count: analytics.distributions.vark.K, bar: "bg-emerald-500" },
  ];

  const appleStatusLabel =
    analytics.apple.status === "connected"
      ? "Connected"
      : analytics.apple.status === "report-request-required"
        ? "Report request required"
        : analytics.apple.status === "report-pending"
          ? "Report generating (24-48h)"
          : "Not connected";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 font-semibold text-blue-700">
            +{analytics.signupsToday} today
          </span>
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-semibold text-indigo-700">
            +{analytics.signupsLast7Days} last 7d
          </span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
            +{analytics.signupsLast30Days} last 30d
          </span>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Users"
          value={analytics.totalUsers.toLocaleString()}
          hint={`+${analytics.signupsLast30Days} joined in last 30 days`}
          tone="blue"
          badge="MongoDB Live"
        />
        <MetricCard
          label="Month-to-Date Signups"
          value={analytics.currentMonthMtd.toLocaleString()}
          hint={`${mtdLabel} (${analytics.prevMonthMtd} prev MTD)`}
          tone={analytics.mtdGrowth !== null && analytics.mtdGrowth < 0 ? "orange" : "green"}
          badge={formatMonth(analytics.latestMonth)}
        />
        <MetricCard
          label="Active Learners (30d)"
          value={analytics.activeLearners30d.toLocaleString()}
          hint={`${pct(analytics.activeLearners30d, analytics.totalUsers)}% of total users completed tests/modules recently`}
          tone="purple"
        />
        <MetricCard
          label="Total Cash Revenue"
          value={`${analytics.revenue.totalRevenueDt.toLocaleString()} DT`}
          hint={`${analytics.revenue.certificatePaidCount} certs (${analytics.revenue.certificateRevenueDt} DT) + ${analytics.revenue.empoweringPaidCount} empowering (${analytics.revenue.empoweringRevenueDt} DT)`}
          tone="green"
          badge="Live Payments"
        />
      </div>

      {/* Growth Charts */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {chartTab === "daily" ? "Daily Registrations (Last 30 Days)" : "Monthly Platform Growth"}
            </h2>
            <p className="text-sm text-gray-500">
              {chartTab === "daily"
                ? "New accounts created per day over the past 30 days"
                : "Monthly signups, DISC completions, challenges started, and store installs"}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setChartTab("daily")}
              className={`rounded-lg px-3 py-1.5 transition ${chartTab === "daily" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                }`}
            >
              30-Day Daily
            </button>
            <button
              type="button"
              onClick={() => setChartTab("monthly")}
              className={`rounded-lg px-3 py-1.5 transition ${chartTab === "monthly" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                }`}
            >
              12-Month Trend
            </button>
          </div>
        </div>
        {chartTab === "daily" ? (
          <DailyBarChart daily={analytics.dailySignups} />
        ) : (
          <MonthlyCurveChart monthly={analytics.monthly} hasStoreData={hasStoreData} />
        )}
      </section>

      {/* Funnel + Distributions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">User Journey Conversion Funnel</h2>
          <p className="mt-1 text-sm text-gray-500">
            Drop-off and completion across onboarding, tests, coaching, and challenges
          </p>
          <div className="mt-5 space-y-3.5">
            {funnelSteps.map((step) => {
              const rate = pct(step.count, analytics.funnel.registered);
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-800">{step.label}</span>
                    <span className="font-semibold text-gray-900">
                      {step.count.toLocaleString()}{" "}
                      <span className="text-xs font-normal text-gray-500">({rate}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${step.color}`}
                      style={{ width: `${Math.max(step.count > 0 ? 2 : 0, rate)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">DISC &amp; VARK Breakdown</h2>
            <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  DISC ({discTotal} completed)
                </p>
                {discItems.map((item) => (
                  <div key={item.key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-gray-700">{item.label}</span>
                      <span className="font-semibold text-gray-900">
                        {item.count} ({pct(item.count, discTotal)}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full ${item.bar}`}
                        style={{ width: `${pct(item.count, discTotal)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  VARK ({varkTotal} completed)
                </p>
                {varkItems.map((item) => (
                  <div key={item.key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-gray-700">{item.label}</span>
                      <span className="font-semibold text-gray-900">
                        {item.count} ({pct(item.count, varkTotal)}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full ${item.bar}`}
                        style={{ width: `${pct(item.count, varkTotal)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">Authentication &amp; Profile Readiness</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 text-sm">
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Google</p>
                <p className="mt-1 text-xl font-bold text-gray-900">{analytics.googleLoginUsers}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Apple</p>
                <p className="mt-1 text-xl font-bold text-gray-900">{analytics.appleLoginUsers}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Email / Password</p>
                <p className="mt-1 text-xl font-bold text-gray-900">{analytics.emailPasswordUsers}</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700">Valid Phone Number</p>
                <p className="mt-1 text-xl font-bold text-emerald-900">
                  {analytics.validPhoneUsers}{" "}
                  <span className="text-xs font-medium">
                    ({pct(analytics.validPhoneUsers, analytics.totalUsers)}%)
                  </span>
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Top Domains & Specialties */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RankedList
          title="Top 10 Target Domains"
          items={analytics.topDomains}
          emptyLabel="No target domain selections recorded yet."
        />
        <RankedList
          title="Top 10 Target Specialties"
          items={analytics.topSpecialties}
          emptyLabel="No target specialty selections recorded yet."
        />
      </div>

      {/* Store Acquisition & Performance (Apple App Store & Google Play Console) */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Store Performance (Apple App Store &amp; Google Play — Last 28 Days)
            </h2>
            <p className="text-sm text-gray-500">
              Downloads, impressions, page views, conversion rate, active devices, and updates
            </p>
          </div>
          {hasStoreData && (
            <div className="flex gap-3 text-xs font-semibold">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                Store Installs: {totalStoreInstalls.toLocaleString()}
              </span>
              <span className="rounded-full bg-orange-50 px-3 py-1 text-orange-700">
                Apple Active: {analytics.appleActiveUsers.toLocaleString()} • Sessions:{" "}
                {analytics.appleSessions.toLocaleString()}
              </span>
            </div>
          )}
        </div>
        {analytics.storeApiError && (
          <p className="text-xs text-amber-700">
            Store sync notice: {analytics.storeApiError}
          </p>
        )}

        {/* Apple Acquisition */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-gray-900">Apple App Store — Acquisition</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${analytics.apple.status === "connected"
                ? "bg-green-100 text-green-700"
                : "bg-orange-100 text-orange-700"
                }`}
            >
              {appleStatusLabel}
            </span>
          </div>
          {analytics.apple.summary28d ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <StoreStatCard
                label="First-Time Downloads"
                value={analytics.apple.summary28d.firstTimeDownloads.toLocaleString()}
                changePct={analytics.apple.summary28d.firstTimeDownloadsChangePct}
                series={analytics.apple.summary28d.daily.map((d) => d.firstTimeDownloads)}
                stroke="#0284c7"
              />
              <StoreStatCard
                label="Redownloads"
                value={analytics.apple.summary28d.redownloads.toLocaleString()}
                changePct={analytics.apple.summary28d.redownloadsChangePct}
                series={analytics.apple.summary28d.daily.map((d) => d.redownloads)}
                stroke="#0284c7"
              />
              <StoreStatCard
                label="Conversion Rate"
                value={`${analytics.apple.summary28d.conversionRate}%`}
                changePct={analytics.apple.summary28d.conversionRateChangePct}
                subtitle="Downloads / Impressions"
                series={analytics.apple.summary28d.daily.map((d) =>
                  d.impressions > 0 ? Math.round((d.firstTimeDownloads / d.impressions) * 100) : 0
                )}
                stroke="#0284c7"
              />
              <StoreStatCard
                label="Impressions"
                value={analytics.apple.summary28d.impressions.toLocaleString()}
                changePct={analytics.apple.summary28d.impressionsChangePct}
                stroke="#0284c7"
              />
              <StoreStatCard
                label="Product Page Views"
                value={analytics.apple.summary28d.productPageViews.toLocaleString()}
                changePct={analytics.apple.summary28d.productPageViewsChangePct}
                stroke="#0284c7"
              />
              <StoreStatCard
                label="Updates"
                value={analytics.apple.summary28d.updates.toLocaleString()}
                changePct={analytics.apple.summary28d.updatesChangePct}
                stroke="#0284c7"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-orange-200 bg-orange-50/50 p-4 text-sm text-orange-800">
              {analytics.apple.error ||
                (analytics.apple.status === "report-request-required"
                  ? "Enable an ongoing App Analytics report request in App Store Connect."
                  : "Connect an Admin / App Manager App Store Connect API key + numeric APPLE_APP_ID on juniorCvBackend to display First-Time Downloads, Redownloads, Conversion Rate, Impressions, Product Page Views, and Updates.")}
            </div>
          )}
        </div>

        {/* Google Play Performance */}
        <div className="space-y-3 pt-2 border-t border-gray-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-gray-900">Google Play — Performance</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${analytics.googlePlay.configured && !analytics.googlePlay.error
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
                }`}
            >
              {analytics.googlePlay.configured && !analytics.googlePlay.error
                ? "Connected"
                : "Needs Service Account"}
            </span>
          </div>
          {analytics.googlePlay.summary28d ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <StoreStatCard
                label="Store Impressions"
                value={analytics.googlePlay.summary28d.impressions.toLocaleString()}
                changePct={analytics.googlePlay.summary28d.impressionsChangePct}
                series={analytics.googlePlay.summary28d.daily.map((d) => d.impressions)}
                stroke="#10b981"
              />
              <StoreStatCard
                label="Device Acquisitions"
                value={analytics.googlePlay.summary28d.acquisitions.toLocaleString()}
                changePct={analytics.googlePlay.summary28d.acquisitionsChangePct}
                series={analytics.googlePlay.summary28d.daily.map((d) => d.acquisitions || d.installs)}
                stroke="#10b981"
              />
              <StoreStatCard
                label="Daily Installs (28d)"
                value={analytics.googlePlay.summary28d.installs.toLocaleString()}
                changePct={analytics.googlePlay.summary28d.installsChangePct}
                series={analytics.googlePlay.summary28d.daily.map((d) => d.installs)}
                stroke="#10b981"
              />
              <StoreStatCard
                label="Active Devices"
                value={analytics.googlePlay.summary28d.activeDevices.toLocaleString()}
                changePct={analytics.googlePlay.summary28d.activeDevicesChangePct}
                series={analytics.googlePlay.summary28d.daily.map((d) => d.activeDevices)}
                stroke="#10b981"
              />
              <StoreStatCard
                label="Updates (28d)"
                value={analytics.googlePlay.summary28d.updates.toLocaleString()}
                changePct={analytics.googlePlay.summary28d.updatesChangePct}
                subtitle={`Conv: ${analytics.googlePlay.summary28d.conversionRate}%`}
                series={analytics.googlePlay.summary28d.daily.map((d) => d.updates)}
                stroke="#10b981"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/50 p-4 text-sm text-amber-900">
              {analytics.googlePlay.error ||
                "Set GOOGLE_SERVICE_ACCOUNT_JSON on juniorCvBackend (with Storage Object Viewer access to your Play Console GCS bucket) to display Impressions, Device Acquisitions, Daily Installs, Active Devices, and Updates."}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
