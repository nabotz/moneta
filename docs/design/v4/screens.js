// File-local presentation only. No wallet, camera, storage or price requests.
const root = '../../../'
const eye = root + 'apps/mobile/assets/images/icon.png'
const photo = root + 'apps/mobile/assets/scan/phone-apple-01.jpg'
const path = {
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'm9 6 6 6-6 6',
  prev: 'm15 6-6 6 6 6',
  close: 'M6 6l12 12M6 18 18 6',
  plus: 'M5 12h14M12 5v14',
  check: 'm4 12 5 5L20 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  settings:
    'M10 2h4l.6 2.6 2 .9 2.4-1.1 2.2 3.7-2 1.8v4.2l2 1.8-2.2 3.7-2.4-1.1-2 .9L14 22h-4l-.6-2.6-2-.9L5 19.6l-2.2-3.7 2-1.8V9.9l-2-1.8L5 4.4l2.4 1.1 2-.9L10 2ZM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  explore: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.5 7.5l-3 6-6 3 3-6Z',
  scan: 'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M7 12h10',
  jar: 'M6 3h12v3H6zM7 6v2l-2 3v8q0 2 2 2h10q2 0 2-2v-8l-2-3V6M9 15h6',
  image:
    'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM4 18l5-6 3 3 3-4 5 7M10 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  wallet: 'M20 8V6H5a2 2 0 0 1 0-4h12v4M3 4v15q0 2 2 2h15v-5m1-5h-5a2 2 0 0 0 0 5h5z',
  alert: 'M5 16v-6a7 7 0 0 1 14 0v6l2 2H3zM10 21h4',
  share:
    'M8 11l8-5M8 13l8 5M8 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  warning: 'M12 3 1.5 21h21ZM12 9v5m0 3v.3',
  edit: 'm4 16 12-12 4 4-12 12-5 1zM14 6l4 4',
  launch: 'M11 5H4v15h15v-7M10 14 21 3M14 3h7v7',
  replay: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
}
const icon = (name, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path[name]}"/></svg>`
const go = (to, inner, cls = '', label = '') =>
  `<button class="${cls}" ${to ? 'data-go="' + to + '"' : ''} ${label ? 'aria-label="' + label + '"' : ''}>${inner}</button>`
const tool = (name, to, label) => go(to, icon(name), 'tool', label)
const action = (to, label, gold = false) => go(to, label, 'action' + (gold ? ' gold' : ''))
const link = (to, label) => go(to, label, 'link')
const brand = `<img class="eye" alt="" src="${eye}">`
const signs = `<div class="status">9:41<svg width="54" height="14" viewBox="0 0 54 14" fill="currentColor"><path d="M0 3Q8 -2 16 3L8 13ZM20 13 32 1v12ZM41 3h3V1h4v2h3v10H41Z"/></svg></div>`
const credit =
  '<a class="credit" href="https://www.coingecko.com/en/api" target="_blank" rel="noopener">Powered by CoinGecko API</a>'
const rights =
  '<div class="rights"><a href="https://commons.wikimedia.org/wiki/File:Iphone_back.jpg" target="_blank" rel="noopener">Photo by Pang Kakit</a><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></div>'
const bar = (title, back, extra = '') =>
  `<div class="bar">${back ? tool('back', back, 'Back') : ''}<h2>${title}</h2>${extra}</div>`
const head = (title, extra = '') =>
  `<div class="head"><h1>${title}</h1>${extra}${tool('settings', 'settings', 'Settings')}</div>`
const line = (key, val) => `<div class="line"><span>${key}</span><strong>${val}</strong></div>`
const section = (name, right = '') => `<div class="section"><h3>${name}</h3>${right}</div>`
const note = (text) => `<p class="note">${text}</p>`
const delta = (n) => `<span class="delta ${n < 0 ? 'down' : 'up'}">${n < 0 ? '−' : '+'}${Math.abs(n)}%</span>`
const money = (n) =>
  `<span class="amount">$${Math.floor(n)}<span>.${n.toFixed(2).split('.')[1]}</span></span>`
const mark = (id, size = 40) =>
  `<span class="mark" style="--size:${size}px">${'CYPH RBLX OPENAI SPCX NVDA MU CRCL AAPL TSLA'.split(' ').includes(id) ? '<img alt="" src="marks/' + id + '.png">' : id}</span>`
const toggle = (on) => `<span class="switch ${on ? 'on' : ''}"></span>`
function seg(items, idx, cls = '') {
  return `<div class="seg ${cls}">${items.map(([label, to], i) => go(to, label, i === idx ? 'selected' : '')).join('')}</div>`
}
function tabs(active) {
  return `<nav class="tabs">${['Explore', 'Scan', 'Jar']
    .map((name) => {
      const id = name.toLowerCase()
      return go(id, `<span>${icon(id, 23)}</span>${name}`, active === id ? 'here' : '')
    })
    .join('')}</nav>`
}
function page(body, { nav = '', foot = '', cls = '', overlay = '' } = {}) {
  return `${signs}<div class="scroll ${cls}">${body}</div>${foot ? '<div class="foot">' + foot + '</div>' : ''}${nav ? tabs(nav) : ''}<div class="gesture"></div>${overlay}`
}
const titles = (title, sub) => `<div class="grow"><strong>${title}</strong><small>${sub}</small></div>`
function market([id, name, price, change, to], meta = id) {
  const inner =
    mark(id) +
    titles(name, meta) +
    `<div class="right"><strong>$${price}</strong><small>${delta(change)}</small></div>`
  return to ? go(to, inner, 'row') : `<div class="row">${inner}</div>`
}
const stocks = [
  ['SPCX', 'SpaceX', '144.70', 9.5],
  ['NVDA', 'Nvidia', '127.98', -4.5, 'company'],
  ['MU', 'Micron Technology', '767.63', 5.9],
  ['CRCL', 'Circle Internet Group', '45.54', 6.9],
]
const apple = ['AAPL', 'Apple', '347.51', 2.1, 'apple']
const movers = [
  ['CYPH', '9.91', 460.1],
  ['RBLX', '77.53', 29.4],
  ['OPENAI', '954.82', 27.7],
]
function chart(id, mini = false) {
  const values = series[id],
    lo = Math.min(...values),
    hi = Math.max(...values)
  const w = mini ? 154 : 350,
    h = mini ? 56 : 158,
    pad = mini ? 3 : 7
  const pts = values.map((p, i) => [
    +(pad + ((w - pad * 2) * i) / (values.length - 1)).toFixed(2),
    +(h - pad - (mini ? 9 : 0) - ((h - pad * 2 - (mini ? 9 : 0)) * (p - lo)) / (hi - lo)).toFixed(2),
  ])
  const d = 'M' + pts.join(' L')
  return `<svg class="${mini ? 'spark' : 'plot'}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" ${id === 'NVDA' ? 'data-scrub tabindex="0" role="slider" aria-label="Nvidia token price" aria-valuemin="0" aria-valuemax="168" aria-valuenow="168"' : ''}>
    <path d="${d} V${h} H0Z" fill="currentColor" opacity=".048"/>
    <path d="${d}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${mini ? 1.55 : 2}"/>
    ${mini ? '' : `<circle cx="${w - pad}" cy="${pts.at(-1)[1]}" r="4" fill="currentColor"/><g class="cursor" visibility="hidden"><path d="M0 0V${h}" stroke="currentColor" stroke-dasharray="3 4"/><circle r="5" stroke="#0a0a0b" stroke-width="2" fill="currentColor"/></g>`}
  </svg>`
}
const search = (value = '', to = 'search') =>
  go(
    value ? 'explore' : to,
    icon('search', 21) +
      `<span>${value || 'Search companies and funds'}</span>` +
      (value ? icon('close', 19) : ''),
    'search' + (value ? ' filled' : ''),
  )
const categories = (idx = 0) =>
  seg(
    [
      ['Stocks', 'explore'],
      ['ETFs', 'etfs'],
      ['Gold', 'gold'],
    ],
    idx,
    'category',
  )
function explore(id = 'explore') {
  const find = id === 'search' || id === 'nohits',
    offline = id === 'offline',
    empty = id === 'nohits'
  const group = id === 'etfs' ? 1 : id === 'gold' ? 2 : 0
  const cards = movers
    .map(([ticker, p, c]) =>
      go(
        'mover' + ticker,
        `<div>${mark(ticker, 26)}${ticker}</div><b>$${p}</b>${delta(c)}${chart(ticker, true)}`,
        'mover',
      ),
    )
    .join('')
  const result = empty
    ? `<div class="empty">${icon('search', 36)}<h2>No matches for “Applr”</h2><p>Check the spelling or try a ticker like AAPL.</p>${link('search', 'Search for Apple')}</div>`
    : find
      ? market(apple)
      : group === 1
        ? market(['QQQ', 'Invesco QQQ ETF', '653.29', -2.1, 'fund']) +
          go(
            'etf',
            mark('SOXL') + titles('Direxion Semiconductor', 'SOXL, 3× daily') + icon('next', 18),
            'row',
          )
        : group === 2
          ? market(['XAU', 'Gold', '3,734.45', 0.9], 'XAU, Tether Gold')
          : stocks.map((s) => market(s)).join('')
  return page(
    head('Explore') +
      search(empty ? 'Applr' : find ? 'Apple' : '') +
      (offline ? '<div class="notice">Offline. Showing saved prices.</div>' : '') +
      (find
        ? ''
        : section('Weekly movers', go('moreMovers', '7 days ' + icon('next', 16), 'more')) +
          `<div class="movers">${cards}</div>`) +
      categories(group) +
      (find ? '' : section(['Companies', 'Funds', 'Commodities'][group], '<small>Price / 7 days</small>')) +
      result +
      credit +
      (offline ? link('explore', 'Try again') : ''),
    { nav: 'explore', cls: offline ? 'home cached' : 'home' },
  )
}
const ranges = () => seg([['1W'], ['1M'], ['1Y']], 0, 'period')
function detail(id) {
  const nv = id === 'company',
    lever = id === 'etf',
    fund = id === 'fund',
    ap = id === 'apple'
  const mover = movers.find((m) => id.endsWith(m[0]))
  const [ticker, name, p, c] = nv
    ? ['NVDA', 'Nvidia', 133.48, -12.79]
    : lever
      ? ['SOXL', 'Direxion Semiconductor', null, -36.07]
      : fund
        ? ['QQQ', 'Invesco QQQ ETF', 653.29, -2.1]
        : ap
          ? ['AAPL', 'Apple', 347.51, 2.1]
          : [mover[0], { CYPH: 'Cypherpunk', RBLX: 'Roblox', OPENAI: 'OpenAI' }[mover[0]], mover[1], mover[2]]
  const label = nv || ap ? 'xStocks' : lever ? '3× daily ETF' : fund ? 'Nasdaq 100' : 'Token on Solana'
  const token =
    nv || ap ? 'Token price on Solana. The exchange share price can differ.' : 'Token price on Solana.'
  let body =
    bar(ticker, 'explore') +
    `<div class="identity">${titles(name, label)}${mark(ticker, 52)}</div>
    <div class="hero">${p ? money(+p) : '<small>7-day low</small>' + money(30.37)}</div>
    <div class="interval">${delta(c)}<span id="date">Past 7 days</span></div>`
  if (series[ticker])
    body +=
      chart(ticker) +
      `<div class="axis">${nv ? '<span>1 Dec</span><span>8 Dec</span>' : lever ? '<span>Low $30.37</span><span>High $48.27</span>' : '<span>7 days ago</span><span>Today</span>'}</div>` +
      ranges()
  body += note(token)
  if (lever)
    body +=
      section('Leveraged fund', icon('warning')) +
      '<p>This fund targets 3× the daily return of its index. Losses can be larger. Over several days, returns can differ from 3× the index return.</p>' +
      note('Buying is unavailable for this fund.')
  if (fund)
    body +=
      section('Fund overview') +
      line('Expense ratio', '0.18%') +
      line('Dividend yield', '0.45%') +
      line('Net assets', '$462.4B') +
      section('Largest holdings', '<small>4 Dec 2026</small>') +
      [
        ['AAPL', 'Apple', 8.63],
        ['NVDA', 'Nvidia', 6.16],
        ['MSFT', 'Microsoft', 5.96],
      ]
        .map(
          ([k, n, v]) =>
            `<div class="row">${mark(k, 34)}<div class="grow">${n}<div class="rail"><i style="width:${v * 10}%"></i></div></div>${v}%</div>`,
        )
        .join('') +
      note('Bar scale runs from 0 to 10% of the fund.')
  if (nv)
    body +=
      section('Why it moved') +
      '<p>Reports of restricted H200 chips reaching a China-linked buyer raised regulatory concerns for Nvidia.</p>' +
      note('CoinGecko, 5 Dec 2026') +
      section('About this token') +
      line('Holders on Solana', '235,802') +
      line('Issuer', 'xStocks') +
      note('The issuer can freeze or pause this token.')
  if (ap)
    body +=
      section('About this token') +
      line('Issuer', 'xStocks') +
      line('Token program', 'Token-2022') +
      note('No price history is available for the sample.')
  return page(body + note('Not financial advice.'), {
    foot:
      credit +
      (lever
        ? '<button class="action" disabled>Buying unavailable</button>'
        : action(
            ap ? 'direct' : 'amount' + ticker,
            'Buy $5 of ' + (nv ? 'Nvidia' : ap ? 'Apple' : ticker),
            true,
          ) + link('plan', 'Add to Jar')),
  })
}

const holdings = [
  ['AAPL', 'Apple', '#00c3cb'],
  ['TSLA', 'Tesla', '#f28881'],
]
function ring(mode = 'balance', focus = -1, saved = false) {
  const plan = mode === 'preview',
    missing = ['loading', 'failed'].includes(mode),
    plain = missing || mode === 'empty'
  const weights = plan ? [90, 10] : saved ? [75, 25] : [66, 34],
    values = saved ? [14.95, 5.02] : [9.95, 5.02]
  const total = plain || plan ? 0 : saved ? 19.97 : 14.97
  const radius = 104,
    gap = 5
  let angle = 0,
    marks = '',
    paths = ''
  const pos = (a) => [Math.sin((a * Math.PI) / 180) * radius, -Math.cos((a * Math.PI) / 180) * radius]
  if (!plain)
    holdings.forEach(([k, n, color], i) => {
      const span = weights[i] * 3.6,
        [x, y] = pos(angle + span / 2),
        mute = focus !== -1 && focus !== i
      const d =
        'M' +
        pos(angle + gap / 2) +
        ' A104 104 0 ' +
        (span - gap > 180 ? 1 : 0) +
        ' 1 ' +
        pos(angle + span - gap / 2)
      paths += `<path class="arc ${mute ? 'mute' : ''}" style="--arc:${color}" d="${d}" pathLength="100" data-focus="${i}"/><path stroke="transparent" stroke-width="44" d="${d}" data-focus="${i}"/>`
      marks += `<button data-focus="${i}" aria-label="Focus ${n}, ${weights[i]}%" aria-pressed="${focus === i}" class="orbit ${mute ? 'mute' : ''}" style="left:${124 + x}px;top:${124 + y}px">${mark(k, 30)}</button>`
      angle += span
    })
  const title =
    focus >= 0 ? holdings[focus][1] : plan ? 'Planned mix' : missing ? 'Jar total' : 'Total in Jar'
  const sub =
    focus >= 0
      ? weights[focus] + (plan ? '% target' : '% of Jar')
      : missing
        ? mode === 'loading'
          ? 'Loading'
          : 'Unavailable'
        : 'Simulated'
  const center = `<span>${title}</span>${missing ? '<b class="placeholder"></b>' : money(focus >= 0 && !plan ? values[focus] : total)}<small>${sub}</small>`
  return `<div class="ring ${plan ? 'planned' : ''}"><svg viewBox="-124 -124 248 248" fill="none">${plain ? '<circle class="track" r="104"/>' : paths}</svg>${marks}${go('resetFocus', center, 'center')}</div>`
}
function mix(focus = -1, saved = false, plan = false) {
  return holdings
    .map(([id, name, c], i) => {
      const weight = (plan ? [90, 10] : saved ? [75, 25] : [66, 34])[i]
      const price = (saved ? ['14.95', '5.02'] : ['9.95', '5.02'])[i]
      return `<button class="row mix ${focus === i ? 'chosen' : ''}" data-focus="${i}" aria-pressed="${focus === i}">
      ${mark(id, 38)}${titles(name, id)}<span class="portion" style="--arc:${c}">${weight}%</span>${plan ? '' : `<strong>$${price}</strong>`}
    </button>`
    })
    .join('')
}
function jar(mode = 'balance', focus = -1, saved = false) {
  const plan = mode === 'preview',
    fail = mode === 'failed',
    loading = mode === 'loading'
  let body = head('Jar', tool('wallet', 'wallet', 'Wallet')) + ring(mode, focus, saved)
  if (mode === 'empty')
    body +=
      '<h2>Start a weekly Jar</h2><p>Choose companies and a weekly amount. You approve each save in your wallet.</p>' +
      action('plan', 'Set up my Jar')
  else if (fail)
    body +=
      '<h2>Holdings unavailable</h2><p>Check your connection and refresh your Jar before saving.</p>' +
      action('jar', 'Refresh holdings')
  else if (loading) body += skeleton(3)
  else
    body +=
      `<div class="next">${titles(saved ? 'Saved $5.00 in Apple' : 'Next save in Apple', saved ? 'Simulated purchase' : 'Wednesday, 16 Dec')}${link('schedule', 'Edit plan')}</div>` +
      (saved ? action('purchaseReceipt', 'View receipt') : action('buy', 'Save $5.00 now', true)) +
      section(
        plan ? 'Planned mix' : 'Your mix',
        plan ? '<small>Targets</small>' : link('recap', 'This week ' + icon('next', 16)),
      ) +
      mix(focus, saved, plan)
  return page(body + credit, { nav: 'jar' })
}
function recap() {
  return page(
    bar('This week', 'jar') +
      '<div class="hero">' +
      money(10.25) +
      '</div>' +
      note('Two simulated purchases') +
      section('Saved in your Jar') +
      market(['AAPL', 'Apple', '5.25', -1.4], 'Demo purchase') +
      market(['TSLA', 'Tesla', '5.00', -13.8], 'Demo purchase') +
      note('Percentages show each token’s price change over 7 days.') +
      section('Last payment') +
      line('Paid in SKR', '631.591104') +
      line('USD equivalent', '$5.25') +
      link('receipt', 'View receipt') +
      credit,
    { nav: 'jar' },
  )
}
function plan(step) {
  let body = bar('Weekly plan', step ? 'plan' : 'jar') + note(step ? 'Step 2 of 2' : 'Step 1 of 2')
  body += step
    ? '<h1>Set your schedule</h1><label>Weekly amount in USD<input type="text" inputmode="decimal" value="5.00"></label>' +
      section('Save day') +
      seg(
        ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => [x]),
        2,
        'days',
      ) +
      go('', titles('Weekly reminder', 'Wednesday at 9 am') + toggle(true), 'row option') +
      go('alerts', titles('Price moves', '5% in 7 days') + icon('next'), 'row') +
      note('Each purchase needs your wallet approval. You can skip a week.')
    : '<h1>Choose companies</h1><p>Set a target for each company. Each week, your save goes to the one furthest below target.</p>' +
      holdings
        .map(
          ([k, n], i) =>
            `<div class="row">${mark(k)}${titles(n, k)}<label class="weight"><input aria-label="${n} percent" inputmode="numeric" value="${i ? 10 : 90}">%</label>${tool('close', '', 'Remove ' + n)}</div>`,
        )
        .join('') +
      line('Total', '100%') +
      section('Add a company') +
      search('', 'picker') +
      credit
  return page(body, {
    foot:
      action(step ? 'jar' : 'schedule', step ? 'Save $5 weekly plan' : 'Continue to schedule') +
      link('jar', 'Cancel'),
  })
}
function why() {
  return (
    section('Why this $5?') +
    note('Apple is furthest below target. The plan is 90% Apple and 10% Tesla.') +
    '<div class="compare labels"><span>Company</span><span>Now</span><span>After</span></div>' +
    holdings
      .map(
        ([k, n], i) =>
          `<div class="compare"><strong>${mark(k, 26)}${n}</strong>${(i ? [34, 25] : [66, 75]).map((v) => `<div>${v}%<div class="rail"><i style="width:${v}%"></i><em style="left:${i ? 10 : 90}%"></em></div></div>`).join('')}</div>`,
      )
      .join('') +
    note('Ticks mark targets. Estimates use current prices.')
  )
}
function buy(id) {
  const skr = ['skr', 'expired', 'signskr', 'directSkr'].includes(id),
    expired = id === 'expired',
    main = id === 'mainnet',
    sign = id.startsWith('sign')
  const weekly = ['buy', 'skr'].includes(id)
  let body =
    bar(main ? 'Review buy' : 'Review Demo buy', sign ? (skr ? 'skr' : 'buy') : weekly ? 'jar' : 'explore') +
    '<div class="identity">' +
    titles('Apple', 'AAPL / xStocks') +
    mark('AAPL', 48) +
    '</div><div class="hero">' +
    money(5) +
    '</div>'
  if (!main && !sign)
    body +=
      '<div class="pay"><strong>Pay with</strong>' +
      seg(
        [
          ['USDC', weekly ? 'buy' : 'direct'],
          ['SKR', weekly ? 'skr' : 'directSkr'],
        ],
        skr ? 1 : 0,
      ) +
      '</div>'
  if (expired)
    body += '<h3>SKR price expired</h3><p>Refresh the price or switch to USDC to review this purchase.</p>'
  else if (skr)
    body += line('Simulated payment', '601.515337 SKR') + note('$0.00831234 per SKR, 13 Dec at 09:23:29 UTC')
  if (weekly) body += why()
  if (sign)
    body +=
      section('Simulated holding') +
      line('Apple tokens', '0.01469723') +
      line('Token price', '$340.20') +
      line('Network', 'Demo') +
      section('Wallet approval')
  body +=
    note(
      main
        ? 'Mainnet uses real USDC and SOL. Creating a token account may require a SOL deposit.'
        : 'Sign a wallet message to simulate this buy. No funds or fees are needed.',
    ) + note('Not financial advice.')
  const cta = expired
    ? action('skr', 'Refresh SKR price')
    : main
      ? action('mainnet', 'Get swap quote', true)
      : sign
        ? action('signing', 'Sign Demo message', true)
        : action(skr ? 'signskr' : 'sign', 'Review Demo amount', true)
  return page(body, { foot: credit + cta })
}
function receipt(id) {
  const share = id === 'share'
  return page(
    bar('Demo receipt', 'success', share ? '' : tool('share', 'share', 'Share receipt')) +
      '<div class="identity">' +
      titles('Apple', 'Simulated buy') +
      mark('AAPL', 48) +
      '</div><h1>0.01510747 AAPL</h1>' +
      section('Payment') +
      line('Paid in SKR', '631.591104') +
      line('USD equivalent', '$5.25') +
      line('Price per SKR', '$0.00831234') +
      line('Price time', '13 Dec, 09:18:28 UTC') +
      section('Wallet message') +
      line('Network', 'Demo') +
      line('Wallet', 'G85CJY…8GhnG9') +
      line('Signature', 'Hidden in preview') +
      credit,
    {
      foot: action('jar', 'View Jar') + link('explore', 'Done'),
      overlay: share
        ? sheet(
            'Share receipt',
            'receipt',
            '<div class="sharetext">Moneta receipt<br>Simulated Demo buy of Apple.<br>Seeker verified</div><p>Only this text will be shared.</p>' +
              action('receipt', 'Open Android share sheet'),
          )
        : '',
    },
  )
}
function sheet(title, back, body) {
  return `<div class="veil"><section class="sheet"><div class="handle"></div>${section(title, tool('close', back, 'Close'))}${body}</section></div>`
}

function scan(id) {
  const result = id === 'results',
    pending = id === 'detecting',
    denied = id === 'permission',
    miss = id === 'miss'
  const hdr = `<div class="head word">${brand}moneta${tool('settings', 'settings', 'Settings')}</div>`
  if (denied)
    return page(
      hdr +
        '<div class="empty">' +
        icon('scan', 52) +
        '<h2>Camera access is off</h2><p>Allow camera access in Android Settings, or choose an existing photo.</p>' +
        action('scan', 'Open settings') +
        link('results', 'Try the sample photo') +
        '</div>',
      { nav: 'scan' },
    )
  if (id === 'scan')
    return page(
      hdr +
        `<div class="camera"><img src="${photo}" alt="Three iPhones"><div class="brackets">${'<i></i>'.repeat(4)}</div><strong>Point at something you use</strong></div>` +
        note(
          'Photos may go to Google Gemini and Cloudflare Workers AI. Google may use them to improve its products. Avoid personal photos.',
        ) +
        `<div class="shutter">${go('results', icon('image') + 'Gallery')}${go('detecting', '', 'snap', 'Take photo')}${go('results', 'Try sample<br>photo')}</div>`,
      { nav: 'scan', cls: 'viewfinder' },
    )
  return page(
    bar('Scan', 'scan', link('scan', 'Retake')) +
      `<div class="photo"><img alt="Three iPhones" src="${photo}">${result ? ['AAPL', 'AVGO', 'MU'].map((x) => '<span class="pin">' + x + '</span>').join('') : ''}</div>` +
      (pending
        ? '<h2>Finding companies</h2>' + skeleton(2) + link('scan', 'Cancel')
        : miss
          ? '<h2>No company found</h2><p>Try a closer shot of the brand name or search by company.</p>' +
            action('scan', 'Take another photo') +
            link('search', 'Search companies')
          : '<h2>Behind this photo</h2>' +
            note('Sample result with saved prices') +
            market(apple, 'Designs the iPhone') +
            market(['AVGO', 'Broadcom', '312.98', 1.1], 'Supplies wireless chips') +
            market(['MU', 'Micron', '705.67', 3.4], 'Makes phone memory')) +
      rights,
    {
      cls: 'scanResult',
      foot: result
        ? credit + action('direct', 'Review $5 Demo buy of Apple', true) + link('plan', 'Open a Jar draft')
        : '',
    },
  )
}
function start(id) {
  const wallet = id === 'wallet'
  return page(
    `<div class="heroArt ${wallet ? 'smallArt' : ''}"><img src="../argus/argus-splash-motif.svg" alt=""><strong>moneta</strong></div>` +
      (wallet
        ? '<h1>Connect a wallet</h1><p>Use your Solana wallet to approve each purchase. Connecting alone moves no funds.</p>' +
          section('Current network', link('network', 'Change')) +
          line('Demo', 'No funds needed') +
          note('In Demo, you sign a message to add a simulated holding on this phone.')
        : '<h1>Own what you see</h1><p>Scan a product to find the companies behind it. Save a little each week in your Jar.</p>' +
          note('Explore without a wallet. Try a simulated buy in Demo when you’re ready.')),
    {
      foot:
        action(wallet ? 'jar' : 'explore', wallet ? 'Connect wallet' : 'Explore companies') +
        link(wallet ? 'explore' : 'wallet', wallet ? 'Keep browsing' : 'Connect wallet'),
    },
  )
}
const option = (to, label, sub, after = icon('next', 19)) => go(to, titles(label, sub) + after, 'row option')
function settings(id) {
  let body
  if (id === 'network')
    body =
      bar('Network', 'settings') +
      option('settings', 'Demo', 'Simulate a buy with a signed wallet message.', icon('check')) +
      option('mainnet', 'Mainnet', 'Use real USDC and SOL. Set an RPC URL first.', '')
  else if (id === 'alerts' || id === 'blocked')
    body =
      bar('Price moves', 'schedule') +
      '<h1>Jar price alerts</h1><p>Get an alert when a company in your Jar moves up or down over 7 days.</p>' +
      option(
        id === 'blocked' ? 'alerts' : 'blocked',
        'Price moves',
        id === 'blocked' ? 'Notifications blocked' : 'Notifications on',
        toggle(id === 'alerts'),
      ) +
      (id === 'blocked'
        ? '<p>Allow notifications in Android Settings to receive alerts.</p>' +
          action('alerts', 'Open settings')
        : section('Alert threshold') +
          seg([['3%'], ['5%'], ['10%']], 1) +
          section('Delivery') +
          note('At most one alert per company and two in total each day. No alerts between 9 pm and 8 am.') +
          action('notification', 'Send a test alert'))
  else
    body =
      bar('Settings', 'explore') +
      section('Connection') +
      option('wallet', 'Wallet', 'G85CJY…8GhnG9') +
      option('network', 'Network', 'Demo') +
      option('cluster', 'Cluster', 'Configure Solana RPC URLs') +
      section('Appearance') +
      seg([['Light'], ['Dark'], ['System']], 1) +
      section('Jar') +
      option('alerts', 'Price moves', '5% over 7 days') +
      option('schedule', 'Weekly reminder', 'Wednesday at 9 am') +
      note('Moneta v1.0.0')
  return page(body)
}
function outside(id) {
  const notif = id === 'notification',
    noPlan = id === 'widgetEmpty'
  const closed = id === 'widgetDone' || id === 'widgetWait'
  const fallback = closed
    ? '<small>Weekly save</small><h2>' +
      (id === 'widgetDone' ? 'Saved this week' : 'Open Jar to plan your save') +
      '</h2><div class="quotes"><span>AAPL $347.51 ' +
      delta(2.1) +
      '</span><span>NVDA $135.58 ' +
      delta(-4.2) +
      '</span></div><small>Source: CoinGecko, 1:54 PM</small>'
    : ''
  const body = notif
    ? `<div class="notification"><div class="appname">${brand}Moneta</div><small>Powered by CoinGecko API</small><h3>Tesla is down 14.1% this week</h3><p>Your $5 buys more today.</p><div>${link('alertBuy', 'Review $5 buy')}${link('jar', 'Not now')}</div></div>`
    : `<div class="widget" ${closed ? 'data-go="jar"' : ''}>${
        closed
          ? fallback
          : noPlan
            ? '<strong>Weekly save</strong><h2>Start a Jar</h2><p>Choose companies and set a weekly amount.</p>' +
              link('plan', 'Set up my Jar')
            : '<div class="widgettop"><div><small>Weekly save on Wednesday</small>' +
              money(5.25) +
              '<div>into Apple stock</div></div>' +
              action('widgetBuy', 'Save now', true) +
              '</div><div class="quotes"><span>AAPL $340.77 ' +
              delta(-1.4) +
              '</span><span>TSLA $352.42 ' +
              delta(-13.8) +
              '</span></div><small>Source: CoinGecko, 5:07 PM</small>'
      }</div>`
  return page(
    '<div class="wall"><div class="clock">9:41</div><div>Sunday, 13 December</div>' +
      body +
      go('explore', brand + 'Moneta', 'launcher') +
      '</div>',
    { cls: 'outside' },
  )
}
const skeleton = (n) =>
  '<div aria-label="Loading">' +
  Array.from(
    { length: n },
    () => '<div class="row bones"><b></b><div class="grow"><i></i><i></i></div><i></i></div>',
  ).join('') +
  '</div>'
function interstitial(id) {
  const win = id === 'success',
    err = id === 'cancelled'
  return page(
    '<div class="empty inter">' +
      (win ? '<div class="success">' + mark('AAPL', 72) + '</div>' : icon('wallet', 48)) +
      (win
        ? '<h2>Demo buy confirmed</h2><h1>0.01469723</h1><strong>Simulated Apple tokens</strong><p>You saved $5.00 in Demo. No funds moved.</p>'
        : err
          ? '<h2>Signature declined</h2><p>No purchase was recorded. Review the amount before trying again.</p>'
          : '<h2>Check your wallet</h2><p>Sign the Demo message for $5.00 of Apple. Return here to see the result.</p>') +
      '</div>',
    {
      foot: win
        ? action('jar', 'View Jar') + link('purchaseReceipt', 'View receipt')
        : err
          ? action('buy', 'Review purchase') + link('jar', 'Return to Jar')
          : link('cancelled', 'Cancel request'),
    },
  )
}
function renderScreen(id, focus = -1, saved = false) {
  switch (id) {
    case 'intro':
    case 'wallet':
      return start(id)
    case 'explore':
    case 'search':
    case 'nohits':
    case 'offline':
    case 'etfs':
    case 'gold':
      return explore(id)
    case 'company':
    case 'etf':
    case 'fund':
    case 'apple':
    case 'moverRBLX':
    case 'moverCYPH':
    case 'moverOPENAI':
      return detail(id)
    case 'scan':
    case 'results':
    case 'permission':
    case 'detecting':
    case 'miss':
      return scan(id)
    case 'jar':
      return jar('balance', focus, saved)
    case 'focused':
      return jar('balance', 0, saved)
    case 'empty':
    case 'preview':
    case 'loading':
    case 'failed':
      return jar(id)
    case 'recap':
      return recap()
    case 'plan':
    case 'schedule':
      return plan(id === 'schedule')
    case 'picker':
      return page(bar('Add a company', 'plan') + search() + stocks.map((s) => market(s)).join('') + credit)
    case 'alerts':
    case 'blocked':
    case 'network':
    case 'settings':
      return settings(id)
    case 'widgetDone':
    case 'widgetWait':
    case 'widget':
    case 'widgetEmpty':
    case 'notification':
      return outside(id)
    case 'directSkr':
    case 'buy':
    case 'direct':
    case 'sign':
    case 'signskr':
    case 'skr':
    case 'expired':
    case 'mainnet':
      return buy(id)
    case 'receipt':
    case 'share':
      return receipt(id)
    case 'signing':
    case 'cancelled':
    case 'success':
      return interstitial(id)
    case 'purchaseReceipt':
      return page(
        bar('Demo receipt', 'success') +
          section('Apple', mark('AAPL')) +
          '<h1>0.01469723 AAPL</h1>' +
          line('Simulated payment', '$5.00 USDC') +
          line('Token price', '$340.20') +
          line('Wallet', 'G85CJY…8GhnG9') +
          line('Network', 'Demo') +
          line('Wallet message signature', 'Hidden in preview') +
          credit,
        { foot: action('jar', 'View Jar') + link('share', 'Share receipt') },
      )
    case 'amountCOPX':
    case 'amountNVDA':
    case 'amountQQQ':
    case 'amountCYPH':
    case 'amountOPENAI':
    case 'amountRBLX': {
      const key = id.slice(6)
      const name = {
        COPX: 'Copper Miners ETF',
        NVDA: 'Nvidia',
        QQQ: 'Invesco QQQ ETF',
        CYPH: 'Cypherpunk',
        RBLX: 'Roblox',
        OPENAI: 'OpenAI',
      }[key]
      return buy('direct')
        .replace('Apple', name)
        .replaceAll(mark('AAPL', 48), mark(key, 48))
        .replace('AAPL / xStocks', key + ' / Solana')
        .replaceAll(/data-go="(direct|directSkr|sign)"/g, '')
    }
    case 'cluster':
      return page(
        bar('Cluster', 'settings') +
          section('Solana RPC') +
          option('network', 'Mainnet', 'Set RPC URL') +
          option('network', 'Devnet', 'Default cluster'),
      )
    case 'alertBuy':
      return buy('direct')
        .replace('Apple', 'Tesla')
        .replaceAll('AAPL', 'TSLA')
        .replaceAll(/data-go="(direct|directSkr|sign)"/g, '')
    case 'widgetBuy':
      return buy('buy')
        .replaceAll('$5.00', '$5.25')
        .replace('Why this $5?', 'Why this $5.25?')
        .replaceAll(/data-go="(buy|skr|sign)"/g, '')
    case 'after':
      return jar('balance', focus, true)
    case 'walletError':
      return page(
        bar('Review Demo buy', 'direct') +
          section('Apple', mark('AAPL')) +
          '<div class="hero">' +
          money(5) +
          '</div>' +
          line('Simulated holding', '0.01438807 AAPL') +
          line('Sample token price', '$347.51') +
          section('Wallet could not sign') +
          '<p>Open your wallet and try signing the Demo message again. No funds moved.</p>',
        { foot: credit + action('signing', 'Sign Demo message', true) },
      )
    case 'profile':
      return page(
        bar('COPX', 'etfs') +
          section('Global X Copper Miners ETF', mark('COPX', 48)) +
          section('Fund data unavailable') +
          note('There’s no fund profile for COPX yet. Holdings, sectors and fees are unavailable.') +
          section('About this token') +
          line('Issuer', 'Backpack Securities') +
          line('Token program', 'Token-2022') +
          line('Decimals', '6') +
          line('DEX liquidity', '$112,549') +
          line('Holders on Solana', '5,890') +
          line('Quote updated', '11 Dec 2026') +
          note('Not financial advice.'),
        { foot: credit + action('amountCOPX', 'Buy COPX', true) },
      )
    case 'fetch':
      return page(
        head('Explore') +
          search() +
          section('Weekly movers') +
          '<div class="movers bones">' +
          '<b></b>'.repeat(3) +
          '</div>' +
          categories() +
          skeleton(4),
        { nav: 'explore' },
      )
  }
}
