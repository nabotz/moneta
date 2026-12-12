const previews = {
  scan: ['Saved scan results with Apple as a match', 'Scan preview'],
  explore: ['Explore with tokenized stock quotes and company listings', 'Explore preview'],
  jar: ['A Jar with a simulated Apple holding and weekly saving plan', 'Jar preview'],
};

const controls = document.querySelectorAll('[data-screen]');
const image = document.querySelector('#preview-image');
const caption = document.querySelector('#preview-caption');

for (const control of controls) {
  control.addEventListener('click', () => {
    const screen = control.dataset.screen;
    const [description, label] = previews[screen];

    image.src = `assets/${screen}.webp`;
    image.alt = description;
    caption.textContent = label;

    for (const option of controls) {
      option.setAttribute('aria-pressed', String(option === control));
    }
  });
}
