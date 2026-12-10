import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { URL } from 'node:url'

const source = readFileSync(new URL('./src/SolanaMobileWalletAdapterModule.kt', import.meta.url), 'utf8')

test('only authorization RPCs use the 20-second native response timer', () => {
  assert.match(source, /AUTHORIZATION_TIMEOUT_MS = 20000\b/)
  assert.match(source, /CLIENT_TIMEOUT_MS = 90000\b/)
  assert.match(
    source,
    /when \(method\) \{\s*METHOD_AUTHORIZE, METHOD_REAUTHORIZE -> AUTHORIZATION_TIMEOUT_MS\s*else -> CLIENT_TIMEOUT_MS\s*\}/,
  )
  assert.match(source, /\.methodCall\(method, convertMapToJson\(params\), timeout\)/)
  assert.match(source, /promise\.reject\("Timed out waiting for response", e\)/)
})

test('only a matching, pending activity result is treated as association cancellation', () => {
  assert.match(source, /caller\.startActivityForResult\(intent, walletLaunch\.requestCode\)/)
  assert.match(source, /AssociationLaunch\(caller, nextRequestCode\+\+, localAssociation, taskId\)/)
  assert.match(source, /check\(nextRequestCode <= LAST_REQUEST_CODE\)/)
  assert.match(
    source,
    /if \(activity !== launch\.caller \|\| requestCode != launch\.requestCode\) return\s*\/\/[^\n]*\s*if \(resultCode == Activity\.RESULT_CANCELED && launch\.establishment\?\.isDone == false\)/,
  )
})

test('both teardown paths disarm first and finish the captured request before unlocking', () => {
  assert.match(source, /teardown\(scenario, request\)/)
  assert.match(source, /teardown\(session\.launch\.scenario, session\.launch\)/)
  const teardown = source.slice(source.indexOf('private suspend fun teardown'))
  const ordered = [
    'if (activeLaunch === request) activeLaunch = null',
    'scenario?.close()?.get(',
    'withContext(Dispatchers.Main)',
    'if (request.launched) request.caller.finishActivity(request.requestCode)',
    'finishHeadlessTask(request.headlessTaskId)',
    'mutex.unlock()',
  ]
  let after = 0
  for (const step of ordered) {
    const index = teardown.indexOf(step, after)
    assert.notEqual(index, -1, step)
    after = index + step.length
  }
})

test('the native bridge logs only fixed messages', () => {
  const logCalls = source.match(/Log\.[a-z]\([^\n]+/g)
  assert.ok(logCalls?.length)
  for (const call of logCalls) {
    assert.match(call, /^Log\.[a-z]\(TAG, (?:"[^"$]*"|ASSOCIATION_CANCELLED)\)$/)
  }
})
