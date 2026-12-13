// Balance is the owner-facing treatment. Keep the earlier frames available for comparison.
const balanceNotes = {
  explore:
    'The wallet and Jar value lead. Tap the eye to hide the amount, the plus to edit the plan or the search icon to find a company. Swipe the two price cards for the third mover.',
  jar: 'A subtle shadow along the inside of each arc keeps the centre clear for the total. Tap an arc or a company below it to see the holding, then tap the centre for the total.',
  focused: 'Apple is selected. Its logo, value and share replace the total until you tap again.',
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
        `<div class="tileHeader">${titles(ticker, name)}${squareMark(ticker, 29)}</div>${money(+p)}${priceMove(c)}${chart(ticker, true)}`,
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
// The break includes the two rounded caps and a small strip of visible background.
const ringGap = 14

function balanceJar(id, selected, saved) {
  const preview = id === 'preview'
  const pending = ['empty', 'loading', 'failed'].includes(id)
  const header = `<div class="jarHeader"><h2>My Jar</h2>${pending ? '' : go('balancePrivacy', icon('view', 18), 'tool reveal', 'Hide balance')}${tool('wallet', 'wallet', 'Wallet')}${tool('settings', 'settings', 'Settings')}</div>`
  if (pending) {
    const fallback = document.createElement('div')
    fallback.innerHTML = jar(id)
    const scroll = fallback.querySelector('.scroll')
    scroll.querySelector('.head').remove()
    const centre = scroll.querySelector('.center')
    const state = document.createElement('div')
    state.className = 'center'
    state.innerHTML =
      id === 'loading'
        ? '<b class="placeholder"></b><small>Loading holdings</small>'
        : id === 'empty'
          ? '<div class="emptyMarks">' +
            mark('AAPL', 42) +
            mark('NVDA', 48) +
            mark('TSLA', 42) +
            '</div>' +
            money(0)
          : icon('jar', 40) + '<small>Unavailable</small>'
    centre.replaceWith(state)
    return page(header + '<div class="jarState ' + id + '">' + scroll.innerHTML + '</div>', {
      nav: 'jar',
      cls: 'jarView',
    })
  }
  const values = saved ? [14.95, 5.02] : [9.95, 5.02]
  const percentages = preview ? [90, 10] : saved ? [75, 25] : [66, 34]
  const legend = holdings
    .map(
      ([k, n, color], i) =>
        `<button class="legendItem${i === selected ? ' chosen' : ''}" data-focus="${i}" aria-pressed="${i === selected}">
    ${mark(k, 32)}<span class="legendName"><strong>${n}</strong><small><i style="background:${color}"></i>${k}</small></span><b>${percentages[i]}%</b></button>`,
    )
    .join('')
  const centre =
    selected < 0
      ? '<small>' +
        (preview ? 'Planned mix' : 'Jar balance') +
        '</small><span class="totalLink">' +
        money(preview ? 0 : saved ? 19.97 : 14.97) +
        '</span><small>' +
        (preview ? '2 targets' : '2 companies') +
        '</small>'
      : mark(holdings[selected][0], 32) +
        '<span class="totalLink">' +
        (preview ? '<strong>' + percentages[selected] + '%</strong>' : money(values[selected])) +
        '</span><small>' +
        holdings[selected][1] +
        ', ' +
        percentages[selected] +
        '%</small>'
  const glyph = ring(preview ? 'preview' : 'balance', selected, saved, ringGap)
    .replace('class="arc "', selected < 0 ? 'class="arc"' : 'class="arc focusedArc"')
    .replace(/<button data-focus=.*?<\/button>/gs, '')
    .replace(/<button class="center".*?<\/button>/s, go('resetFocus', centre, 'center'))
  const schedule = `<div class="saveLine"><div>${squareMark('AAPL', 32)}${titles(saved ? 'Saved in Apple' : 'Next save in Apple', saved ? 'Simulated purchase' : 'Wed, 16 Dec')}</div>${saved ? link('purchaseReceipt', 'Receipt') : action('buy', 'Save $5 now', true)}</div>`
  let body =
    header +
    '<div class="allocation">' +
    glyph +
    section(preview ? 'Planned mix' : 'Your mix', link('schedule', 'Edit plan ' + icon('next', 14))) +
    '<div class="mixLegend">' +
    legend +
    '</div></div>' +
    schedule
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
  return page(body + credit, { nav: 'jar', cls: 'jarView' })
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
  const labels = scroll.querySelector('.compare.labels')
  if (labels) {
    labels.previousElementSibling.textContent =
      'Apple is furthest below its target. This $5 brings it from 66% to 75% of your Jar.'
    const rows = [...scroll.querySelectorAll('.compare:not(.labels)')]
    labels.remove()
    rows.forEach((row, i) => {
      const [before, after, target] = i ? [34, 25, 10] : [66, 75, 90]
      const [ticker, name, color] = holdings[i]
      row.className = 'allocationChange'
      row.innerHTML =
        mark(ticker, 34) +
        `<div><div class="changeRow"><strong>${name}</strong><span>${before}%</span>${icon('next', 14)}<b>${after}%</b></div>
      <div class="changeRail" style="--share:${after}%;--hue:${color};--target:${target}%"><i></i></div></div>`
    })
    rows.at(-1).nextElementSibling.textContent =
      'Targets are 90% Apple and 10% Tesla. Estimates use current prices.'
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
  if (id === 'plan') previewTargets(phone)
  if (id === 'alerts') {
    const choices = phone.querySelectorAll('.prefs .seg button')
    choices.forEach((button) => {
      button.setAttribute('aria-pressed', button.classList.contains('selected'))
      button.onclick = () =>
        choices.forEach((option) => {
          option.classList.toggle('selected', option === button)
          option.setAttribute('aria-pressed', option === button)
        })
    })
  }
  if (id === 'success') {
    const stamp = phone.querySelector('.success')
    const echo = document.createElement('div')
    echo.innerHTML = ring('balance', -1, true, 18)
    const svg = echo.querySelector('svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.querySelectorAll('[data-focus]').forEach((el) => el.removeAttribute('data-focus'))
    stamp.append(svg)
  }
  const nav = phone.querySelector('.tabs')
  if (nav) floatingTabs(nav)
}

// Keep the same three destinations, including their screen-reader names.
// Rounded silhouettes stay recognizable without text at the resting 24 dp size.
// The Jar uses the same two rounded arcs as the allocation view.
const dockIcons = [
  '<path fill-rule="evenodd" d="M9.32 3.07a4.3 4.3 0 0 1 5.36 0l5.42 4.32a4.3 4.3 0 0 1 1.61 3.36v6.85a4.1 4.1 0 0 1-4.1 4.1H6.39a4.1 4.1 0 0 1-4.1-4.1v-6.85A4.3 4.3 0 0 1 3.9 7.39ZM9.6 16.18a1.05 1.05 0 0 0 0 2.1h4.8a1.05 1.05 0 0 0 0-2.1Z"/>',
  '<g stroke="currentColor" fill="none" stroke-linecap="round"><path stroke-width="2.4" d="M3 8V6a3 3 0 0 1 3-3h2m8 0h2a3 3 0 0 1 3 3v2m0 8v2a3 3 0 0 1-3 3h-2m-8 0H6a3 3 0 0 1-3-3v-2"/></g><circle cx="12" cy="12" r="4.45"/>',
  '<path d="M15.1 4.96A7.7 7.7 0 1 1 7.43 18.20M4.36 12.94A7.7 7.7 0 0 1 8.9 4.96" stroke="currentColor" stroke-linecap="round" stroke-width="4.9" fill="none"/>',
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
          `<button data-go="${name.toLowerCase()}" aria-label="${name}" title="${name}" ${i === active ? 'class="here" aria-current="page"' : ''}><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${dockIcons[i]}</svg></button>`,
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
  move(
    glyph,
    [{ transform: 'scale(.95)' }, { transform: 'scale(1.14)', offset: 0.72 }, { transform: 'scale(1.08)' }],
    280,
    { easing: 'ease-in-out' },
  )
  nav.classList.add('inTransit')
  const glide = spot.animate(
    [
      { transform: 'translateX(' + start + 'px)', easing: 'cubic-bezier(.26,.05,.19,1)' },
      { transform: 'translateX(' + -Math.sign(start) * 2 + 'px)', offset: 0.72, easing: 'ease-out' },
      { transform: 'translateX(0)' },
    ],
    { duration: 280 },
  )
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

// The design study keeps target edits local to the editor. No account state is changed.
function previewTargets(phone) {
  const total = phone.querySelector('.prefs .line')
  const fields = [...phone.querySelectorAll('.weight input')]
  const next = phone.querySelector('.foot .action')
  total.insertAdjacentHTML(
    'beforebegin',
    '<div class="targetRail" aria-hidden="true">' +
      holdings.map(([, , color]) => '<i style="background:' + color + '"></i>').join('') +
      '</div>',
  )
  total.setAttribute('aria-live', 'polite')
  const segments = phone.querySelectorAll('.targetRail i')
  function refresh() {
    let sum = 0
    let valid = true
    fields.forEach((field, i) => {
      const value = field.value.trim()
      const ok = field.disabled || (/^\d{1,3}$/.test(value) && +value > 0 && +value <= 100)
      field.setAttribute('aria-invalid', !ok)
      valid &&= ok
      const weight = !ok || field.disabled ? 0 : Number(value)
      segments[i].style.width = weight + '%'
      segments[i].hidden = !weight
      sum += weight
    })
    next.disabled = !valid || sum !== 100
    total.lastElementChild.textContent = !valid ? 'Enter 1 to 100%' : sum === 100 ? '100%' : sum + '% of 100%'
    total.classList.toggle('incomplete', next.disabled)
  }
  fields.forEach((field) => {
    field.oninput = refresh
    const row = field.closest('.row')
    const remove = row.querySelector('button')
    remove.onclick = () => {
      row.hidden = true
      field.disabled = true
      refresh()
    }
  })
  refresh()
}
