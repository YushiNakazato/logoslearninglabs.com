import { initMintUI } from '/vendor/mint-ui/0.6.1/mint-ui.js';
initMintUI();
const menu = document.querySelector('.mobile-menu');
menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { menu.open = false; }));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu?.open) { menu.open = false; menu.querySelector('summary')?.focus(); }
});
document.addEventListener('click', event => { if (menu?.open && !menu.contains(event.target)) menu.open = false; });
const screens = {
  home: { src: '/assets/apps/country-quiz-home.png', alt: 'Country Quiz home screen in English, listing the flag, map, capital, shape and economy quizzes', caption: 'Five quizzes. Pick a way into the world.' },
  shapes: { src: '/assets/apps/country-quiz-shapes.png', alt: 'Country Quiz in English: a shapes question with Hungary’s outline and Hungary selected as the correct answer', caption: 'Recognise a country by its shape alone.' },
  study: { src: '/assets/apps/country-quiz-study.png', alt: 'Country Quiz Study screen in English, showing Sweden’s flag explanation and GDP statistics', caption: 'Browse countries, read about their flags, and explore the numbers behind them.' },
};
const screen = document.querySelector('#product-screen');
const caption = document.querySelector('#preview-caption');
const buttons = document.querySelectorAll('[data-screen]');
buttons.forEach(button => button.addEventListener('click', () => {
  const selected = screens[button.dataset.screen];
  if (!selected || !screen || !caption) return;
  screen.src = selected.src; screen.alt = selected.alt; caption.textContent = selected.caption;
  buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
}));
