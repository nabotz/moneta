// Balance is the owner-facing treatment. Keep the earlier frames available for comparison.
const balanceNotes = {
  explore:
    'The wallet and Jar value lead. Tap the eye to hide the amount, the plus to edit the plan or the search icon to find a company. Swipe the two price cards for the third mover.',
  jar: 'The ring shares a row with its legend. Tap either a segment or its company to see that holding. The balance and the next save stay visible.',
  focused: 'Apple is selected. Its value moves into the ring while the total stays visible above it.',
  buy: 'The centred Apple mark, amount and grouped order facts follow the review screen in slice 9. A separate step still precedes the wallet.',
  skr: 'The payment unit, exact conversion and price time stay together. A stale quote removes the signing path.',
  company:
    'The range selector leads into the chart. Drag the curve to read the hourly quote. The four prices below come from the same seven-day series.',
  intro:
    'The Argus mark sits at the centre of an orbit of real companies. The entry flow uses a wallet instead of the reference’s email login.',
  scan: 'The product fills the viewfinder. Controls sit over the live surface with a single camera scrim.',
  results:
    'Match the labels on the photo with the brand marks below. Positions are fixed because Scan does not supply coordinates.',
  preview:
    'Muted target arcs preview the planned split. The zero balance distinguishes it from funded holdings.',
  search: 'Search opens in a dedicated view, with the same ticker-first rows as Explore.',
  etfs: 'Change the asset class in place. The same two columns carry the ticker and seven-day price movement.',
  gold: 'The metal uses a token quote with a signed seven-day change.',
}
path.view = 'M2 12Q12 -2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
path.conceal = 'M3 3l18 18M10 5.8q6-1.3 12 6.2l-3 3.5M5 8l-3 4q7 9 14 5'
path.rising = 'M12 21V3M5 10l7-7 7 7'
path.falling = 'M12 3v18m-7-7 7 7 7-7'
path.downward = 'M6 9l6 6 6-6'
path.pie = 'M10 2a10 10 0 1 0 12 12H10ZM14 2v8h8a10 10 0 0 0-8-8Z'
path.home = 'M3 10l9-8 9 8v11h-6v-7H9v7H3Z'
const priceMove = (c) => `<span class="movement">${icon(c > 0 ? 'rising' : 'falling', 14)}${delta(c)}</span>`
const squareMark = (k, size = 35) => `<span class="logoTile">${mark(k, size)}</span>`
function accountHeader() {
  return `<div class="account">${go('wallet', brand + '<span><small>Demo wallet</small><b>G85CJY…8GhnG9</b></span>', 'owner')}${tool('search', 'search', 'Search companies')}${tool('alert', 'alerts', 'Price alerts')}</div>`
}
function totalBlock(saved, zero = false, missing = false) {
  const total = zero ? 0 : saved ? 19.97 : 14.97
  return `<div class="balanceTitle"><small>Jar balance</small></div>
 <div class="balanceTotal">${missing ? '<span class="placeholder"></span>' : go('jar', money(total), 'totalLink', 'Open Jar balance')}${missing ? '' : go('balancePrivacy', icon('view', 18), 'reveal', 'Hide balance')}${go('plan', icon('plus', 24), 'addPlan', 'Add a company to your plan')}</div>`
}
function moverTiles() {
  // Display the three recorded series as a horizontal strip. The full movers view retains rank order.
  return [1, 2, 0]
    .map((i) => {
      const [ticker, p, c] = movers[i]
      const name = ['Cypherpunk', 'Roblox', 'OpenAI'][i]
      return go(
        'mover' + ticker,
        `<div class="tileHeader">${titles(ticker, name)}${squareMark(ticker, 23)}</div>${money(+p)}${priceMove(c)}${chart(ticker, true)}`,
        'quoteTile',
      )
    })
    .join('')
}
function quoteRow([k, name, p, c, to]) {
  const html = `${squareMark(k, 29)}${titles(k, name)}<div class="right"><strong>$${p}</strong><small>${delta(c)}</small></div>`
  return to ? go(to, html, 'row stockRow') : `<div class="row stockRow">${html}</div>`
}
function balanceHome(id, saved) {
  const offline = id === 'offline',
    idx = id === 'etfs' ? 1 : id === 'gold' ? 2 : 0
  const choice = go('filter', ['Stocks', 'ETFs', 'Gold'][idx] + icon('downward', 15), 'link')
  const rows =
    idx === 1
      ? quoteRow(['QQQ', 'Invesco QQQ ETF', '653.29', -2.1, 'fund']) +
        go(
          'etf',
          squareMark('SOXL') + titles('SOXL', 'Direxion Semiconductor 3×') + icon('next', 18),
          'row stockRow',
        )
      : idx === 2
        ? quoteRow(['XAU', 'Tether Gold', '3,734.45', 0.9])
        : stocks.map(quoteRow).join('')
  const schedule = go(
    'jar',
    `<span>${icon('clock', 14)}${saved ? 'Saved $5.00 this week' : 'Next save on Wed, $5.00'}</span>`,
    'saveHint',
  )
  return page(
    accountHeader() +
      totalBlock(saved) +
      schedule +
      (offline ? '<div class="notice">Offline. Showing saved prices.</div>' : '') +
      section('Weekly movers', link('allMovers', 'View all ' + icon('next', 15))) +
      '<div class="movers">' +
      moverTiles() +
      '</div>' +
      section(['Companies', 'Funds', 'Commodities'][idx], choice) +
      rows +
      credit +
      (offline ? link('explore', 'Try again') : ''),
    { nav: 'explore', cls: 'portfolio' + (offline ? ' cached' : '') },
  )
}
function balanceJar(id, selected, saved) {
  const preview = id === 'preview',
    empty = id === 'empty',
    missing = ['failed', 'loading'].includes(id)
  const mode = preview || empty || missing ? id : 'balance'
  const names = ['Apple', 'Tesla'],
    values = saved ? [14.95, 5.02] : [9.95, 5.02]
  const percentages = preview ? [90, 10] : saved ? [75, 25] : [66, 34]
  const legend = holdings
    .map(
      ([k, n, color], i) =>
        `<button class="legendItem${i === selected ? ' chosen' : ''}" data-focus="${i}" aria-pressed="${i === selected}"><i style="background:${color}"></i>${titles(k, n)}<b>${percentages[i]}%</b></button>`,
    )
    .join('')
  const centre =
    selected < 0
      ? '<strong>2</strong><small>Companies</small>'
      : '<small>' +
        names[selected] +
        '</small>' +
        (preview ? '<strong>' + percentages[selected] + '%</strong>' : money(values[selected]))
  const glyph = ring(mode, selected, saved)
    .replace(/<button data-focus=.*?<\/button>/gs, '')
    .replace(/<button class="center".*?<\/button>/s, go('resetFocus', centre, 'center'))
  let body =
    `<div class="jarHeader"><h2>My Jar</h2>${tool('wallet', 'wallet', 'Wallet')}${tool('settings', 'settings', 'Settings')}</div>` +
    totalBlock(saved, preview || empty, missing)
  if (empty || missing) {
    const fallback = document.createElement('div')
    fallback.innerHTML = jar(id)
    const scroll = fallback.querySelector('.scroll')
    scroll.querySelector('.head').remove()
    scroll.querySelector('.center').innerHTML = empty
      ? icon('jar', 42)
      : '<small>' + (id === 'loading' ? 'Loading' : 'Unavailable') + '</small>'
    body += scroll.innerHTML
  } else {
    body +=
      `<div class="saveLine"><div>${squareMark('AAPL', 31)}${titles(saved ? 'Saved in Apple' : 'Next save in Apple', saved ? 'Simulated purchase' : 'Wed, 16 Dec')}</div>${saved ? link('purchaseReceipt', 'Receipt') : action('buy', 'Save $5 now', true)}</div>` +
      section(preview ? 'Planned mix' : 'Your mix', link('schedule', 'Edit plan ' + icon('next', 14))) +
      `<div class="allocation">${glyph}<div>${legend}</div></div>`
    if (!preview) {
      body +=
        section('This week', link('recap', 'Recap ' + icon('next', 14))) +
        (saved
          ? go(
              'purchaseReceipt',
              squareMark('AAPL', 28) + titles('AAPL', 'Demo purchase') + '<b>$5.00</b>',
              'row stockRow',
            )
          : '') +
        go(
          'receipt',
          squareMark('AAPL', 28) + titles('AAPL', 'Demo purchase in SKR') + '<b>$5.25</b>',
          'row stockRow',
        ) +
        go('recap', squareMark('TSLA', 28) + titles('TSLA', 'Demo purchase') + '<b>$5.00</b>', 'row stockRow')
    } else body += note('The ring shows your targets. Approve a save to start filling your Jar.')
    body += credit
  }
  return page(body, { nav: 'jar', cls: 'jarView' })
}
function adaptDetail(phone, id) {
  const scroll = phone.querySelector('.scroll'),
    heading = scroll.querySelector('.bar h2')
  const symbol = heading.textContent
  const name = scroll.querySelector('.identity strong').textContent
  const logo = scroll.querySelector('.identity .mark')
  const hero = scroll.querySelector('.hero')
  scroll.classList.add('assetView')
  scroll.querySelector('.bar').innerHTML =
    tool('back', 'explore', 'Back') +
    '<span></span>' +
    tool('alert', 'alerts', 'Price alerts') +
    tool('plus', 'plan', 'Add to Jar')
  scroll.querySelector('.identity').innerHTML = titles(symbol, name)
  hero.insertAdjacentHTML('beforebegin', '<div class="companyTile">' + logo.outerHTML + '</div>')
  const plot = scroll.querySelector('.plot')
  if (plot) {
    plot.before(scroll.querySelector('.period'))
    plot.insertAdjacentHTML('beforebegin', '<div class="stockChart"></div>')
    plot.previousElementSibling.append(plot)
    const guide = [8, 43, 78, 113, 148]
      .map((y) => '<path d="M0 ' + y + 'H350" stroke="#37373b" stroke-dasharray="4 6" stroke-width=".7"/>')
      .join('')
    plot.insertAdjacentHTML('afterbegin', guide)
    if (id === 'company') {
      const p = series.NVDA
      const facts = [
        ['First', p[0]],
        ['High', Math.max(...p)],
        ['Last', p.at(-1)],
        ['Low', Math.min(...p)],
      ]
      scroll
        .querySelector('.axis')
        .insertAdjacentHTML(
          'afterend',
          section('7-day token prices') +
            '<div class="facts">' +
            facts.map(([k, v]) => line(k, '$' + v.toFixed(2))).join('') +
            '</div>',
        )
      plot.parentNode.insertAdjacentHTML('beforeend', '<output class="quoteTip" hidden></output>')
    }
  }
  phone.querySelector('.foot .link')?.remove()
}
function adaptOrder(phone) {
  const scroll = phone.querySelector('.scroll'),
    identity = scroll.querySelector('.identity')
  scroll.classList.add('orderView')
  identity.prepend(identity.querySelector('.mark'))
  identity
    .querySelector('strong')
    .insertAdjacentHTML(
      'beforeend',
      ' <span>' + identity.querySelector('small').textContent.split(' / ')[0] + '</span>',
    )
  identity.querySelector('small').remove()
  const payment = scroll.querySelector('.pay')
  if (payment) {
    const block = document.createElement('div')
    block.className = 'orderFacts'
    payment.before(block)
    block.append(payment)
    if (block.nextElementSibling?.matches('.line')) {
      block.append(block.nextElementSibling)
      block.append(block.nextElementSibling)
    }
  } else {
    const facts = [...scroll.querySelectorAll('.line')]
    if (facts.length) {
      const block = document.createElement('div')
      block.className = 'orderFacts'
      facts[0].before(block)
      block.append(...facts)
    }
  }
  const end = scroll.lastElementChild
  if (end?.textContent === 'Not financial advice.') {
    const disclaimer = end.previousElementSibling
    if (disclaimer?.matches('.note')) {
      const last = document.createElement('div')
      last.className = 'orderNote'
      last.append(disclaimer, end)
      scroll.append(last)
    }
  }
}
function balanceScreen(phone, id, selection, saved) {
  phone.classList.add('balance')
  if (['explore', 'etfs', 'gold', 'offline'].includes(id)) phone.innerHTML = balanceHome(id, saved)
  else if (['jar', 'focused', 'after', 'preview', 'empty', 'loading', 'failed'].includes(id))
    phone.innerHTML = balanceJar(id, selection, saved || id === 'after')
  else if (['company', 'fund', 'etf', 'apple'].includes(id) || id.startsWith('mover')) adaptDetail(phone, id)
  else if (phone.querySelector('.identity+.hero') && phone.querySelector('.bar')) adaptOrder(phone)
  if (id === 'intro' || id === 'wallet') {
    phone.querySelector('.scroll').classList.add('welcome')
    phone.querySelector('.heroArt').outerHTML = `<div class="introLogo">${brand}moneta</div>
      <div class="constellation"><img src="../argus/argus-splash-motif.svg" alt="">
      ${['AAPL', 'NVDA', 'MU', 'TSLA', 'SPCX', 'CRCL'].map((k, i) => '<div style="--a:' + i * 60 + 'deg">' + squareMark(k, 28) + '</div>').join('')}</div>`
  }
  if (id === 'scan') {
    const view = phone.querySelector('.viewfinder')
    view
      .querySelector('.camera')
      .append(view.querySelector('.head'), view.querySelector('.note'), view.querySelector('.shutter'))
  }
  if (id === 'results') {
    const scroll = phone.querySelector('.scroll')
    scroll.querySelectorAll('.row').forEach((el) => {
      const mark = el.querySelector('.mark')
      const cell = document.createElement('span')
      cell.className = 'logoTile'
      mark.replaceWith(cell)
      cell.append(mark)
    })
    scroll.querySelector('.bar h2').textContent = 'Behind this photo'
    scroll.querySelector('.photo+h2').remove()
    scroll.querySelector('.note').textContent = '3 companies from the saved sample'
  }
  if (id === 'receipt' || id === 'share' || id === 'purchaseReceipt')
    phone.querySelector('.scroll').classList.add('receiptView')
  if (
    id === 'settings' ||
    id === 'schedule' ||
    id === 'alerts' ||
    id === 'blocked' ||
    id === 'plan' ||
    id === 'network'
  )
    phone.querySelector('.scroll').classList.add('prefs')
  if (id === 'search' || id === 'nohits') phone.querySelector('.head').outerHTML = bar('Search', 'explore')
  if (id === 'fetch')
    phone.innerHTML = page(
      accountHeader() +
        '<div class="placeholder"></div>' +
        section('Weekly movers') +
        '<div class="movers bones"><b></b><b></b></div>' +
        section('Companies') +
        skeleton(4),
      { nav: 'explore', cls: 'portfolio' },
    )
  const nav = phone.querySelector('.tabs')
  if (nav) floatingTabs(nav)
}

// Keep the same three destinations, including their screen-reader names.
const dockIcons = [
  '<path fill-rule="evenodd" d="M2.5 10.4c0-1 .45-1.88 1.24-2.5l6.3-4.9a3.2 3.2 0 0 1 3.92 0l6.3 4.9a3.17 3.17 0 0 1 1.24 2.5V19a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 19ZM9.5 17.5a.85.85 0 0 0 0 1.7h5a.85.85 0 0 0 0-1.7Z"/>',
  '<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="4.6"/>',
  '<path d="M10.6 2.4a9.75 9.75 0 1 0 11 11h-11zM12.8 1.6v9.6h9.6a10.4 10.4 0 0 0-9.6-9.6Z"/>',
]
function floatingTabs(nav) {
  const active = [...nav.children].findIndex((el) => el.classList.contains('here'))
  nav.setAttribute('aria-label', 'Main navigation')
  nav.dataset.active = active
  nav.style.setProperty('--selected', active)
  nav.innerHTML =
    ['Explore', 'Scan', 'Jar']
      .map(
        (name, i) =>
          `<button data-go="${name.toLowerCase()}" aria-label="${name}" title="${name}" ${i === active ? 'class="here" aria-current="page"' : ''}><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${dockIcons[i]}</svg></button>`,
      )
      .join('') + '<i class="tabSpot" aria-hidden="true"></i>'
}

function moveTabSpot(nav, previous, previousX) {
  if (!nav || previous == null || nav.dataset.active === previous) return
  const spot = nav.querySelector('.tabSpot')
  const start =
    previousX == null
      ? nav.children[+previous].offsetLeft - nav.querySelector('.here').offsetLeft
      : previousX - localBox(nav.closest('.phone'), spot).x
  const glyph = nav.querySelector('.here svg')
  move(glyph, [{ transform: 'scale(.87)' }, { transform: 'scale(1)' }], 180)
  nav.classList.add('inTransit')
  const glide = spot.animate([{ transform: 'translateX(' + start + 'px)' }, { transform: 'translateX(0)' }], {
    duration: 180,
    easing,
  })
  glide.onfinish = () => nav.classList.remove('inTransit')
}
function overlayMenu(kind) {
  const phone = document.querySelector('.phone')
  const content =
    kind === 'filter'
      ? [
          ['Stocks', 'explore'],
          ['ETFs', 'etfs'],
          ['Gold', 'gold'],
        ]
          .map(([text, id]) => go(id, text + (current === id ? icon('check') : ' '), 'row'))
          .join('')
      : movers
          .map(([k, p, c], i) => quoteRow([k, ['Cypherpunk', 'Roblox', 'OpenAI'][i], p, c, 'mover' + k]))
          .join('') + credit
  phone.insertAdjacentHTML(
    'beforeend',
    sheet(kind === 'filter' ? 'Choose a market' : 'Weekly movers', 'closeMenu', content),
  )
  showSheet(phone.querySelector('.veil'))
}
