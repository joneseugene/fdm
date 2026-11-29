/** Dashboard time periods. Client-safe. Times are UTC (the ministry's HQ is in The Gambia, UTC+0). */

export const PERIODS = ["today", "7d", "30d", "90d", "12m"] as const;
export type Period = (typeof PERIODS)[number];
export const DEFAULT_PERIOD: Period = "30d";

export const PERIOD_LABELS: Record<Period, { tiny: string; short: string; long: string; previous: string }> = {
  today: { tiny: "Today", short: "Today", long: "Today", previous: "yesterday" },
  "7d": { tiny: "7D", short: "7 days", long: "Last 7 days", previous: "previous 7 days" },
  "30d": { tiny: "30D", short: "30 days", long: "Last 30 days", previous: "previous 30 days" },
  "90d": { tiny: "90D", short: "90 days", long: "Last 90 days", previous: "previous 90 days" },
  "12m": { tiny: "12M", short: "12 months", long: "Last 12 months", previous: "previous 12 months" },
};

export const parsePeriod = (value: unknown): Period =>
  PERIODS.includes(value as Period) ? (value as Period) : DEFAULT_PERIOD;

export type Bucket = { start: Date; end: Date; label: string; tooltip: string };

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { timeZone: "UTC", ...o });

/**
 * The period's range, the same-length range before it (for comparisons), and
 * chart buckets: hours for today, days up to 30 days, weeks for 90 days,
 * months for 12 months.
 */
export function periodRange(period: Period, now = new Date()) {
  const today = startOfDay(now);
  let from: Date;
  let buckets: Bucket[] = [];

  if (period === "today") {
    from = today;
    buckets = Array.from({ length: 24 }, (_, h) => {
      const start = new Date(today.getTime() + h * 3_600_000);
      const hh = String(h).padStart(2, "0");
      return { start, end: new Date(start.getTime() + 3_600_000), label: `${hh}:00`, tooltip: `${hh}:00–${hh}:59` };
    });
  } else if (period === "12m") {
    from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    buckets = Array.from({ length: 12 }, (_, i) => {
      const start = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i, 1));
      const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
      return { start, end, label: fmt(start, { month: "short" }), tooltip: fmt(start, { month: "long", year: "numeric" }) };
    });
  } else {
    const days = period === "7d" ? 7 : period === "30d" ? 30 : 90;
    from = new Date(today.getTime() - (days - 1) * DAY);
    const step = period === "90d" ? 7 : 1;
    for (let t = from.getTime(); t <= today.getTime(); t += step * DAY) {
      const start = new Date(t);
      const end = new Date(Math.min(t + step * DAY, today.getTime() + DAY));
      const label = period === "7d" ? fmt(start, { weekday: "short" }) : fmt(start, { day: "numeric", month: "short" });
      const tooltip =
        step === 1
          ? fmt(start, { weekday: "long", day: "numeric", month: "long" })
          : `${fmt(start, { day: "numeric", month: "short" })} – ${fmt(new Date(end.getTime() - DAY), { day: "numeric", month: "short" })}`;
      buckets.push({ start, end, label, tooltip });
    }
  }

  // Compare like with like: the same stretch of time one period earlier
  // (today so far vs yesterday up to this time).
  const span = { today: 1, "7d": 7, "30d": 30, "90d": 90, "12m": 365 }[period] * DAY;
  return {
    from,
    to: now,
    previousFrom: new Date(from.getTime() - span),
    previousTo: new Date(now.getTime() - span),
    buckets,
  };
}
