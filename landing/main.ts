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

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 1) Highlight the install card for the visitor's platform. */
const ua = navigator.userAgent;
const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(ua);
if (isIOS) root.dataset.device = 'ios';
else if (isAndroid) root.dataset.device = 'android';

/* 2) "Telefonuna ekle" — smooth scroll to the instructions and move focus there. */
document.querySelectorAll<HTMLAnchorElement>('[data-scroll-install]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = document.getElementById('kurulum');
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    const heading = document.getElementById('install-title');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    history.replaceState(null, '', '#kurulum');
  });
});

/* 3) Real install button — only if the browser fires `beforeinstallprompt`.
      The manifest scope is /app/, so on "/" most browsers won't fire it; the manual
      instructions stay visible either way, the button is a bonus. */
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

/* 4) Gentle scroll reveal (skipped for reduced motion / old browsers; content is visible without JS). */
if (!reduceMotion && 'IntersectionObserver' in window) {
  const targets = document.querySelectorAll<HTMLElement>('.feature, .howto, .privacy__inner, .closer__inner');
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.08 },
  );
  root.classList.add('js-reveal');
  targets.forEach((el) => {
    el.classList.add('reveal');
    io.observe(el);
  });
}
