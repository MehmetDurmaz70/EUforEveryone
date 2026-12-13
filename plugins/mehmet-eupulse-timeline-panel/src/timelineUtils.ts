export interface WireItem {
  id: string;
  institution: string;
  institutionName: string;
  title: string;
  description: string;
  fullText?: string;
  url: string;
  publishedAt: number;
  countries: string[];
  countryNames: string[];
  geoScope?: string;
  region: string;
  regions?: string[];
  policyArea: string;
  procedureRef?: string;
}

export interface DayBucket {
  key: string;
  label: string;
  items: WireItem[];
}

export function groupChronologicallyByDay(items: WireItem[], nowMs = Date.now()): DayBucket[] {
  const sorted = [...items].sort((a, b) => b.publishedAt - a.publishedAt);
  const todayStart = new Date(nowMs);
  todayStart.setHours(0, 0, 0, 0);
  const todayMs = todayStart.getTime();
  const yesterdayMs = todayMs - 86_400_000;

  const map = new Map<string, DayBucket>();

  for (const item of sorted) {
    const d = new Date(item.publishedAt);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    let key: string;
    let label: string;

    if (dayStart >= todayMs) {
      key = 'today';
      label = `Today · ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} (Hour by Hour)`;
    } else if (dayStart >= yesterdayMs) {
      key = 'yesterday';
      label = `Yesterday · ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      label = d.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }

    if (!map.has(key)) {
      map.set(key, { key, label, items: [] });
    }
    map.get(key)!.items.push(item);
  }

  return Array.from(map.values());
}

export function formatClockBadge(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDwTimeLabel(ts: number, nowMs = Date.now()): string {
  const diffMin = Math.max(0, Math.round((nowMs - ts) / 60_000));
  if (diffMin < 60) return `${Math.max(1, diffMin)} minutes ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? '' : 's'} ago`;
  return new Date(ts).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function quickClientSummary(title: string, description: string): string {
  const cleaned = (description || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return title;
  const sents = (cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleaned])
    .map((s) => s.trim())
    .filter((s) => s.length > 20 && s.toLowerCase() !== title.toLowerCase());
  return (sents.slice(0, 2).join(' ') || cleaned).slice(0, 260);
}
