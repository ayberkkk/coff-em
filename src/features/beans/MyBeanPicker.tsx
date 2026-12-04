// Günlük formunda "Kahvelerimden seç" (yalnızca bitmemiş kahveler varsa görünür).
import { useState } from 'react';
import type { Bean } from '../../content/types';
import { useBeans } from '../../hooks/useBeans';
import { ROAST_SHORT, getRegion } from './defaults';

const selectCls =
  'w-full min-h-12 rounded-lg border-2 border-outline bg-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-lg text-on-surface focus:outline-2 focus:outline-secondary';

export function MyBeanPicker({ id, onPick }: { id: string; onPick: (b: Bean) => void }) {
  const beans = useBeans()?.filter((b) => !b.finished);
  const [value, setValue] = useState('');
  if (!beans?.length) return null;
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-sm text-on-surface-variant">Kahvelerimden seç</label>
      <select
        id={id}
        className={selectCls}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          const b = beans.find((x) => x.id === e.target.value);
          if (b) onPick(b);
        }}
      >
        <option value="">Seç…</option>
        {beans.map((b) => (
          <option key={b.id} value={b.id}>
            {[b.name, getRegion(b.regionId)?.name, ROAST_SHORT[b.roast]].filter(Boolean).join(' · ')}
          </option>
        ))}
      </select>
    </div>
  );
}
