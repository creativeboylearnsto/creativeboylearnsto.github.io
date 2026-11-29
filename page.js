/* page.js · nav state, Holo Mosaic behind Work, Micro Slats behind the Quote. */
import { createHoloMosaic } from './holo-mosaic.js';
import { createMicroSlats } from './micro-slats.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// nav: transparent over the hero, solid once the page moves on
const bar = document.getElementById('bar'), hero = document.getElementById('hero');
let ticking = false;
const navState = () => { ticking = false; bar.classList.toggle('solid', scrollY > hero.offsetHeight - innerHeight * 1.05); };
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(navState); } }, { passive: true });
navState();

// start each WebGL background only when its section is near the screen
const lazy = (el, start) => { let done = false; new IntersectionObserver(([e], o) => { if (e.isIntersecting && !done) { done = true; o.disconnect(); start(); } }, { rootMargin: '400px 0px' }).observe(el); };

// Holo Mosaic: dark holographic tiles that catch the cursor and flip in waves on click
lazy(document.getElementById('holo'), () => createHoloMosaic(document.getElementById('holo'), {
  // warm spectrum + high saturation + copper metal: the sheen runs deep copper -> electric orange, kept quieter than the hero (audit V1)
  color: '#120604', metalColor: '#FF8A55', spectrum: 'warm', tileSize: 1.15, gap: .08, intensity: .9,
  saturation: .85, glitter: .35, sheen: .45, speed: .4, intro: true, mouseRadius: .22
}));

// Micro Slats (option B): tiny copper slats rolling like a sea over the backlight
lazy(document.getElementById('slats'), () => createMicroSlats(document.getElementById('slats'), {
  color: '#C8682E', glintColor: '#FADABD', backgroundColor: 'rgba(0,0,0,0)', bodyColor: '#1C0E09', preset: 'tide',
  cursorStrength: 1.2, trail: 1.6, slatWidth: 9, slatHeight: 22, gap: 3, roundness: .8, solid: false, speed: .45,
  glint: .9, contrast: 1.15, perspective: .6, fog: .6, cursorSize: 46
}));

// the backlight drifts toward the cursor inside the quote section
const ask = document.getElementById('quote'), glow = document.getElementById('glow');
if (!reduce) ask.addEventListener('pointermove', e => {
  const r = ask.getBoundingClientRect();
  glow.style.setProperty('--gx', (40 + (e.clientX - r.left) / r.width * 40).toFixed(1) + '%');
  glow.style.setProperty('--gy', (45 + (e.clientY - r.top) / r.height * 35).toFixed(1) + '%');
}, { passive: true });
