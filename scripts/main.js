import { installSprings } from './springs.js';
import { installAudio } from './soundtrack.js';

const root = document.documentElement;
const header = document.querySelector('.header');
const themeButton = document.querySelector('.theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const contactAddress = ''; // Set when the portfolio's contact address is approved.
const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  },
};

const notice = document.querySelector('.notice');
let noticeTimeout;
function announce(message) {
  clearTimeout(noticeTimeout);
  notice.textContent = message;
  noticeTimeout = setTimeout(() => { notice.textContent = ''; }, 2900);
}

let themeIsManual = ['light', 'dark'].includes(storage.get('sushi.theme'));
let selectedTheme = root.dataset.theme;
let themeTransition;
function setTheme(theme) {
  root.dataset.theme = theme;
  themeButton.setAttribute('aria-pressed', String(theme === 'dark'));
}
setTheme(selectedTheme);

systemTheme.addEventListener('change', ({ matches }) => {
  if (themeIsManual) return;
  selectedTheme = matches ? 'dark' : 'light';
  setTheme(selectedTheme);
});

themeButton.addEventListener('click', () => {
  selectedTheme = selectedTheme === 'dark' ? 'light' : 'dark';
  themeIsManual = true;
  storage.set('sushi.theme', selectedTheme);
  if (reducedMotion.matches || !document.startViewTransition) {
    setTheme(selectedTheme);
    return;
  }

  themeTransition?.skipTransition();
  const origin = themeButton.getBoundingClientRect();
  const x = origin.left + origin.width / 2;
  const y = origin.top + origin.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  themeTransition = document.startViewTransition(() => setTheme(selectedTheme));
  themeTransition.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 520, easing: 'cubic-bezier(.26,.74,.27,1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {}); // A fast second toggle can skip the previous transition.
});

const nav = document.querySelector('.nav');
const current = nav.querySelector('[aria-current="page"]');
let preview;
function updateIndicator(item = current) {
  const label = item.firstElementChild;
  // Use layout offsets rather than transformed bounds so magnets don't tug the indicator.
  nav.style.setProperty('--indicator-x', `${item.offsetLeft + (item.offsetWidth - label.offsetWidth) / 2}px`);
  nav.style.setProperty('--indicator-width', `${label.offsetWidth}px`);
  nav.toggleAttribute('data-preview', item !== current);
}

new ResizeObserver(() => updateIndicator(preview)).observe(nav);
updateIndicator();
for (const item of nav.querySelectorAll('.nav-item')) {
  const enter = () => {
    preview = item;
    updateIndicator(item);
  };
  const leave = () => {
    preview = nav.querySelector(':focus-visible') ?? undefined;
    updateIndicator(preview);
  };
  item.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') enter();
  });
  item.addEventListener('pointerleave', leave);
  item.addEventListener('focus', () => { if (item.matches(':focus-visible')) enter(); });
  item.addEventListener('blur', () => {
    preview = undefined;
    updateIndicator();
  });
  if (item.hasAttribute('data-future')) {
    item.addEventListener('click', () => announce(`${item.textContent} isn’t available yet.`));
  }
}

header.querySelector('.contact').addEventListener('click', () => {
  if (contactAddress) location.href = `mailto:${contactAddress}`;
  else announce('Contact details aren’t available yet.');
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') notice.textContent = '';
});

installSprings(header, reducedMotion);
installAudio(header.querySelector('.audio'), storage, announce);
