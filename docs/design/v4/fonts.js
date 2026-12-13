// Chrome DOM advances with tabular figures. Each row holds Geist and Satoshi at 1x, then at 2x.
const studies = {
  explore: {
    name: 'Explore',
    rows: [
      ['Explore', 112.3, 106.1, 224.5, 212.2],
      ['Circle Internet Group', 149.3, 145.1, 298.5, 290.2],
      ['$144.70', 60.4, 63.8, 120.8, 127.5],
    ],
    notes: [
      'Compare the stock names and the right-hand price column. Satoshi saves a few pixels on words but spends more on the digits.',
      'The company name has 294 px available. Circle Internet Group wraps in Geist and fits in Satoshi. Prices run the other way. Reserve more width for Satoshi figures.',
    ],
  },
  jar: {
    name: 'Jar',
    rows: [
      ['$14.97', 132.7, 140.7, 265.3, 281.3],
      ['Next save in Apple', 159.7, 152.1, 319.5, 304.3],
      ['Save $5.00 now', 118.3, 116.2, 236.5, 232.4],
    ],
    notes: [
      'Geist leaves about 43 px spare inside the 176 px opening. Satoshi leaves 35 px. That difference matters as balances grow.',
      'Neither total fits the 176 px opening. Both go below the ring. Satoshi needs 16 px more for the same balance, but 15 px less for the next-save label.',
    ],
  },
  buy: {
    name: 'Buy review',
    rows: [
      ['Review Demo buy', 161.2, 155.9, 322.4, 311.7],
      ['$5.00', 122, 129, 243.9, 258],
      ['Review Demo amount', 161.6, 155.7, 323.1, 311.3],
    ],
    notes: [
      'Notice the shape of the 5 and the space taken by the zeroes. The action label fits comfortably in both fonts at this scale.',
      'With 318 px inside the button, Geist wraps the action to two lines. Satoshi fits on one with under 7 px spare. Allow both layouts to grow.',
    ],
  },
}
const panels = [...document.querySelectorAll('.paperPhone')]
const link = (key, large) => '#' + key + (large ? '-200' : '')
function update() {
  const terms = location.hash === '#terms'
  const [id, scale] = location.hash.slice(1).split('-')
  const key = Object.hasOwn(studies, id) ? id : 'explore'
  const large = scale === '200',
    n = large ? 2 : 1,
    study = studies[key]
  document.querySelectorAll('[data-screen],[data-scale]').forEach((a) => {
    a.hash = link(a.dataset.screen || key, a.dataset.scale ? a.dataset.scale === '2' : large)
    const active = a.dataset.screen === key || +a.dataset.scale === n
    a.classList.toggle('active', active)
    if (active) a.setAttribute('aria-current', 'true')
    else a.removeAttribute('aria-current')
  })
  panels.forEach((p, i) => {
    const img = p.firstElementChild
    img.src = 'type/' + key + '-' + img.id + '-' + n + '.webp'
    img.alt = study.name + ' in ' + (i ? 'Satoshi' : 'Geist') + ' at ' + n * 100 + '% text size'
    p.nextElementSibling.href = img.src
    p.scrollTop = 0
  })
  document.querySelector('#measureTitle').textContent = study.name + ' widths at ' + n * 100 + '%'
  const offset = large ? 3 : 1
  document.querySelector('#numbers').innerHTML = study.rows
    .map(
      (row) =>
        '<tr><td>' +
        row[0] +
        '</td><td>' +
        row[offset].toFixed(1) +
        '</td><td>' +
        row[offset + 1].toFixed(1) +
        '</td></tr>',
    )
    .join('')
  document.querySelector('#finding').textContent = study.notes[large ? 1 : 0]
  document.querySelector('#instruction').textContent = large
    ? 'Scroll either phone to move both. The linked scroll follows each screen’s progress.'
    : 'Both phones use the same 390 × 844 layout. Widths are in CSS pixels.'
  const jump = document.querySelector('#jump')
  jump.textContent = large ? 'Return to 100%' : 'Compare at 200%'
  jump.href = link(key, !large)
  document.querySelector('#bottom').hidden = !large || key === 'jar'
  window.scrollTo(0, 0)
  if (terms) document.querySelector('#terms').scrollIntoView()
}
panels.forEach((panel, i) =>
  panel.addEventListener('scroll', () => {
    const other = panels[1 - i]
    const max = panel.scrollHeight - panel.clientHeight
    if (max <= 0) return
    const next = (panel.scrollTop / max) * (other.scrollHeight - other.clientHeight)
    if (Math.abs(next - other.scrollTop) > 1) other.scrollTop = next
  }),
)
document.querySelector('#goTerms').onclick = (e) => {
  e.preventDefault()
  document.querySelector('#terms').scrollIntoView()
}
window.addEventListener('hashchange', update)
document.querySelector('#bottom').onclick = () => {
  for (const p of panels) p.scrollTop = p.scrollHeight
}
update()
