// Coff'em landing — tiny vanilla entry (no React). Vite bundles fonts + CSS from here.
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/source-code-pro/600.css';
import './landing.css';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    __coffem?: boolean;
  }
}

window.__coffem = true; // index.html'deki güvenlik zamanlayıcısı: bu modül yüklendi.

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const motion = root.classList.contains('motion');

/* 1) Ziyaretçinin platformuna ait kurulum kartını öne çıkar. */
const ua = navigator.userAgent;
const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (isIOS) root.dataset.device = 'ios';
else if (/Android/i.test(ua)) root.dataset.device = 'android';

/* 2) Sayfa içi bağlantılar: kaydırdıktan sonra odağı hedef bölümün başlığına taşı (klavye/ekran okuyucu). */
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a || a.classList.contains('skip-link')) return;
  const id = a.getAttribute('href')!.slice(1);
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  const heading = target.querySelector<HTMLElement>('h1, h2') ?? target;
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
  history.replaceState(null, '', id === 'top' ? location.pathname : `#${id}`);
});

/* 3) Gerçek kurulum düğmesi — yalnızca tarayıcı `beforeinstallprompt` verirse. */
const autoBox = document.getElementById('install-auto');
const installBtn = document.getElementById('install-btn');
const status = document.getElementById('install-status');
let deferred: BeforeInstallPromptEvent | null = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as BeforeInstallPromptEvent;
  if (autoBox) autoBox.hidden = false;
});

installBtn?.addEventListener('click', async () => {
  if (!deferred) return;
  const evt = deferred;
  deferred = null;
  try {
    await evt.prompt();
    const { outcome } = await evt.userChoice;
    if (status) status.textContent = outcome === 'accepted' ? 'Harika! Coff’em ana ekranına ekleniyor.' : 'Sorun değil, istediğin zaman aşağıdaki adımlarla ekleyebilirsin.';
  } catch {
    if (status) status.textContent = 'Doğrudan kurulum açılamadı; aşağıdaki adımları izleyebilirsin.';
  }
  if (autoBox) autoBox.hidden = true;
});

window.addEventListener('appinstalled', () => {
  if (autoBox) autoBox.hidden = true;
  if (status) status.textContent = 'Coff’em yüklendi. Ana ekranından açabilirsin ☕';
});

/* 4) Başlık çubuğu: kaydırınca gölge. */
const header = document.querySelector<HTMLElement>('[data-header]');
const onScrollHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
onScrollHeader();
window.addEventListener('scroll', onScrollHeader, { passive: true });

if (motion && !reduceMotion) {
  /* 5) Kaydırınca beliren bölümler. */
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
        entry.target.querySelectorAll<HTMLElement>('[data-count]').forEach(countUp);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  /* 6) Sayaç: 0'dan hedefe (genişlik sabit, CLS yok). */
  function countUp(el: HTMLElement) {
    const to = Number(el.dataset.count);
    const start = performance.now();
    const dur = 1100;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* 7) Yavaş paralaks: yalnızca görünürdeki öğeler, rAF ile tek yazma. */
  const items = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
  const visible = new Set<HTMLElement>();
  const pio = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target as HTMLElement) : visible.delete(e.target as HTMLElement);
    schedule();
  });
  items.forEach((el) => pio.observe(el));
  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const vh = window.innerHeight;
      for (const el of visible) {
        const r = el.getBoundingClientRect();
        const offset = r.top + r.height / 2 - vh / 2; // merkezden uzaklık
        const y = Math.max(-60, Math.min(60, -offset * Number(el.dataset.parallax)));
        el.style.setProperty('--py', `${y.toFixed(1)}px`);
      }
    });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
}

export {};
