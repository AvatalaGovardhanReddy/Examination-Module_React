import { useMemo, useState } from 'react';

// Filters `rows` to those where getRowText(row) includes the query
// (case-insensitive) — the idiomatic React equivalent of the old app's
// liveSearchTable() DOM-hiding hack (used because that app had no
// state-driven re-render). Same visible behavior: live filtering as you
// type, every visible column searched, no lost input focus (controlled
// input) — just implemented as a normal filtered render instead of a DOM
// patch after the fact.
export function useTableSearch(rows, getRowText) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => getRowText(row).toLowerCase().includes(q));
  }, [rows, query, getRowText]);
  return { query, setQuery, filtered };
}
