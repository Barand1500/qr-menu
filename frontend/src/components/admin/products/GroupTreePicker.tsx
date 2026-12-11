import { useState } from 'react';
import { Search } from 'lucide-react';
import type { Group } from './types';

const norm = (s: string) => s.toLocaleLowerCase('tr').trim();

export default function GroupTreePicker({
  groups,
  selectedId,
  onSelect,
}: {
  groups: Group[];
  /** Seçili grup id'si; boşsa "Tüm Ürünler". */
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const q = norm(query);
  const visible = groups.filter((g) => norm(g.name).includes(q));

  return (
    <div className="apg">
      {groups.length > 8 && (
        <label className="apg-search">
          <Search size={16} aria-hidden="true" />
          <input
            aria-label="Kategori bul"
            placeholder="Kategori Ara"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}

      {!q && (
        <button type="button" className="apg-all" aria-pressed={!selectedId} onClick={() => onSelect('')}>
          <span className="apg-name">Tüm Ürünler</span>
        </button>
      )}

      <ul className="apg-tree">
        {visible.map((group) => (
          <li key={group.id} className="apg-node">
            <button type="button" className="apg-main" aria-pressed={selectedId === String(group.id)} onClick={() => onSelect(String(group.id))}>
              <span className="apg-name">{group.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {!visible.length && <p className="apg-empty">Bu aramaya uyan kategori yok.</p>}
    </div>
  );
}
