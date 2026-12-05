// Coff'em landing — tiny vanilla entry (no React). Vite bundles fonts + CSS from here.
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/unbounded';
import './landing.css';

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

/* 3) "Bugün ne içsem?" — önce mutfak, sonra sorular (yakına gelince yüklenir). */
const suggestHost = document.querySelector<HTMLElement>('[data-suggest]');
if (suggestHost) {
  const load = async () => { const { mountSuggest } = await import('./suggest'); mountSuggest(suggestHost); };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); void load(); } }, { rootMargin: '800px 0px' });
    io.observe(suggestHost);
  } else void load();
}

/* 4) Başlık çubuğu: kaydırınca ince çizgi. */
const header = document.querySelector<HTMLElement>('[data-header]');
const onScrollHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
onScrollHeader();
window.addEventListener('scroll', onScrollHeader, { passive: true });

/* 4b) Kahve haritası: görünüme yaklaşınca yüklenir (ülke sınırları ayrı parça) */
const originsHost = document.querySelector<HTMLElement>('[data-origins-map]');
if (originsHost) {
  const load = async () => {
    const [{ mountWorldMap }, { regions }, { miniCard }] = await Promise.all([
      import('../src/art/worldMap'), import('../src/content/regions'), import('../src/features/guide/lib/origin'),
    ]);
    originsHost.innerHTML = '';
    await mountWorldMap(originsHost, {
      regions, selected: 'etiyopya',
      card: (id) => { const r = regions.find((x) => x.id === id); return r ? miniCard(r) : ''; },
    });
    originsHost.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-card-more]');
      if (b) location.href = `/rehber/#bolgeler/${b.dataset.cardMore}`;
    });
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); void load(); } }, { rootMargin: '600px 0px' });
    io.observe(originsHost);
  } else void load();
}

/* 5) Kaydırma ilerlemesi + alt bilgideki dev kelime */
const giant = document.querySelector<HTMLElement>('[data-giant]');
const heroEl = document.querySelector<HTMLElement>('.hero');
const drifts = [...document.querySelectorAll<HTMLElement>('.drift__b')];
let ticking = false;
const onScroll = () => {
  ticking = false;
  const max = root.scrollHeight - window.innerHeight;
  root.style.setProperty('--sp', String(max > 0 ? window.scrollY / max : 0));
  if (motion && !reduceMotion) {
    const hp = Math.min(1, Math.max(0, window.scrollY / (heroEl?.offsetHeight || window.innerHeight)));
    heroEl?.style.setProperty('--hp', hp.toFixed(3));
    drifts.forEach((d) => {
      const r = d.parentElement!.getBoundingClientRect();
      const k = (window.innerHeight / 2 - (r.top + r.height / 2));
      d.style.setProperty('--dy', `${(k * Number(d.style.getPropertyValue('--s'))).toFixed(1)}px`);
    });
  }
  if (giant && motion) {
    const r = giant.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (r.height + window.innerHeight * 0.4)));
    giant.style.setProperty('--gp', p.toFixed(3));
  }
};
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

if (motion && !reduceMotion) {
  /* 5b) Başlıkları kelimelere, dev kelimeyi harflere böl (ekran okuyucu tam metni okur) */
  const splitInto = (el: HTMLElement, by: 'word' | 'char') => {
    el.setAttribute('aria-label', el.textContent?.replace(/\s+/g, ' ').trim() ?? '');
    let n = 0;
    const wrap = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        const parts = by === 'word' ? (node.textContent ?? '').split(/(\s+)/) : [...(node.textContent ?? '')];
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(' '); continue; }
          const w = document.createElement('span');
          w.className = 'w';
          w.setAttribute('aria-hidden', 'true');
          const wi = document.createElement('span');
          wi.className = 'wi';
          wi.style.setProperty('--wi', String(n++));
          wi.textContent = part;
          w.append(wi);
          frag.append(w);
        }
        node.parentNode?.replaceChild(frag, node);
      } else if (node.nodeName !== 'BR') [...node.childNodes].forEach(wrap);
    };
    [...el.childNodes].forEach(wrap);
  };
  document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => { splitInto(el, 'word'); el.classList.add('split'); });
  if (giant) { splitInto(giant, 'char'); giant.classList.add('split'); }

  /* 6) Belirme */
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  document.querySelectorAll('.reveal, .split, .note').forEach((el) => io.observe(el));
  // Kırpılmış (clip-path) öğe kendisi gözlenemez: listeyi gözle, kartları açtır.
  const shots = document.querySelector('.shots');
  if (shots) new IntersectionObserver(([en], o) => {
    if (!en.isIntersecting) return;
    shots.querySelectorAll('.shot').forEach((el) => el.classList.add('is-in'));
    o.disconnect();
  }, { threshold: 0.1 }).observe(shots);

  /* 6b) Adım fotoğraflarındaki sayaç rozetleri görünürken geri sayar */
  const fmt = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  document.querySelectorAll<HTMLElement>('[data-count-down]').forEach((el) => {
    const total = Number(el.dataset.countDown);
    let left = total;
    let timer = 0;
    new IntersectionObserver(([en]) => {
      window.clearInterval(timer);
      if (!en.isIntersecting) return;
      left = total;
      timer = window.setInterval(() => {
        left = left <= 0 ? total : left - 1;
        el.textContent = fmt(left);
        el.classList.toggle('is-zero', left === 0);
      }, 1000);
    }).observe(el.closest('.shots') ?? el);
  });

  /* 7) İnce işaretçide: yüzen kartlar ve kemer fareye hafifçe eşlik eder, düğmeler mıknatıs gibi */
  if (window.matchMedia('(pointer: fine)').matches) {
    const hero = document.querySelector<HTMLElement>('.hero');
    const cards = [...document.querySelectorAll<HTMLElement>('.fcard')];
    const arch = document.querySelector<HTMLElement>('[data-arch]');
    hero?.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cards.forEach((c, i) => {
        const k = (i + 1) * 14;
        c.style.setProperty('--px', `${(x * k).toFixed(1)}px`);
        c.style.setProperty('--py', `${(y * k).toFixed(1)}px`);
      });
      if (arch) arch.style.transform = `translate(${(x * -10).toFixed(1)}px, ${(y * -10).toFixed(1)}px)`;
      document.querySelectorAll<HTMLElement>('[data-depth]').forEach((b) => {
        const d = Number(b.dataset.depth);
        b.style.setProperty('--bx', `${(x * d).toFixed(1)}px`);
        b.style.setProperty('--by', `${(y * d).toFixed(1)}px`);
      });
    });
    document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        c.style.setProperty('--tx', `${(y * -10).toFixed(2)}deg`);
        c.style.setProperty('--ty', `${(x * 12).toFixed(2)}deg`);
      });
      c.addEventListener('pointerleave', () => { c.style.removeProperty('--tx'); c.style.removeProperty('--ty'); });
    });
    document.querySelectorAll<HTMLElement>('[data-magnet]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
}

export {};
