// Local, simulated interactions only.
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)')
const journey = {
  payment: 'USDC',
  pending: false,
  scanning: 0,
  private: false,
  rail: 0,
  sheetOpener: null,
  counting: false,
  activated: null,
}
const phoneView = () => document.querySelector('#review .phone')
function move(node, keys, duration = 180, options = {}) {
  if (!node || reduced()) return
  return node.animate(keys, { duration, easing: 'cubic-bezier(.22,.8,.24,1)', ...options })
}
function announce(message) {
  const status = document.querySelector('#motionStatus')
  if (status) status.textContent = message
}
function prepareDemo(phone, id) {
  if (id === 'signing') {
    const foot = phone.querySelector('.foot')
    phone.querySelector('.inter h2').textContent = 'Wallet preview'
    phone.querySelector('.inter p').textContent =
      'Simulate a $5.00 Apple purchase with ' +
      journey.payment +
      '. No wallet will open and no funds will move.'
    foot.innerHTML = action('approve', 'Simulate approval') + link('cancelled', 'Simulate decline')
  }
  if (id === 'purchaseReceipt' && journey.payment === 'SKR') {
    const payment = phone.querySelector('.line')
    payment.innerHTML = '<span>Simulated payment</span><strong>601.515337 SKR</strong>'
    payment.insertAdjacentHTML(
      'afterend',
      line('USD equivalent', '$5.00') +
        line('Price per SKR', '$0.00831234') +
        line('Price time', '13 Dec, 09:23:29 UTC'),
    )
  }
  if (id === 'detecting') {
    journey.scanning = setTimeout(() => {
      if (current === 'detecting') show('results')
    }, 900)
  }
  if (id === 'sign' || id === 'signskr') {
    phone.querySelector('.bar button').dataset.go = journey.review || 'buy'
  }
  if (id === 'cancelled') phone.querySelector('.foot .action').dataset.go = journey.review || 'buy'
  if (['buy', 'skr', 'direct', 'directSkr'].includes(id)) {
    journey.review = id
    journey.payment = id === 'skr' || id === 'directSkr' ? 'SKR' : 'USDC'
    phone
      .querySelectorAll('.pay button')
      .forEach((el) => el.setAttribute('aria-pressed', el.classList.contains('selected')))
  }
  if (id === 'success') {
    const stamp = phone.querySelector('.success')
    stamp
      .querySelectorAll('.arc')
      .forEach((arc) => move(arc, [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], 380))
  }
  if (id === 'share') phone.querySelector('.sheet .action').textContent = 'Close share preview'
  if (id === 'jar' && saved && journey.payment === 'SKR') {
    const recent = phone.querySelector('[data-go="purchaseReceipt"].stockRow small')
    if (recent) recent.textContent = 'Demo purchase in SKR'
  }
  const selected = [
    'buy',
    'skr',
    'sign',
    'signskr',
    'signing',
    'success',
    'cancelled',
    'purchaseReceipt',
  ].includes(id)
    ? 'buy'
    : id
  document
    .querySelectorAll('.scenes button')
    .forEach((button) => button.setAttribute('aria-pressed', button.dataset.go === selected))
  const guidance = {
    jar: saved
      ? 'The purchase is recorded in this preview. Open the receipt or tap a holding.'
      : 'Tap Apple or Tesla to inspect your mix. Tap Save $5 now to review a simulated purchase.',
    explore: 'Open Nvidia and drag across its chart. Tap View all or Stocks to try a sheet.',
    scan: 'Press the shutter to try the sample scan. The preview never requests camera access.',
    detecting: 'Reading the sample photo. Cancel returns to the viewfinder.',
    results: 'Three matches. Try the Apple review or retake the photo.',
    company: 'Drag along the chart to see the hourly value. Release to return to the latest price.',
    signing: 'Choose an outcome on the phone. This is a local simulation.',
    success: 'Open Jar to see the updated balance and mix.',
    cancelled: 'No funds moved. Return to your Jar or try the review again.',
    buy: 'Switch from USDC to SKR, then review the amount.',
    skr: 'The quote stays next to its timestamp. Continue to the signing step.',
  }
  announce(
    guidance[id] || all.find((item) => item[0] === id)?.[3] || 'Choose another screen to keep exploring.',
  )
}
function revealRing(phone) {
  phone
    .querySelectorAll('.arc')
    .forEach((arc) => move(arc, [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], 280))
}
function prototypeAction(to, hit) {
  if (to === 'draw') {
    draw()
    return
  }
  if (to === 'save') {
    save()
    return
  }
  if (to === 'cycle') {
    show({ jar: 'explore', explore: 'scan', scan: 'jar' }[current] || 'jar')
    return
  }
  if (to === 'approve' && current === 'signing') {
    journey.pending = true
    show('success')
    return
  }
  if ((to === 'jar' || to === 'explore') && journey.pending) {
    journey.pending = false
    if (to === 'explore') {
      saved = true
      show(to)
      return
    }
    save()
    return
  }
  if (to === 'buy' && hit.closest('.scenes')) {
    journey.pending = false
    saved = false
  }
  if (to === 'share' && current === 'purchaseReceipt') {
    const phone = phoneView()
    phone.insertAdjacentHTML(
      'beforeend',
      sheet(
        'Share receipt',
        'closeMenu',
        '<div class="sharetext">Moneta receipt<br>Simulated Demo buy of Apple.<br>Seeker verified</div><p>Only this text would be shared.</p>' +
          action('closeMenu', 'Close preview'),
      ),
    )
    journey.sheetOpener = hit
    showSheet(phone.querySelector('.veil'))
    return
  }
  if (to === current && hit.closest('.tabs')) {
    phoneView()
      .querySelector('.scroll')
      .scrollTo({ top: 0, behavior: reduced() ? 'instant' : 'smooth' })
    return
  }
  if (all.some((row) => row[0] === to)) show(to)
}
function interruptReplay() {
  clearTimeout(journey.scanning)
  cancelAnimationFrame(frame)
  if (journey.counting) {
    journey.counting = false
    saved = true
  }
}
function settleMotion() {
  const phone = phoneView()
  if (!phone || !reduced()) return
  phone.getAnimations({ subtree: true }).forEach((anim) => anim.finish())
  if (journey.counting) {
    interruptReplay()
    paint('jar')
  }
}
systemMotion.addEventListener('change', settleMotion)

// Coordinates stay in the 390 dp canvas even when the review page scales it down.
function localBox(phone, element) {
  if (!element) return null
  const frame = phone.getBoundingClientRect(),
    box = element.getBoundingClientRect(),
    scale = frame.width / 390
  return {
    x: (box.left - frame.left) / scale,
    y: (box.top - frame.top) / scale,
    w: box.width / scale,
    h: box.height / scale,
  }
}
function rememberFrame() {
  const phone = phoneView()
  if (!phone?.classList.contains('balance')) return null
  const scroll = phone.querySelector('.scroll'),
    rail = scroll.querySelector('.movers')
  if (rail) journey.rail = rail.scrollLeft
  const picked = journey.activated
  journey.activated = null
  return {
    id: current,
    tab: phone.querySelector('.tabs .here')?.dataset.go,
    tabX: localBox(phone, phone.querySelector('.tabSpot'))?.x,
    back: picked?.getAttribute('aria-label') === 'Back',
    mark: localBox(
      phone,
      picked?.querySelector('.mark') ||
        phone.querySelector(
          '.assetView .companyTile .mark, .saveLine .mark, .orderView .identity .mark, .success .mark',
        ),
    ),
    approval: localBox(phone, phone.querySelector('.success svg')),
    payX: localBox(phone, phone.querySelector('.pay .selected'))?.x,
    payHeight: phone.querySelector('.orderFacts')?.offsetHeight,
    scroll: scroll.scrollTop,
    old: proto && !reduced() ? scroll.cloneNode(true) : null,
  }
}
function stageFrame(phone, prior) {
  const scroll = phone.querySelector('.scroll')
  const incoming = phone.querySelector('.tabs .here')?.dataset.go
  const rail = scroll.querySelector('.movers')
  if (rail) {
    rail.scrollLeft = journey.rail
    wireMovers(rail)
    const owner = scroll.querySelector('.account .owner')
    if (owner) {
      const collapse = () => {
        const t = reduced()
          ? 0
          : Math.min(
              1,
              scroll.scrollTop / Math.min(56, Math.max(1, scroll.scrollHeight - scroll.clientHeight)),
            )
        owner.style.transform = 'scale(' + (1 - 0.12 * t) + ')'
        owner.parentNode.style.transform = 'translateY(' + -6 * t + 'px)'
      }
      scroll.addEventListener('scroll', collapse, { passive: true })
      collapse()
    }
  }
  if (current === 'schedule') wireSchedule(phone)
  const switched = prior?.payX != null && phone.querySelector('.pay .selected')
  if (switched) scroll.scrollTop = prior.scroll
  if (!prior || reduced() || prior.id === current) return
  if (prior.approval && current === 'jar' && journey.counting) {
    const ring = phone.querySelector('.allocation .ring')
    const box = localBox(phone, ring)
    const old = prior.approval
    const y = old.y - box.y + (old.h - box.h) / 2
    move(
      ring,
      [{ transform: 'translateY(' + y + 'px) scale(' + old.w / box.w + ')' }, { transform: 'none' }],
      320,
    )
    move(ring.querySelector('.center'), [{ opacity: 0 }, { opacity: 1 }], 190, {
      delay: 75,
      fill: 'backwards',
    })
    phone
      .querySelectorAll('.jarHeader, .allocation > :not(.ring), .jarView > :not(.allocation,.jarHeader)')
      .forEach((el) => move(el, [{ opacity: 0 }, { opacity: 1 }], 190))
    return
  }
  if (switched) {
    const offset = prior.payX - localBox(phone, switched).x
    if (offset) {
      const indicator = document.createElement('span')
      indicator.className = 'slidingChoice'
      indicator.style.width = switched.offsetWidth + 'px'
      indicator.style.left = switched.offsetLeft + 'px'
      switched.parentElement.append(indicator)
      move(indicator, [{ transform: 'translateX(' + offset + 'px)' }, { transform: 'none' }], 180).onfinish =
        () => indicator.remove()
      const facts = phone.querySelector('.orderFacts')
      const shift = prior.payHeight - facts.offsetHeight
      move(facts.querySelector('.line'), [{ opacity: 0 }, { opacity: 1 }], 160)
      if (shift)
        for (let item = facts.nextElementSibling; item; item = item.nextElementSibling) {
          move(item, [{ transform: 'translateY(' + shift + 'px)' }, { transform: 'none' }], 200)
        }
    }
    return
  }
  if (prior.id === 'detecting' && current === 'results') return
  if (prior.tab && incoming) {
    if (prior.tab === incoming) return
    const order = ['explore', 'scan', 'jar']
    const dir = Math.sign(order.indexOf(incoming) - order.indexOf(prior.tab))
    const old = prior.old
    if (old) {
      old.classList.add('leaving')
      old.inert = true
      old.setAttribute('aria-hidden', 'true')
      old.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'))
      phone.append(old)
      old.scrollTop = prior.scroll
      const oldRail = old.querySelector('.movers')
      if (oldRail) oldRail.scrollLeft = journey.rail
      move(
        old,
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translateX(' + -dir * 10 + 'px)' },
        ],
        145,
      ).onfinish = () => old.remove()
    }
    move(
      scroll,
      [
        { opacity: 0.2, transform: 'translateX(' + dir * 12 + 'px)' },
        { opacity: 1, transform: 'none' },
      ],
      190,
    )
    return
  }
  if (current === 'share' || prior.id === 'share') return
  const target = phone.querySelector('.assetView .companyTile .mark, .orderView .identity .mark')
  if (phone.querySelector('.orderView') && !prior.payHeight) {
    phone
      .querySelectorAll('.changeRail i')
      .forEach((bar, i) =>
        move(
          bar,
          [{ transform: 'scaleX(' + (i ? 34 / 25 : 66 / 75) + ')' }, { transform: 'scaleX(1)' }],
          330,
          { delay: 90, fill: 'backwards' },
        ),
      )
  }
  if (target && prior.mark) {
    const end = localBox(phone, target)
    const dx = prior.mark.x - end.x + (prior.mark.w - end.w) / 2,
      dy = prior.mark.y - end.y + (prior.mark.h - end.h) / 2
    const floating = target.cloneNode(true)
    floating.classList.add('movingMark')
    Object.assign(floating.style, {
      top: end.y + 'px',
      left: end.x + 'px',
      width: end.w + 'px',
      height: end.h + 'px',
    })
    phone.append(floating)
    move(
      floating,
      [
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + prior.mark.w / end.w + ')' },
        { transform: 'none' },
      ],
      250,
    ).onfinish = () => floating.remove()
    move(target, [{ opacity: 0 }, { opacity: 0 }], 245)
    move(scroll, [{ opacity: 0.12 }, { opacity: 1 }], 180)
  } else {
    const back = prior.back || current === 'jar' || current === 'explore'
    move(
      scroll,
      [
        { opacity: 0.22, transform: 'translateX(' + (back ? -12 : 16) + 'px)' },
        { opacity: 1, transform: 'none' },
      ],
      back ? 180 : 220,
    )
  }
  if (!prior.payX) move(phone.querySelector('.foot'), [{ opacity: 0.25 }, { opacity: 1 }], 155)
}
function focusHolding(phone, index) {
  const center = phone.querySelector('.allocation .center')
  if (!center) return
  const next = document.createElement('div')
  next.innerHTML = balanceJar(current, index, saved || current === 'after')
  center.innerHTML = next.querySelector('.center').innerHTML
  if (journey.private) privacy(phone, true)
  center.setAttribute('aria-live', 'polite')
  phone.querySelectorAll('.allocation .arc').forEach((arc, i) => {
    arc.classList.toggle('mute', index !== -1 && index !== i)
    arc.classList.toggle('focusedArc', index === i)
  })
  phone.querySelectorAll('.legendItem').forEach((row, i) => {
    row.classList.toggle('chosen', i === index)
    row.setAttribute('aria-pressed', i === index)
  })
  move(
    center,
    [
      { opacity: 0.25, transform: 'scale(.96)' },
      { opacity: 1, transform: 'none' },
    ],
    160,
  )
}
function privacy(phone, hide) {
  const amount = phone.querySelector('.scroll:not(.leaving) .totalLink'),
    hit = phone.querySelector('.scroll:not(.leaving) .reveal')
  if (!amount || !hit) return
  if (!amount.dataset.value) amount.dataset.value = amount.innerHTML
  if (!amount.closest('.center')) amount.style.minWidth = amount.offsetWidth + 'px'
  amount.classList.toggle('hiddenAmount', hide)
  amount.innerHTML = hide ? '••••••' : amount.dataset.value
  hit.setAttribute('aria-label', hide ? 'Show balance' : 'Hide balance')
  hit.innerHTML = icon(hide ? 'conceal' : 'view', 18)
  journey.private = hide
}
function showSheet(veil) {
  const sheet = veil.querySelector('.sheet')
  sheet.setAttribute('role', 'dialog')
  sheet.setAttribute('aria-modal', 'true')
  sheet.setAttribute('aria-label', sheet.querySelector('h3').textContent)
  Array.from(veil.parentElement.children).forEach((el) => {
    if (el !== veil) el.inert = true
  })
  sheet.querySelector('button')?.focus({ preventScroll: true })
  move(veil, [{ backgroundColor: 'transparent' }, { backgroundColor: '#050506b8' }], 200)
  move(sheet, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 240)
  const handle = sheet.querySelector('.handle')
  let startY = null
  let scale = 1
  handle.onpointerdown = (e) => {
    scale = veil.getBoundingClientRect().width / veil.offsetWidth
    startY = e.clientY
    handle.setPointerCapture(e.pointerId)
  }
  handle.onpointermove = (e) => {
    if (startY == null || reduced()) return
    const offset = Math.max(0, (e.clientY - startY) / scale)
    sheet.style.transform = 'translateY(' + offset + 'px)'
  }
  handle.onpointerup = handle.onpointercancel = (e) => {
    if (startY == null) return
    const dismiss = e.type === 'pointerup' && (e.clientY - startY) / scale > 44
    startY = null
    if (dismiss) closeSheet(veil)
    else {
      move(sheet, [{ transform: sheet.style.transform || 'none' }, { transform: 'none' }], 150)
      sheet.style.transform = ''
    }
  }
  veil.onclick = (e) => {
    if (e.target === veil) closeSheet(veil)
  }
}
function closeSheet(veil) {
  if (!veil || veil.dataset.exiting) return
  veil.dataset.exiting = 'true'
  const sheet = veil.querySelector('.sheet')
  const finish = () => {
    if (!veil.isConnected) return
    if (current === 'share') {
      if (proto) show('receipt')
      else location.hash = 'receipt'
      return
    }
    Array.from(veil.parentElement.children).forEach((el) => (el.inert = false))
    veil.remove()
    journey.sheetOpener?.focus({ preventScroll: true })
  }
  if (reduced()) {
    finish()
    return
  }
  move(veil, [{ backgroundColor: '#050506b8' }, { backgroundColor: 'transparent' }], 180)
  const exit = move(
    sheet,
    [{ transform: getComputedStyle(sheet).transform }, { transform: 'translateY(100%)' }],
    180,
  )
  exit.onfinish = finish
}
document.addEventListener('keydown', (e) => {
  const veil = phoneView()?.querySelector('.veil')
  if (!veil) return
  if (e.key === 'Escape') {
    e.preventDefault()
    closeSheet(veil)
  }
  if (['ArrowRight', 'ArrowLeft'].includes(e.key)) e.stopImmediatePropagation()
})
document.addEventListener(
  'click',
  (e) => {
    journey.activated = e.target.closest('.phone button')
  },
  true,
)

// Touch already uses the browser's native snap physics. A drag with a mouse must not open a quote.
function wireMovers(rail) {
  let start,
    dragged = false
  rail.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    start = { x: e.clientX, left: rail.scrollLeft }
    dragged = false
  })
  rail.addEventListener('dragstart', (e) => e.preventDefault())
  rail.addEventListener('pointermove', (e) => {
    if (!start || e.buttons !== 1) return
    const dx = ((e.clientX - start.x) * rail.offsetWidth) / rail.getBoundingClientRect().width
    if (!dragged && Math.abs(dx) < 5) return
    if (!dragged) {
      rail.setPointerCapture(e.pointerId)
      rail.classList.add('dragging')
      dragged = true
    }
    rail.scrollLeft = start.left - dx
  })
  function end() {
    if (!start) return
    start = null
    if (!dragged) return
    const max = rail.scrollWidth - rail.clientWidth
    const end = rail.scrollLeft > max / 2 ? max : 0
    rail.scrollTo({ left: end, behavior: reduced() ? 'instant' : 'smooth' })
    rail.classList.remove('dragging')
    setTimeout(() => (dragged = false), 0)
  }
  rail.addEventListener('pointerup', end)
  rail.addEventListener('pointercancel', end)
  rail.addEventListener(
    'click',
    (e) => {
      if (dragged) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
    true,
  )
}

function wireSchedule(phone) {
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const row = phone.querySelector('.option:not([data-go])')
  if (!row) return
  const sw = row.querySelector('.switch')
  row.setAttribute('role', 'switch')
  row.setAttribute('aria-checked', 'true')
  row.onclick = () => row.setAttribute('aria-checked', sw.classList.toggle('on'))
  const buttons = phone.querySelectorAll('.days button')
  buttons.forEach((button, i) => {
    button.setAttribute('aria-label', weekdays[i])
    button.setAttribute('aria-pressed', button.classList.contains('selected'))
    button.onclick = () => {
      buttons.forEach((b) => {
        b.classList.toggle('selected', b === button)
        b.setAttribute('aria-pressed', b === button)
      })
      const target = row.querySelector('small')
      target.textContent = weekdays[i] + ' at 9 am'
      move(target, [{ opacity: 0.3 }, { opacity: 1 }], 150)
    }
  })
}
