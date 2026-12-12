const workflow = document.querySelector('#workflow');
const chapterControls = workflow.querySelector('.chapter-controls');
const controls = [...chapterControls.querySelectorAll('[data-screen]')];
const steps = [...workflow.querySelectorAll('[data-step]')];
const screens = [...workflow.querySelectorAll('[data-preview]')];
const storyLayout = matchMedia('(min-width: 860px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)');
let activeChapter = 'scan';
let observer;

function selectChapter(chapter) {
  if (chapter === activeChapter) return;
  activeChapter = chapter;

  for (const control of controls) {
    control.setAttribute('aria-pressed', String(control.dataset.screen === chapter));
  }
  for (const step of steps) {
    step.toggleAttribute('data-current', step.dataset.step === chapter);
  }
  for (const screen of screens) {
    const current = screen.dataset.preview === chapter;
    screen.toggleAttribute('data-current', current);
    screen.setAttribute('aria-hidden', String(!current));
  }
}

function observeChapters() {
  observer?.disconnect();
  const enabled = storyLayout.matches && 'IntersectionObserver' in window;
  workflow.toggleAttribute('data-scroll-story', enabled);
  if (!enabled) return;

  // Update when a chapter crosses the center line in either direction.
  const center = Math.floor(window.innerHeight / 2);
  observer = new IntersectionObserver(() => {
    if (!storyLayout.matches) return;

    const chapter = steps.find((step) => {
      const bounds = step.getBoundingClientRect();
      return bounds.top <= center && bounds.bottom > center;
    });
    if (chapter) selectChapter(chapter.dataset.step);
  }, { rootMargin: `-${center}px 0px -${window.innerHeight - center - 1}px 0px` });

  for (const step of steps) observer.observe(step);
}

for (const control of controls) {
  control.addEventListener('click', () => {
    const chapter = control.dataset.screen;
    selectChapter(chapter);

    if (workflow.hasAttribute('data-scroll-story')) {
      document.getElementById(`step-${chapter}`).scrollIntoView({ block: 'center' });
    }
  });
}

chapterControls.hidden = false;
workflow.setAttribute('data-interactive', '');
storyLayout.addEventListener('change', observeChapters);
window.addEventListener('resize', observeChapters);
observeChapters();
