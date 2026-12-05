// Günlük formunda "Kahvelerimden seç" (yalnızca bitmemiş kahveler varsa görünür).
import { useState } from 'react';
import type { Bean } from '../../content/types';
import { useBeans } from '../../hooks/useBeans';
import { ROAST_SHORT, getRegion } from './defaults';

const selectCls = 'field'; // Espresso Noir girdi kutusu (src/styles/global.css)

export function MyBeanPicker({ id, onPick }: { id: string; onPick: (b: Bean) => void }) {
  const beans = useBeans()?.filter((b) => !b.finished);
  const [value, setValue] = useState('');
  if (!beans?.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[13px] font-medium text-text-2">Kahvelerimden seç</label>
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
