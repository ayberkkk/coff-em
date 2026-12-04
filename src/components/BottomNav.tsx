import { NavLink } from 'react-router';
import { Icon, type IconName } from './Icon';

const items: { to: string; label: string; icon: IconName; end?: boolean; center?: boolean }[] = [
  { to: '/', label: 'Ana', icon: 'home', end: true },
  { to: '/rehber', label: 'Rehber', icon: 'menu_book' },
  { to: '/oner', label: 'Ne içsek?', icon: 'local_cafe', center: true },
  { to: '/gunluk', label: 'Günlük', icon: 'book_2' },
  { to: '/ben', label: 'Ben', icon: 'person' },
];

/**
 * Yüzen koyu hap menü: etkin sekme krem hap; ortada "Ne içsek?" krema bir jeton (etkinken terrakota
 * ve eğik), ikonu hafifçe sallanır.
 */
export function BottomNav() {
  return (
    <nav aria-label="Alt menü"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md px-3 pb-[calc(10px+env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto grid grid-cols-5 items-end rounded-full border-2 border-[#3a2b22] bg-[#0e0a08]/95 px-1.5 py-1.5 shadow-[0_12px_30px_-10px_rgb(0_0_0/0.7)] backdrop-blur">
        {items.map((it) =>
          it.center ? (
            <NavLink key={it.to} to={it.to} end={it.end} aria-label={it.label}
              className="group relative flex min-h-[56px] flex-col items-center justify-end">
              {({ isActive }) => (
                <>
                  <span aria-hidden="true"
                    className={`press absolute -top-7 inline-flex h-[58px] w-[58px] items-center justify-center rounded-full border-[2.5px] border-[#1e1410] shadow-[3px_3px_0_#000] ${
                      isActive ? 'rotate-[-10deg] bg-[#e2683c] text-[#1e1410]' : 'bg-[#f2b45a] text-[#1e1410]'}`}>
                    <Icon name={it.icon} filled className="wobble text-[28px]" />
                  </span>
                  <span className={`pb-1 font-label text-[11px] font-bold leading-none ${isActive ? 'text-[#f2b45a]' : 'text-[#f7eedf]'}`}>{it.label}</span>
                </>
              )}
            </NavLink>
          ) : (
            <NavLink key={it.to} to={it.to} end={it.end}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-full font-label text-[11px] font-semibold leading-none transition duration-state-change ${
                  isActive ? 'bg-[#f7eedf] text-[#1e1410]' : 'text-[#c9b8a6] hover:text-[#f7eedf]'}`}>
              {({ isActive }) => (
                <>
                  <Icon name={it.icon} filled={isActive} className="text-[22px]" />
                  <span>{it.label}</span>
                </>
              )}
            </NavLink>
          ),
        )}
      </div>
    </nav>
  );
}
