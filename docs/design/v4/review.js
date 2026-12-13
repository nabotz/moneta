// Each comparison keeps the original Android capture intact.
const groups = {
  Discover: [
    [
      'explore',
      'Explore',
      'T8/mover-sparklines/default',
      'Focus gives two movers room for a larger chart. Swipe or tap 7 days for the third. Compact fits all three at once. Tap Nvidia to scrub its chart.',
    ],
    [
      'search',
      'Search',
      'T8/explore-home/slim/search',
      'Typing clears the mover row so results start directly below the filter.',
    ],
    [
      'company',
      'Company',
      'T8/explore-nvidia-insights',
      'Drag across the plot or use the arrow keys for hourly Nvidia token prices. The sticky buy action stays clear of the plot.',
    ],
    [
      'etfs',
      'ETF list',
      'T8/explore-home/slim/etfs',
      'Keep the same price column across categories. Funds without marks use their ticker.',
    ],
    [
      'etf',
      'Leveraged ETF',
      'T8/06-soxl-leverage',
      'SOXL has a real captured chart but no visible current quote in this evidence. Label the low explicitly. Keep the warning before the unavailable control.',
    ],
    [
      'fund',
      'Fund holdings',
      'T12/listing/06-etf',
      'QQQ has profile data and no sample time series. Show the holdings chart with its own scale.',
    ],
    [
      'gold',
      'Gold',
      'T8/phone-explore/explore-gold',
      'The metal uses the same token quote grammar as stocks. Gold remains reserved for financial actions and existing pin graphics.',
    ],
  ],
  'First use': [
    [
      'intro',
      'Onboarding',
      'T1/jar-disconnected',
      'A single optional introduction ties the Argus mark to camera discovery. Keep Explore as the launch route.',
      true,
    ],
    [
      'wallet',
      'Connect wallet',
      'T1/jar-disconnected',
      'Name the network before the handoff. The native wallet owns authorization. This mock cannot connect.',
      true,
    ],
  ],
  Camera: [
    [
      'scan',
      'Scan',
      'T5/v3-scan-camera',
      'The sample photo stands in for a live feed. Keep the shutter in reach and request camera access only on press.',
    ],
    [
      'results',
      'Scan results',
      'T5/scan-jar-draft-results',
      'Fixed slots identify matches. The v1 response supplies no object coordinates. The order matches the list.',
    ],
    [
      'apple',
      'Sample company',
      'T7/jar-ring/07-asset-detail-buy',
      'An explicit gap in sample history keeps an unsupported chart out of the page.',
    ],
  ],
  Buy: [
    [
      'buy',
      'Weekly review',
      'T14/ui-polish/after-buy-dark-100',
      'Read one row horizontally to compare before and after. The vertical marks are the 90% and 10% targets.',
    ],
    [
      'skr',
      'Pay with SKR',
      'T15/07-skr-review-dark-100',
      'SKR is a Demo choice. Keep cost in USD and show units, conversion and source time before signing.',
    ],
    [
      'direct',
      'One-time buy',
      'T7/jar-ring/09-review-demo-amount',
      'Show the mix explanation only for a valid weekly reservation. USDC is the default.',
    ],
    [
      'sign',
      'Sign message',
      'T7/jar-ring/10-sign-demo-message',
      'The quote and estimated token amount appear before a separate signing action.',
    ],
    [
      'signing',
      'Wallet handoff',
      'T15/02-fake-wallet-skr-message',
      'Waiting is a Moneta surface. Only the external wallet can sign. Choose the next frame to review the verified result.',
      true,
    ],
    [
      'success',
      'Success',
      'T6/v3-demo-receipt',
      'Replace waiting with a single brand mark and the verified quantity. State that Demo moved no funds.',
      true,
    ],
    [
      'receipt',
      'Receipt',
      'T15/03-skr-demo-receipt-200',
      'The $5.25 QA receipt is a separate saved example. Keep full precision and the signed price time. The mock omits the signature.',
    ],
    [
      'share',
      'Genesis share',
      'T12/listing/03-demo-receipt',
      'Only verified Genesis holders see Share receipt. Preview the exact three lines before the Android chooser. No amount, wallet ID or signature.',
      true,
    ],
    [
      'mainnet',
      'Mainnet buy',
      'T15/10-mainnet-usdc-review',
      'Keep real USDC and SOL costs explicit. No SKR switch in Mainnet.',
    ],
  ],
  'Weekly Jar': [
    [
      'jar',
      'Jar',
      'T14/ui-polish/after-jar-dark-100',
      'Try a logo, segment or row. A second tap or the centre restores the total. Compact leaves the marks in the list.',
    ],
    [
      'focused',
      'Company focus',
      'T14/ui-polish/after-jar-dark-100-mix',
      'Apple stays in place. The centre switches to its dollar value and share. A text underline echoes selection in the list.',
      true,
    ],
    [
      'after',
      'After saving',
      'T7/integration/04-confirmed-weekly-save',
      'A $5 Apple save moves the illustrative balance from $14.97 to $19.97 at constant prices. Suppress another save while this week is complete.',
      true,
    ],
    [
      'recap',
      'This week',
      'T14/ui-polish/after-jar-dark-100-mix',
      'Separate the two purchase amounts from market changes. The last payment leads back to its receipt.',
    ],
    [
      'plan',
      'Plan weights',
      'T7/ui/clarity/weight-editor',
      'Keep percentage inputs beside the company names. Validate the total before continuing.',
    ],
    [
      'picker',
      'Company picker',
      'T7/ui/jar-picker-one-tap',
      'Search and the eligible catalog share one scroll.',
    ],
    [
      'schedule',
      'Schedule',
      'T7/ui/v3-schedule',
      'Choose a day and an amount, then explicitly save the plan. This changes a reminder and buys nothing.',
    ],
    [
      'preview',
      'First save',
      'T7/jar-ring/06-jar-planned-mix',
      'Muted arcs preview targets only after a successful empty holdings read. The total remains zero.',
    ],
  ],
  Android: [
    [
      'settings',
      'Settings',
      'D1/settings-dark',
      'Keep appearance and connection together. Jar settings deep-link to existing controls.',
    ],
    [
      'network',
      'Network',
      'T6/fee-free-network-settings',
      'State the consequence of switching to real funds before the choice.',
    ],
    [
      'alerts',
      'Price alerts',
      'T13/settings-on',
      'A detail view off plan step two keeps the threshold, limits and test action together.',
    ],
    [
      'notification',
      'Notification',
      'T13/alert-down-dark-full',
      'Use native Android presentation. The review action opens a $5 review only. The notification cannot place an order.',
    ],
    [
      'widget',
      'Launcher widget',
      'T13/widget-fixes/31-weekly-save-full-width-100',
      'Use the full 4 × 2 surface. Preserve the approved amount-first wording, source, time and single quote row. Save now opens review.',
    ],
    [
      'widgetDone',
      'Widget saved',
      'T13/widget-done',
      'Once saved, remove the payment action. The widget opens Jar.',
    ],
    [
      'widgetWait',
      'Widget unavailable',
      'T13/widget-unavailable',
      'Never carry a reserved payment across a week boundary. If the next save is unknown, send the user to Jar.',
    ],
    [
      'widgetEmpty',
      'Widget setup',
      'T13/widget-no-jar',
      'With no plan, offer setup without suggesting a payment.',
    ],
  ],
  Recovery: [
    [
      'empty',
      'Empty Jar',
      'T7/jar-ring/05-jar-empty',
      'An unfilled track means there is no plan. Setup stays neutral.',
    ],
    [
      'loading',
      'Loading Jar',
      'T7/jar-ring/05-jar-empty',
      'No figure until holdings resolve. Never animate from a fabricated zero.',
      true,
    ],
    [
      'failed',
      'Jar error',
      'T7/jar-ring/05-jar-empty',
      'Keep a neutral track and offer refresh. Do not suggest plan weights are balances.',
      true,
    ],
    [
      'fetch',
      'Loading Explore',
      'T8/explore-home/slim/startup',
      'Static shapes reserve the final row heights. No shimmer.',
    ],
    [
      'offline',
      'Cached prices',
      'T8/explore-home/slim/offline',
      'Dim graphics only. The saved prices and recovery stay readable.',
    ],
    [
      'nohits',
      'No matches',
      'T8/shots/03-search-no-match',
      'Preserve the query. Offer a recoverable search.',
    ],
    [
      'detecting',
      'Reading photo',
      'T3/hedged-scan-wait',
      'Keep the exact photo steady during identification.',
    ],
    [
      'miss',
      'No match',
      'T5/mock-no-match',
      'Offer a closer shot or a text search. The photo here stands in for an unrecognized product.',
    ],
    [
      'permission',
      'Camera denied',
      'T5/v3-scan-permission-denied',
      'Offer the sample without prompting again.',
    ],
    [
      'profile',
      'No fund profile',
      'T8/42-copx-missing-profile',
      'Preserve known token facts when the fund profile is missing.',
    ],
    [
      'walletError',
      'Wallet error',
      'T6/fee-free-demo-wallet-error',
      'Keep the reviewed amount visible for a retry.',
    ],
    [
      'expired',
      'Expired quote',
      'T15/08-expired-after-android-sleep',
      'Remove stale estimates and block signing. Refresh SKR or return to USDC.',
    ],
    [
      'cancelled',
      'Declined signing',
      'T6/fee-free-demo-cancellation',
      'Review again without implying the purchase succeeded.',
    ],
    [
      'blocked',
      'Alerts denied',
      'T13/settings-denied',
      'A direct route to Android Settings replaces a redundant permission prompt.',
    ],
  ],
}
const extras = [
  ...['COPX', 'NVDA', 'QQQ', 'CYPH', 'RBLX', 'OPENAI'].map((k) => [
    'amount' + k,
    k + ' review',
    'T7/jar-ring/09-review-demo-amount',
    'One-time review layout. Follow the Apple example for the rest of the signing flow.',
    true,
  ]),
  [
    'directSkr',
    'One-time SKR review',
    'T15/07-skr-review-dark-100',
    'SKR outside of a weekly save has no mix preview.',
  ],
  ...movers.map(([k]) => [
    'mover' + k,
    k + ' chart',
    'T8/mover-sparklines/default',
    'The shape comes from the matching seven-day tile. No intermediate prices are inferred.',
    true,
  ]),
  [
    'signskr',
    'Sign with SKR',
    'T15/02-fake-wallet-skr-message',
    'Confirm simulated units before the wallet handoff.',
    true,
  ],
  ['purchaseReceipt', 'USDC receipt', 'T6/v3-demo-receipt', 'The public design omits the wallet signature.'],
  ['alertBuy', 'Tesla review', 'T13/alert-down-action', 'A notification opens review and cannot sign.'],
  [
    'widgetBuy',
    'Widget review',
    'T14/04-widget-dark-100',
    'Recheck the reservation before offering the weekly save.',
  ],
  ['cluster', 'Cluster', 'D1/settings-dark', 'Native cluster configuration stays under Settings.', true],
]
const entries = Object.values(groups).flat(),
  all = [...entries, ...extras]
const mast = document.querySelector('#mast'),
  review = document.querySelector('#review'),
  catalog = document.querySelector('#catalog')
const proto = !catalog
let balance = true,
  compact = false,
  focus = -1,
  current = '',
  saved = false,
  reduce = false,
  countEnabled = true
const reduced = () => reduce || matchMedia('(prefers-reduced-motion: reduce)').matches
const easing = 'cubic-bezier(.2,0,0,1)'
const ref = (id) => '../../evidence/' + id + '.png'
const anchor = (id, name) => `<a href="index.html#${id}">${name}</a>`
mast.innerHTML = `<a href="index.html" class="logo">${brand}<b>moneta</b><span>Design v4</span></a><nav>${anchor('explore', 'Screens')}${anchor('direction', 'Choices')}${anchor('tokens', 'Tokens')}<a href="fonts.html">Fonts</a><a href="prototype.html">Motion</a><a href="plan.md">Plan ${icon('launch', 15)}</a></nav>`
if (catalog)
  catalog.innerHTML = Object.entries(groups)
    .map(([k, v]) => `<h4>${k}</h4>` + v.map(([id, title]) => anchor(id, title)).join(''))
    .join('')
function compare([id, title, file, why, near]) {
  const prior = rememberFrame()
  const n = entries.findIndex((e) => e[0] === id)
  const prev = entries[(Math.max(0, n) - 1 + entries.length) % entries.length][0],
    next = entries[(n + 1) % entries.length][0]
  review.innerHTML = `<div class="toolbar"><div><h1>${title}</h1><span>${n < 0 ? 'Detail' : n + 1 + ' / ' + entries.length}</span></div>
    <div class="versions">${go('balanceStyle', 'Balance', balance ? 'active' : '')}${go('focusStyle', 'Focus', compact || balance ? '' : 'active')}${go('compactStyle', 'Compact', compact ? 'active' : '')}</div>
    <div>${tool('prev', prev, 'Previous screen')}${tool('next', next, 'Next screen')}</div></div>
    <div class="pair"><figure><figcaption>Proposed <span>390 × 844</span></figcaption><div class="holder"><div class="phone" aria-label="Moneta design"></div></div></figure>
    <figure><figcaption>${near ? 'Related capture' : 'Current capture'} <a href="${ref(file)}" target="_blank" rel="noopener">${file.split('/')[0]} ${icon('launch', 14)}</a></figcaption>
    <div class="holder"><div class="capture"><img src="${ref(file)}" alt="${title} Android evidence"></div></div></figure>
    <section class="notes"><h3>${balance ? 'Balance' : compact ? 'Compact' : 'Focus'}</h3><p>${balance ? balanceNotes[id] || why : why}</p>${near ? '<p>This state has no exact capture. The nearest available step is shown.</p>' : ''}
    <p>${anchor('direction', 'Design choices')} &nbsp; <a href="prototype.html">Play motion</a></p>${balance ? '<p><a href="balance-preview.png" target="_blank">View three screens in Satoshi</a></p>' : ''}
    <small>Scroll inside the phone. Use the arrow keys to compare pages. Each page uses a recorded example. No money moves.</small></section></div>`
  focus = id === 'focused' ? 0 : -1
  paint(id, false, prior)
}
function paint(id, animate = false, prior = null) {
  const phone = review.querySelector('.phone')
  const prev = phone.querySelector('.scroll')?.scrollTop || 0
  const oldTab = phone.querySelector('.tabs')?.dataset.active ?? review.dataset.lastTab
  current = id
  phone.innerHTML = renderScreen(id === 'focused' ? 'jar' : id, focus, saved)
  phone.classList.toggle('balance', balance)
  if (balance) {
    balanceScreen(phone, id, focus, saved)
    const dock = phone.querySelector('.tabs')
    if (!reduced()) moveTabSpot(dock, oldTab, prior?.tabX)
    if (journey.private) privacy(phone, true)
    if (proto) prepareDemo(phone, id)
    stageFrame(phone, prior)
    if (id === 'jar' && prior?.id !== 'jar' && prior && !journey.counting) revealRing(phone)
    review.dataset.lastTab = dock?.dataset.active ?? ''
    if (!dock) delete review.dataset.lastTab
  } else delete review.dataset.lastTab
  if (!animate) phone.querySelector('.scroll').scrollTop = prev
  const rail = phone.querySelector('.movers')
  if (rail && phone.querySelector('.more'))
    rail.onscroll = () => phone.querySelector('.more')?.classList.toggle('reverse', rail.scrollLeft > 5)
  if (id === 'share') showSheet(phone.querySelector('.veil'))
  if (!reduced()) {
    if (id === 'detecting' && prior?.id === 'scan') {
      move(phone.querySelector('.photo'), [{ filter: 'brightness(1.42)' }, { filter: 'brightness(1)' }], 155)
    }
    if (id === 'success')
      phone.querySelector('.success').animate(
        [
          { transform: 'scale(.91)', opacity: 0.2 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 240, easing },
      )
    if (id === 'results')
      phone
        .querySelectorAll('.pin')
        .forEach((el, i) =>
          el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 65 * i, fill: 'backwards' }),
        )
  }
  scrub(phone)
}
function scrub(phone) {
  const svg = phone.querySelector('[data-scrub]')
  if (!svg) return
  const cursor = svg.querySelector('.cursor'),
    p = series.NVDA,
    date = phone.querySelector('#date'),
    hero = phone.querySelector('.hero'),
    deltaEl = phone.querySelector('.interval .delta')
  const endHTML = hero.innerHTML
  let i = p.length - 1
  function select(index) {
    i = Math.max(0, Math.min(p.length - 1, index))
    const x = 7 + (336 * i) / (p.length - 1),
      y = 151 - (144 * (p[i] - Math.min(...p))) / (Math.max(...p) - Math.min(...p))
    cursor.setAttribute('visibility', 'visible')
    cursor.setAttribute('transform', 'translate(' + x + ' 0)')
    cursor.querySelector('circle').setAttribute('cy', y)
    hero.innerHTML = money(p[i])
    deltaEl.hidden = true
    const tip = phone.querySelector('.quoteTip')
    if (tip) {
      tip.hidden = false
      tip.textContent = '$' + p[i].toFixed(2)
      tip.style.left = Math.max(0, Math.min(278, x - 34)) + 'px'
      tip.style.top = Math.max(-8, (y * 183) / 158 - 31) + 'px'
    }
    date.textContent =
      new Date(Date.UTC(2026, 11, 1, 9 + i)).toLocaleString('en-GB', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' UTC'
    svg.setAttribute('aria-valuenow', i)
    svg.setAttribute('aria-valuetext', date.textContent + ' $' + p[i])
  }
  function reset() {
    cursor.setAttribute('visibility', 'hidden')
    hero.innerHTML = endHTML
    deltaEl.hidden = false
    const tip = phone.querySelector('.quoteTip')
    if (tip) tip.hidden = true
    date.textContent = 'Past 7 days'
    i = p.length - 1
    svg.setAttribute('aria-valuenow', i)
    svg.removeAttribute('aria-valuetext')
  }
  function move(e) {
    const box = svg.getBoundingClientRect()
    select(Math.round(((((e.clientX - box.left) / box.width) * 350 - 7) / 336) * (p.length - 1)))
  }
  svg.onpointerdown = (e) => {
    svg.setPointerCapture(e.pointerId)
    move(e)
  }
  svg.onpointermove = (e) => {
    if (svg.hasPointerCapture(e.pointerId)) move(e)
  }
  svg.onpointerup = svg.onpointercancel = svg.onblur = reset
  svg.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      e.stopPropagation()
      select(i + (e.key === 'ArrowLeft' ? -1 : 1))
    }
    if (e.key === 'Escape') reset()
  }
}

function direction() {
  review.innerHTML = `<article class="paper"><h1>What should lead?</h1>
  <p class="lead">I’d choose Balance. It opens on the wallet and the amount saved. The first version gave the most space to a title, search field and filters. You can still compare it under Focus.</p>
  <a href="balance-preview.png" target="_blank"><img class="balancePreview" src="balance-preview.png" alt="Balance direction on Explore, Jar and Buy review"></a>
  <a href="balance-discovery.png" target="_blank"><img class="balancePreview" src="balance-discovery.png" alt="Balance onboarding, camera and Nvidia market detail"></a>
  ${go('tryBalance', 'Open Balance on Explore', 'docbtn')}
  <p>The large balance leads on Explore. A glimpse of the third chart invites a swipe. Jar brings the amount into the ring, with each company directly below. Buy carries the same hues into two rows so you can see what changes before signing. Thin white ticks mark the targets.</p>
  <a href="jar-clean.png" target="_blank"><img class="balancePreview" src="jar-clean.png" alt="Jar total and Apple selected, with a soft shadow on the inner rim"></a>
  <a href="balance-states.png" target="_blank"><img class="balancePreview" src="balance-states.png" alt="Selected Apple holding, empty Jar and a successful simulated buy"></a>
  <h2>From reference to screen</h2>
  <p>In slices 1 and 7, the balance sits on the page. I used the same open space for the Jar total, with a privacy toggle and a shortcut to the plan. Search moves to the top right. The market selector sits beside the list. Each mover has a small issuer name, a separate logo tile, muted cents and a chart that runs to the edges.</p>
  <p>Slices 3–5 set the Satoshi hierarchy and four-column grid. Slice 6 shows the spacing inside a single price tile. The orbital marks on entry in slice 7 now frame the Argus icon from Moneta. In Jar, that circle becomes the allocation chart. Its two-column legend pairs the company names with their marks and exact percentages. Tap either the name or its arc to inspect the holding.</p>
  <p>From slices 8 and 9 I used a range switch above the plot, a floating scrub value, a grouped price summary, and a centred order review. The API supplies no volume bars. Demo and Mainnet keep their existing payment and approval rules.</p>
  <h2>Floating navigation</h2>
  <a href="prototype.html"><img class="balancePreview" src="floating-tabs.png" alt="Explore, Scan and Jar each selected on the floating bar"></a>
  <p>Try all three destinations in the <a href="prototype.html">motion study</a>. A soft highlight separates the charcoal surface from the background. The selected icon sits on an off-white disc. The two arcs echo the Jar chart. <a href="dock-preview.png" target="_blank">See all three screens together.</a> Its accessible name stays available to TalkBack.</p>
  <h2>Earlier options</h2>
  <div class="examples">${[false, true]
    .map(
      (
        c,
      ) => `<section class="${c ? 'compact' : ''}"><h2>${c ? 'Compact' : 'Focus'}</h2><div class="sample ${c ? 'tight' : 'wide'}"><div class="movers">${movers
        .slice(0, c ? 3 : 2)
        .map(
          ([k, p, v]) =>
            `<div class="mover"><div>${mark(k, 26)}${k}</div><b>$${p}</b>${delta(v)}${chart(k, true)}</div>`,
        )
        .join('')}</div>${ring()}</div>
  ${go(c ? 'tryCompact' : 'tryFocus', 'View ' + (c ? 'Compact' : 'Focus') + ' on Explore', 'docbtn')}</section>`,
    )
    .join('')}</div>
  <h2>What I took from Finvest</h2>
  <p>The nine slices move from a balance and watchlist to brand, type, grid, entry, analytics and trade review. I kept the large whole dollars, quiet cents, paired marks and quotes, low-contrast layers and four columns. Geist has tabular numerals and is already bundled. Compare <a href="fonts.html">Geist and Satoshi at 100% and 200%</a> on the earlier layout. Satoshi sets some labels more tightly, but its equal-width digits take more space.</p>
  <p>Finvest’s account entry becomes a wallet handoff. Its broad grid stays at 20 dp margins and 16 dp gutters. Focus shows two movers with the third a swipe away. Compact retains three equal tiles without a swipe. The four-column structure returns in the half-width price comparison, button groups and widget quotes.</p>
  <h2>Where the reference pulls away</h2>
  <div class="decisions">
  <div><span>Signed text</span>${delta(29.4)}<span class="badge">${delta(29.4)}</span><p>Use plain changes. A pill looks tappable beside the filter.</p></div>
  <div><span>Surface</span><b class="flat">AAPL</b><b class="outline">AAPL</b><p>Use a tonal step. A repeated outline competes with tiny charts.</p></div>
  <div><span>Price chart</span>${chart('RBLX', true)}<span class="filledSample">${chart('RBLX', true)}</span><p>Balance uses a thin neutral line over a soft fade, as in slice 6. Focus keeps the flat wash. Red and green encode changes only.</p></div>
  <div><span>Approval</span><b class="box">Review</b><b class="round">Review</b><p>Balance rounds the ends like slice 9. Both options keep the button in the footer below the disclosure.</p></div>
  </div>
  <p>Other departures are deliberate. Balance uses the owner’s floating charcoal bar (#2b2b30). Home opens Explore, the viewfinder opens Scan, and the ring opens Jar. Focus and Compact retain the labelled bar. Keep Android’s system chooser. The two motion choices are ${anchor('jar', 'a still balance')} and a <a href="prototype.html">single confirmed-save count</a>. Default to the still balance through freeze. The latter is an explicit exception to the motion checklist.</p>
  <h2>How to review</h2><p>Switch between Balance, Focus and Compact above any screen. Use the left rail or arrow keys to visit all ${entries.length} comparisons. Controls link key frames. Inputs, date ranges and system dialogs illustrate layout only. No camera, wallet or market service is called. Balance loads Satoshi through Fontshare and falls back to Geist offline. The two PNGs above preserve Satoshi offline. A related capture is marked where the exact state was never recorded.</p>
  <h2>Evidence and assets</h2><p>Quotes and marks come from <a href="../../evidence/T8/mover-sparklines/README.md">T8</a>, <a href="../../evidence/T7/jar-ring/README.md">T7</a> and <a href="../../evidence/T14/ui-polish/README.md">T14</a>. The movers and SOXL trace recorded chart pixels. Only <a href="../../samples/rwas_market_chart_nvidia_7d.json">Nvidia’s hourly data</a> supports scrubbing. Other frames use <a href="../../../packages/shared/src/fixtures.ts">fixture values</a>, the T13 widget and T15 SKR examples. These independent snapshots differ by date. Ticker fallbacks indicate missing local marks. The sample photo is Pang Kakit’s <a href="https://commons.wikimedia.org/wiki/File:Iphone_back.jpg">Iphone back</a> under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. The camera view in the second preview crops it. ${credit}</p></article>`
}
function tokens() {
  const swatches = [
    ['Base', '#0a0a0b'],
    ['Field / tabs', '#141416'],
    ['Sheet', '#1d1d20'],
    ['Selection', '#2b2b30'],
    ['Brand', '#10282c'],
    ['Text', '#f4f4f5'],
    ['Secondary', '#a5a5af'],
    ['Cents', '#9999a3'],
    ['Action', '#e9b44c'],
    ['Pressed', '#d6a03f'],
    ['Light action', '#b47d14'],
    ['Light pressed', '#a87512'],
    ['Up', '#3dd68c'],
    ['Down', '#ff6b6b'],
  ]
  review.innerHTML = `<article class="paper"><h1>Tokens</h1><p class="lead">Balance at 390 × 844. Four 75.5 dp columns, 16 dp gutters and 20 dp outside margins. Prices use tabular figures. Android type scales in sp.</p>
  <section class="balanceSpec"><h2>Satoshi variable</h2>
  <p>Use 48/54 at weight 620 for Explore, 40/46 at 620 inside Jar, 56/63 at 620 for review, 35/39 at 700 for detail and 23/26 at 570 for movers. Dim hero cents at 480. Explore rows use 16/22 at 610, section labels use 17/24 at 600 and secondary labels use 12/17 at 440.</p>
  <p>Set mover tiles to 159 × 170 dp with a 21 dp radius and 12 dp between quotes. The strip extends past the right margin. Use a charcoal field (#191a1c) and a slightly brighter raised surface (#202123). Financial buttons are 52 dp high with 26 dp ends. Use circular 36 dp surfaces inside 44 dp touch targets. Float the 218 × 62 dp charcoal bar (#2b2b30) 8 dp above the Android bottom inset. The active tab has a 52 dp off-white disc with 5 dp of space around it. Icons sit 78 dp apart. The charcoal surface uses a neutral top highlight, a soft shadow and an 18 dp backdrop blur. Each icon keeps its accessible name. Reserve space below the content so the shutter, rows and credit remain reachable. The welcome orbit, faint tile shading and chart fade extend the older single-scrim treatment.</p>
  <p>The 260 dp Jar ring uses a 109 dp radius. A 21 dp round stroke grows to 25 dp on focus. Each 14° break leaves around 6 dp between caps. Shade the inside of each arc with a radial fade from 66% opacity at radius 96 dp to full color at 108 dp. The centre stays clear for the balance or the selected company. Give each arc a 46 dp hit area. Use the company hue resolver. For tiny allocations, narrow the gaps and switch to flat caps to preserve relative weights. Keep small segments selectable in the list. At 200%, move the total above the ring, stack the legend and let action text wrap.</p></section>
    <h2>Surface and ink</h2><div class="palette">${swatches.map(([n, c]) => `<div><b style="background:${c}"></b>${n}<small>${c}</small></div>`).join('')}</div>
    <p>Use ink #0a0a0b on all money buttons. Disable with neutral fill. Reserve peacock for the launcher and brand. Color the seven-day number, including its sign. The gold pin and target tick remain graphics.</p>
    <h2>Earlier Focus and Compact tokens</h2><p>Geist variable. The earlier alternatives keep the total inside the ring.</p>${[
      ['Price', '50 / 56', '560', '−2.5', money(133.48)],
      ['Jar', '44 / 49', '560', '−2.15', money(14.97)],
      ['Title', '34 / 40', '570', '−1.45', 'Explore'],
      ['Heading', '23 / 30', '570', '−0.75', 'Behind this photo'],
      ['Section', '19 / 26', '570', '−0.5', 'Your mix'],
      ['Row', '16 / 22', '540', '−0.4', 'Nvidia'],
      ['Action', '16 / 22', '610', '−0.25', 'Save $5.00 now'],
      ['Body', '15 / 22', '400', '−0.25', 'You approve each save.'],
      ['Label', '14 / 20', '520', '−0.25', 'Next save'],
      ['Meta', '13 / 18', '450', '−0.25', 'Wednesday, 16 Dec'],
      ['Credit', '12 / 17', '400', '0', 'Powered by CoinGecko API'],
    ]
      .map(
        ([n, s, w, k, t]) =>
          `<div class="spec"><div>${n}<small>${s} • ${w} • ${k} sp</small></div><div style="font-size:${parseInt(s)}px;font-weight:${w};letter-spacing:${k.replace('−', '-')}px">${t}</div></div>`,
      )
      .join('')}
    <p>Dim cents at the same size and weight 450 only on hero amounts. Keep two USD decimals in review. Preserve signed SKR precision and UI token quantities. Use a true minus, a visible plus and right-aligned list prices. Shorten nothing on the real receipt.</p>
    <h2>Grid and rhythm</h2><div class="gridSample">${'<i></i>'.repeat(4)}</div>
    <p>20 dp sides + 4 × 75.5 dp + 3 × 16 dp = 390. Focus uses two 167 dp tiles, a 16 dp gutter and a swipe to the third tile. Compact subdivides 350 dp into three 111.3 dp tiles with 8 dp gaps. Use 4, 8, 12, 16, 20, 24 and 32 dp steps. Rows start at 65 dp. Buttons are 54 dp high. Minimum target 44 dp. Respect Android insets.</p>
    <p>Radii in dp are 9 for tags, 12 for segment selection, 17 for search, 18 for actions, 19 for movers, 22 for photos, 26 for the widget and 30 for sheets. Circles are reserved for company marks and round controls.</p>
    <h2>Focus ring geometry</h2><div class="geometry">${ring()}<p>248 dp box, 104 dp radius, 17 dp stroke. Start at noon, clockwise in list order. Centre a 5° gap on each boundary and cap it at a quarter of the smaller neighboring angle. No gap for a single holding. Use the existing logo hue resolver, including its cyan fallback for Apple. Color never carries the meaning alone.</p></div>
    <p>Centre each logo over its segment. Drop both colliding marks when centres come within 48 dp. Use the list for tiny slices. Extend the hit area to 44 dp. A tap keeps angles fixed and changes the centre to that holding. Repeat or tap the total to reset. Announce value, percentage and selection to TalkBack. Keep the list as the legend.</p>
    <p>At large type, stack mover cards, payment controls and comparison values. Move the total below the ring when the text exceeds its 176 dp opening. Reflow the day selector and keep footer actions reachable by scrolling. Compact uses 56 dp rows, a 9 dp stroke, list-only logos and a 42 sp hero.</p></article>`
}
function motion() {
  review.innerHTML = `<div class="motion"><div class="holder"><div class="phone"></div></div>
  <article class="paper"><h1>Try Moneta</h1>
  <p class="lead">Explore the market, scan a product or walk through a $5 save. This demo uses saved data. No wallet, funds or camera access needed.</p>
  <div class="scenes">${[
    ['explore', 'Explore', 'home'],
    ['scan', 'Scan', 'scan'],
    ['jar', 'Jar', 'pie'],
    ['buy', 'Buy review', 'wallet'],
  ]
    .map(([id, title, glyph]) => go(id, icon(glyph, 19) + title, 'scene'))
    .join('')}</div>
  <p id="motionStatus" aria-live="polite"></p>
  <div class="controls">${go('draw', icon('replay', 17) + 'Draw ring', 'docbtn')}${go('save', 'Replay $5 save', 'docbtn')}${go('cycle', 'Switch tab', 'docbtn')}</div>
  <div class="preferences">
  <label><input type="checkbox" id="count" checked> Animate the balance</label>
  <label><input type="checkbox" id="reduce"> Reduce motion</label></div>
  <details class="timings"><summary>Motion and accessibility notes</summary>
  <h2>Reanimated timings</h2>
  <p>Use <code>withTiming</code> with <code>Easing.bezier(.2, 0, 0, 1)</code> unless specified. Bind shared values to animated props on the UI thread.</p>
  <ul>
    <li>Stack push in 220 ms from 16 dp right. Pop in 180 ms. Preserve Android predictive Back. Tab content travels 12 dp as it fades in over 190 ms. The previous tab fades out over 145 ms. The stock mark travels into detail and order review in 250 ms. On scroll, shrink the Explore wallet label and mark to 88% over the first 56 dp or the available range. The tab circle glides 2 dp beyond its target and settles within 280 ms. The 24 dp icon grows to 114% and settles at 108%. Use a damped spring or two timing segments. Segment selection settles in 180 ms.</li>
    <li>On first ready Jar reveal, draw arcs clockwise together in 280 ms via strokeDashoffset. Keep the final total visible. Selecting a company thickens its arc and changes the centre value in 160 ms. The angles stay fixed. Tap again for the total. Hidden balances stay masked.</li>
    <li>After a verified save and refreshed holdings, draw the confirmation ring in 380 ms. When opening Jar, expand that ring to full size over 320 ms. Interpolate integer cents and segment shares over 480 ms, with an 88 ms roll on the changing dollar digit. Announce only the final amount. Never count on price refresh, loading, re-entry or cancellation.</li>
    <li>Press to 98% and pressed color in 75 ms. Release in 110 ms. Lift a sheet from its lower edge in 240 ms. Dismiss in 180 ms. Fade its scrim alongside. Follow a downward drag directly, dismiss after 44 dp and settle a shorter drag in 150 ms. In Buy, animate each allocation from current to estimated over 330 ms.</li>
    <li>Give the sample photo 155 ms of exposure feedback. Place photo tags 65 ms apart with 120 ms opacity reveals. After verification replace waiting with the company mark at 91% scale, settling at 100% over 240 ms. No bounce.</li>
    <li>Scrub <a href="index.html#company">Nvidia</a> at touch speed. Snap to the nearest sample without tweening and restore the latest value on release. No per-point haptics.</li>
  </ul><p>System Reduce Motion wins. Show the final frame immediately for all transitions and counts. Keep color feedback, selection and direct cursor tracking. Only the shutter, verified approval and saved plan use platform haptics in the Android design. This browser demo has no haptics. Only key interactions are wired. Date ranges and system actions are examples.</p></details></article></div>`
  document.querySelector('#reduce').checked = reduced()
  document.querySelector('#reduce').onchange = (e) => {
    reduce = e.target.checked
    document.body.classList.toggle('reduced', reduce)
    settleMotion()
    if (systemMotion.matches) e.target.checked = true
  }
  document.querySelector('#count').onchange = (e) => (countEnabled = e.target.checked)
  draw()
}

let frame
function show(id) {
  interruptReplay()
  const prior = rememberFrame()
  focus = -1
  paint(id, true, prior)
}
function draw() {
  interruptReplay()
  journey.pending = false
  saved = false
  const first = !current || current === 'jar'
  show('jar')
  if (first) revealRing(phoneView())
}
// Animate only the changing dollar digit. Cents remain tabular and update on the same frame as the arcs.
function rollBalance(value) {
  const total = phoneView().querySelector('.allocation .totalLink')
  if (!total || total.classList.contains('hiddenAmount')) return
  let digit = total.querySelector('.rollDigit')
  const [whole, cents] = value.toFixed(2).split('.')
  if (!digit) {
    total.innerHTML =
      '<span class="amount">$1<span class="digitWindow"><b class="rollDigit"></b></span><span class="fraction"></span></span>'
    digit = total.querySelector('.rollDigit')
  }
  if (digit.textContent !== whole.at(-1)) {
    const old = digit.textContent
    digit.textContent = whole.at(-1)
    if (old && countEnabled) {
      digit.dataset.old = old
      move(digit, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 88)
    }
  }
  total.querySelector('.fraction').textContent = '.' + cents
}
function save() {
  interruptReplay()
  const prior = rememberFrame()
  journey.counting = true
  journey.pending = false
  focus = -1
  saved = false
  paint('jar', true, prior)
  announce('Updating the simulated balance and mix.')
  const start = performance.now()
  function tick(now) {
    const t = reduced() ? 1 : Math.min(1, Math.max(0, now - start) / 480)
    if (t === 1) {
      journey.counting = false
      saved = true
      paint('jar')
      move(phoneView().querySelector('.saveLine'), [{ opacity: 0.55 }, { opacity: 1 }], 150)
      announce(
        journey.private
          ? 'Simulated purchase complete. Your balance stays hidden.'
          : 'Simulated purchase complete. Your Jar now holds $19.97.',
      )
      return
    }
    let lo = 0,
      hi = 1
    for (let i = 0; i < 12; i++) {
      const u = (lo + hi) / 2
      if (0.6 * (1 - u) * (1 - u) * u + u * u * u < t) lo = u
      else hi = u
    }
    const w = hi * hi * (3 - 2 * hi)
    if (!journey.private) rollBalance((1497 + Math.round(500 * (countEnabled ? w : 1))) / 100)
    const angle = (0.66 + 0.09 * w) * 360
    const percent = Math.round(angle / 3.6)
    review
      .querySelectorAll('.legendItem b')
      .forEach((label, i) => (label.textContent = (i ? 100 - percent : percent) + '%'))
    const pt = (a) => [104 * Math.sin((a * Math.PI) / 180), -104 * Math.cos((a * Math.PI) / 180)]
    ;[0, 1].forEach((i) => {
      const s = i ? angle : 0,
        e = i ? 360 : angle
      const d = 'M' + pt(s + ringGap / 2) + ' A104 104 0 ' + (i ? 0 : 1) + ' 1 ' + pt(e - ringGap / 2)
      const arc = review.querySelectorAll('.arc')[i]
      arc.setAttribute('d', d)
      arc.nextElementSibling.setAttribute('d', d)
    })
    frame = requestAnimationFrame(tick)
  }
  tick(start)
}
function route() {
  const id = location.hash.slice(1) || 'explore'
  if (proto) {
    motion()
    return
  }
  const entry = all.find((x) => x[0] === id) || entries[0]
  document.body.classList.toggle('compact', compact && id !== 'direction' && id !== 'tokens')
  if (id === 'direction') direction()
  else if (id === 'tokens') tokens()
  else compare(entry)
  for (const a of catalog.querySelectorAll('a')) {
    a.classList.toggle('current', a.hash === '#' + id)
    if (a.classList.contains('current') && window.innerWidth <= 900) catalog.scrollLeft = a.offsetLeft - 60
    else if (
      a.classList.contains('current') &&
      (a.offsetTop < catalog.scrollTop || a.offsetTop + 42 > catalog.scrollTop + catalog.clientHeight)
    )
      catalog.scrollTop = a.offsetTop - 120
  }
  const item = ['direction', 'tokens'].includes(id) ? id : 'explore'
  mast.querySelectorAll('nav a').forEach((a) => a.classList.toggle('current', a.hash === '#' + item))
  window.scrollTo(0, 0)
}
document.addEventListener('click', (e) => {
  const hit = e.target.closest('[data-focus],[data-go]')
  if (!hit) return
  const { go: to, focus: index } = hit.dataset
  if (to === 'balancePrivacy') {
    const phone = phoneView()
    privacy(phone, !journey.private)
    move(phone.querySelector('.totalLink'), [{ opacity: 0.2 }, { opacity: 1 }], 130)
    return
  }
  if (to === 'filter' || to === 'allMovers') {
    journey.sheetOpener = hit
    overlayMenu(to)
    return
  }
  if (to === 'closeMenu' || (hit.closest('.veil') && (to === current || current === 'share'))) {
    closeSheet(hit.closest('.veil'))
    return
  }

  if (to === 'moreMovers') {
    const rail = review.querySelector('.movers')
    rail.scrollTo({
      left: rail.scrollLeft > 5 ? 0 : rail.scrollWidth,
      behavior: reduced() ? 'instant' : 'smooth',
    })
    return
  }
  if (to === 'jar' && hit.matches('.totalLink') && focus >= 0 && current === 'jar') {
    focus = -1
    focusHolding(phoneView(), focus)
    return
  }
  if (index != null || to === 'resetFocus') {
    if (!hit.closest('.phone')) {
      location.href = 'index.html#focused'
      return
    }
    if (!['jar', 'focused', 'after', 'preview'].includes(current)) return
    if (journey.counting) {
      interruptReplay()
      paint('jar')
    }
    focus = index == null || +index === focus ? -1 : +index
    const phone = hit.closest('.phone'),
      top = phone.querySelector('.scroll').scrollTop
    if (balance) {
      focusHolding(phone, focus)
      return
    }
    const next = document.createElement('div')
    next.innerHTML = jar(current === 'preview' ? 'preview' : 'balance', focus, saved || current === 'after')
    phone.querySelectorAll('.arc,.orbit,.mix,.center').forEach((el, i) => {
      const other = next.querySelectorAll('.arc,.orbit,.mix,.center')[i]
      el.setAttribute('class', other.getAttribute('class'))
      if (other.hasAttribute('aria-pressed'))
        el.setAttribute('aria-pressed', other.getAttribute('aria-pressed'))
      if (el.matches('.center')) el.innerHTML = other.innerHTML
    })
    phone.querySelector('.scroll').scrollTop = top
    return
  }
  if (['tryBalance', 'balanceStyle', 'tryCompact', 'tryFocus', 'compactStyle', 'focusStyle'].includes(to)) {
    balance = ['balanceStyle', 'tryBalance'].includes(to)
    compact = ['tryCompact', 'compactStyle'].includes(to)
    document.body.classList.toggle('compact', compact)
    if (to.startsWith('try')) location.hash = 'explore'
    else route()
    return
  }
  if (proto) {
    prototypeAction(to, hit)
  } else if (all.some((x) => x[0] === to)) {
    if (to === current) route()
    else location.hash = to
  }
})
document.addEventListener('keydown', (e) => {
  if (proto || e.target.matches('input') || e.altKey || e.ctrlKey) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    document.querySelector('.toolbar .tool:' + (e.key === 'ArrowLeft' ? 'first' : 'last') + '-child')?.click()
})
window.addEventListener('hashchange', route)
if (proto) mast.querySelector('a[href="prototype.html"]').classList.add('current')
route()
