const experience = document.querySelector('#experience');
const stage = experience.querySelector('.hero');
const screenImages = [...stage.querySelectorAll('[data-hero-screen]')];
const chapterCopy = [...stage.querySelectorAll('[data-copy]')];
const chapterButtons = [...stage.querySelectorAll('[data-seek]')];
const progressBar = stage.querySelector('.scene-progress span');
const motion = matchMedia('(min-width: 355px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');

const chapters = [
  { name: 'overview', startsAt: 0, jumpTo: 0 },
  { name: 'scan', startsAt: 0.17, jumpTo: 0.32 },
  { name: 'explore', startsAt: 0.47, jumpTo: 0.59 },
  { name: 'jar', startsAt: 0.75, jumpTo: 0.9 },
];

const duration = 1000;
const ease = 'cubic-bezier(.31, 0, .3, 1)';
let tracks = [];
let scrollStart = 0;
let scrollDistance = 1;
let frame = 0;

function track(selector, keyframes, easing = ease) {
  const element = stage.querySelector(selector);
  const [end, finalStyle] = keyframes.at(-1);
  const frames = end === 1 ? keyframes : [...keyframes, [1, finalStyle]];
  const animation = element.animate(frames.map(([offset, style]) => ({ offset, easing, ...style })), {
    duration, fill: 'both',
  });
  animation.pause();
  return animation;
}

function phonePose(x, y, turn, lean, size) {
  return { transform: `perspective(1050px) translate3d(${x}%, ${y}%, 0) rotateY(${turn}deg) rotateZ(${lean}deg) scale(${size})` };
}

function reveal(y, opacity) {
  return { opacity, transform: `translate3d(0, ${y}px, 0)` };
}

function copyTrack(name, enter, ready, exit, gone) {
  const keyframes = [[0, reveal(36, 0)], [enter, reveal(36, 0)], [ready, reveal(0, 1)]];
  if (exit !== undefined) keyframes.push([exit, reveal(0, 1)], [gone, reveal(-32, 0)]);
  return track(`[data-copy="${name}"]`, keyframes);
}

function createTracks() {
  return [
    track('.hero-copy', [[0, reveal(0, 1)], [0.06, reveal(0, 1)], [0.19, reveal(-58, 0)]]),
    copyTrack('scan', 0.14, 0.24, 0.38, 0.49),
    copyTrack('explore', 0.44, 0.55, 0.66, 0.76),
    copyTrack('jar', 0.72, 0.83),
    track('.hero-photo', [
      [0, { opacity: 1, transform: 'scale(1.015)' }],
      [0.17, { opacity: 1, transform: 'translate3d(-5%, 4%, 0) scale(1.28)' }],
      [0.32, { opacity: 0.94, transform: 'translate3d(-9%, 6%, 0) scale(1.42)' }],
      [0.54, { opacity: 0.14, transform: 'translate3d(-16%, 2%, 0) scale(1.68)' }],
      [1, { opacity: 0.035, transform: 'translate3d(-23%, -8%, 0) scale(1.8)' }],
    ]),
    track('.focus-frame', [
      [0, { opacity: 0.65, transform: 'scale(1.14)' }],
      [0.15, { opacity: 1, transform: 'translate(-12%, 3%) scale(0.78)' }],
      [0.34, { opacity: 1, transform: 'translate(-14%, 4%) scale(0.71)' }],
      [0.48, { opacity: 0, transform: 'translate(36%, 0) scale(1.15)' }],
    ]),
    track('.scan-sweep', [
      [0, { opacity: 0, transform: 'translateY(0)' }],
      [0.16, { opacity: 0, transform: 'translateY(0)' }],
      [0.19, { opacity: 1, transform: 'translateY(14%)' }],
      [0.29, { opacity: 0.95, transform: 'translateY(94%)' }],
      [0.32, { opacity: 0, transform: 'translateY(100%)' }],
    ], 'linear'),
    track('.scan-match', [
      [0, { opacity: 0, transform: 'translate3d(-18px, 14px, 0) scale(0.8)' }],
      [0.24, { opacity: 0, transform: 'translate3d(-18px, 14px, 0) scale(0.8)' }],
      [0.31, { opacity: 1, transform: 'none' }],
      [0.39, { opacity: 1, transform: 'none' }],
      [0.47, { opacity: 0, transform: 'translate3d(40px, -16px, 0) scale(0.7)' }],
    ]),
    track('.hero-phone', [
      [0, phonePose(10, 3, -22, 10, 0.92)],
      [0.18, phonePose(1, 3, 15, -12, 0.97)],
      [0.33, phonePose(-3, 0, -2, -4, 1.05)],
      [0.46, phonePose(14, -4, -31, 10, 0.88)],
      [0.59, phonePose(-1, -1, -6, 1, 1.02)],
      [0.67, phonePose(-1, -1, -6, 1, 1.02)],
      [0.76, phonePose(12, 2, 32, 8, 0.87)],
      [0.89, phonePose(-4, 0, -5, -3, 1.06)],
      [1, phonePose(-5, -3, -8, -4, 1.04)],
    ]),
    track('[data-hero-screen="scan"]', [
      [0, { opacity: 0, clipPath: 'inset(0 0 100% 0)' }],
      [0.21, { opacity: 0, clipPath: 'inset(0 0 100% 0)' }],
      [0.31, { opacity: 1, clipPath: 'inset(0 0 0% 0)' }],
    ]),
    track('[data-hero-screen="explore"]', [
      [0, { opacity: 0, transform: 'translateX(18%) scale(1.05)' }],
      [0.40, { opacity: 0, transform: 'translateX(18%) scale(1.05)' }],
      [0.53, { opacity: 1, transform: 'none' }],
    ]),
    track('[data-hero-screen="jar"]', [
      [0, { opacity: 0, transform: 'translateX(-18%) scale(1.05)' }],
      [0.69, { opacity: 0, transform: 'translateX(-18%) scale(1.05)' }],
      [0.82, { opacity: 1, transform: 'none' }],
    ]),
    track('.scene-panel', [
      [0, { opacity: 0, transform: 'perspective(1000px) rotateY(17deg) scale(0.92)' }],
      [0.33, { opacity: 0, transform: 'perspective(1000px) rotateY(17deg) scale(0.92)' }],
      [0.57, { opacity: 1, transform: 'perspective(1000px) rotateY(-7deg) scale(1)' }],
      [0.74, { opacity: 0.68, transform: 'perspective(1000px) rotateY(14deg) scale(0.9)' }],
      [0.91, { opacity: 1, transform: 'perspective(1000px) rotateY(-11deg) scale(1.04)' }],
    ]),
    track('.market-detail', [
      [0, { opacity: 0, transform: 'translate3d(-56%, 20%, 0) scale(0.82)' }],
      [0.49, { opacity: 0, transform: 'translate3d(-56%, 20%, 0) scale(0.82)' }],
      [0.59, { opacity: 1, transform: 'none' }],
      [0.66, { opacity: 1, transform: 'none' }],
      [0.76, { opacity: 0, transform: 'translate3d(32%, -24%, 0) scale(0.9)' }],
    ]),
    track('.receipt-detail', [
      [0, { opacity: 0, transform: 'translate3d(-28%, 60%, 0) rotate(-12deg) scale(0.85)' }],
      [0.8, { opacity: 0, transform: 'translate3d(-28%, 60%, 0) rotate(-12deg) scale(0.85)' }],
      [0.92, { opacity: 1, transform: 'translate3d(0, 0, 0) rotate(4deg)' }],
    ]),
  ];
}

function setChapter(chapter) {
  if (experience.dataset.chapter === chapter) return;
  experience.dataset.chapter = chapter;

  for (const button of chapterButtons) button.setAttribute('aria-pressed', String(button.dataset.seek === chapter));
  for (const copy of chapterCopy) copy.setAttribute('aria-hidden', String(copy.dataset.copy !== chapter));
  const current = experience.hasAttribute('data-cinematic') ? chapter : 'scan';
  for (const image of screenImages) {
    image.setAttribute('aria-hidden', String(image.dataset.heroScreen !== current));
  }
}

function render() {
  frame = 0;
  const progress = Math.min(1, Math.max(0, (window.scrollY - scrollStart) / scrollDistance));
  for (const animation of tracks) animation.currentTime = progress * duration;
  progressBar.style.transform = `scaleX(${progress})`;
  setChapter(chapters.findLast(({ startsAt }) => progress >= startsAt).name);
}

function measure() {
  if (!tracks.length) return;
  const inset = Number.parseFloat(getComputedStyle(stage).top) || 0;
  scrollStart = experience.getBoundingClientRect().top + window.scrollY - inset;
  scrollDistance = Math.max(1, experience.offsetHeight - stage.offsetHeight);
  scheduleRender();
}

function scheduleRender() {
  if (tracks.length && !frame) frame = requestAnimationFrame(render);
}

function setMotion() {
  if (motion.matches && typeof stage.animate === 'function') {
    if (tracks.length) return;
    experience.setAttribute('data-cinematic', '');
    tracks = createTracks();
    measure();
    cancelAnimationFrame(frame);
    render();
  } else if (tracks.length) {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const animation of tracks) animation.cancel();
    tracks = [];
    experience.removeAttribute('data-cinematic');
    delete experience.dataset.chapter;
    setChapter('overview');
  }
}

function seek(name) {
  const chapter = chapters.find(({ name: chapterName }) => name === chapterName);
  window.scrollTo({ top: name === 'overview' ? 0 : scrollStart + scrollDistance * chapter.jumpTo, behavior: 'smooth' });
}

for (const button of chapterButtons) {
  button.addEventListener('click', () => seek(button.dataset.seek));
}

stage.querySelector('[data-start-tour]').addEventListener('click', (event) => {
  if (!tracks.length) return;
  event.preventDefault();
  chapterButtons[1].focus({ preventScroll: true });
  seek('scan');
});

motion.addEventListener('change', setMotion);
window.addEventListener('scroll', scheduleRender, { passive: true });
window.addEventListener('resize', measure);
document.fonts.ready.then(measure);
setMotion();
