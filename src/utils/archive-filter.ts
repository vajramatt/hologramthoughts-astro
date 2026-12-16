// Archive filtering — pure, shared by the archive page script and tests.

export interface ArchiveFilters {
  type: string; // 'all' or a content type
  cat: string;  // 'all' or a category slug
  year: string;
  length: string;
  q: string;    // free text, matched against title + themes
}

export interface ArchiveRowData {
  type: string;
  year: string;
  minutes: number;
  cats: string[]; // category slugs
  text: string;   // lowercase searchable text (title + theme names)
}

export const EMPTY_FILTERS: ArchiveFilters = { type: 'all', cat: 'all', year: 'all', length: 'all', q: '' };

export const normalizeText = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

export function matchesFilters(row: ArchiveRowData, f: ArchiveFilters): boolean {
  if (f.type !== 'all' && row.type !== f.type) return false;
  if (f.cat !== 'all' && !row.cats.includes(f.cat)) return false;
  if (f.year !== 'all' && row.year !== f.year) return false;
  const length = row.minutes <= 3 ? 'short' : row.minutes <= 10 ? 'medium' : 'long';
  if (f.length !== 'all' && f.length !== length) return false;
  const terms = normalizeText(f.q).split(' ').filter(Boolean);
  return terms.every((t) => row.text.includes(t));
}

export function parseFilters(search: string): ArchiveFilters {
  const p = new URLSearchParams(search);
  return {
    type: p.get('type') || 'all',
    cat: p.get('cat') || 'all',
    year: p.get('year') || 'all',
    length: p.get('length') || 'all',
    q: p.get('q') || '',
  };
}

export function serializeFilters(f: ArchiveFilters): string {
  const p = new URLSearchParams();
  if (f.type !== 'all') p.set('type', f.type);
  if (f.cat !== 'all') p.set('cat', f.cat);
  if (f.year !== 'all') p.set('year', f.year);
  if (f.length !== 'all') p.set('length', f.length);
  if (f.q.trim()) p.set('q', f.q.trim());
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const isFiltered = (f: ArchiveFilters) => serializeFilters(f) !== '';
