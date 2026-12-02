import { useState } from 'react';
import { LayoutGrid, Search } from 'lucide-react';
import { imageUrl } from '@/lib/api';
import type { Group } from './types';

const norm = (s: string) => s.toLocaleLowerCase('tr').trim();

function Thumb({ group }: { group: Group }) {
  const [broken, setBroken] = useState(false);
  return group.imageUrl && !broken ? (
    <img className="apg-thumb" src={imageUrl(group.imageUrl)} alt="" loading="lazy" onError={() => setBroken(true)} />
  ) : (
    <span className="apg-thumb apg-letter" style={{ ['--h' as string]: (group.id * 47) % 360 }} aria-hidden="true">
      {group.name.trim().charAt(0).toLocaleUpperCase('tr')}
    </span>
  );
}

export default function GroupTreePicker({
  groups,
  selectedId,
  onSelect,
}: {
  groups: Group[];
  /** Seçili grup id'si; boşsa "Tüm ürünler". */
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const total = groups.some((g) => g.productCount != null)
    ? groups.reduce((sum, group) => sum + (group.productCount ?? 0), 0)
    : null;
  const q = norm(query);
  const visible = groups.filter((g) => norm(g.name).includes(q));

  const count = (g: Group) => (g.productCount != null ? <em>{g.productCount}</em> : null);

  return (
    <div className="apg">
      {groups.length > 8 && (
        <label className="apg-search">
          <Search size={16} aria-hidden="true" />
          <input
            aria-label="Grup bul"
            placeholder="Grup ara"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}

      {!q && (
        <button type="button" className="apg-all" aria-pressed={!selectedId} onClick={() => onSelect('')}>
          <span className="apg-thumb apg-allicon" aria-hidden="true">
            <LayoutGrid size={17} />
          </span>
          <span className="apg-name">Tüm ürünler</span>
          {total != null && <em>{total}</em>}
        </button>
      )}

      <ul className="apg-tree">
        {visible.map((group) => (
          <li key={group.id} className="apg-node">
            <button type="button" className="apg-main" aria-pressed={selectedId === String(group.id)} onClick={() => onSelect(String(group.id))}>
              <Thumb group={group} />
              <span className="apg-name">{group.name}</span>
              {count(group)}
            </button>
          </li>
        ))}
      </ul>
      {!visible.length && <p className="apg-empty">Bu aramaya uyan grup yok.</p>}
    </div>
  );
}
