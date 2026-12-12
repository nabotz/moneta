const workflow = document.querySelector('#workflow');
const chapterControls = workflow.querySelector('.chapter-controls');
const controls = [...chapterControls.querySelectorAll('[data-screen]')];
const steps = [...workflow.querySelectorAll('[data-step]')];
const screens = [...workflow.querySelectorAll('[data-preview]')];
let activeChapter = 'scan';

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

for (const control of controls) {
  control.addEventListener('click', () => selectChapter(control.dataset.screen));
}

chapterControls.hidden = false;
workflow.setAttribute('data-interactive', '');
