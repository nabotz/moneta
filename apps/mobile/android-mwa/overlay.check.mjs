import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { URL } from 'node:url'

const source = readFileSync(new URL('./src/SolanaMobileWalletAdapterModule.kt', import.meta.url), 'utf8')
const overlay = readFileSync(new URL('./overlay.gradle', import.meta.url), 'utf8')

test('only authorization RPCs use the 20-second native response timer', () => {
  assert.match(source, /AUTHORIZATION_TIMEOUT_MS = 20000\b/)
  assert.match(source, /CLIENT_TIMEOUT_MS = 90000\b/)
  assert.match(
    source,
    /val isAuthorization = method == METHOD_AUTHORIZE \|\| method == METHOD_REAUTHORIZE\s*val timeout = if \(isAuthorization\) AUTHORIZATION_TIMEOUT_MS else CLIENT_TIMEOUT_MS/,
  )
  assert.match(source, /\.methodCall\(method, convertMapToJson\(params\), timeout\)/)
  assert.match(source, /promise\.reject\("Timed out waiting for response", e\)/)
})

test('an authorization timeout schedules the matching activity finish before rejecting the promise', () => {
  const timeoutBranch = source.match(
    /else if \(cause is TimeoutException\) \{([\s\S]*?)promise\.reject\("Timed out waiting for response", e\)/,
  )?.[1]
  assert.ok(timeoutBranch)
  assert.match(
    timeoutBranch,
    /if \(isAuthorization\) \{[\s\S]*?launch\(Dispatchers\.Main\) \{\s*if \(activeLaunch === session\.launch\) \{\s*activeLaunch = null\s*finishActivityRequest\(session\.launch\)/,
  )
  assert.doesNotMatch(timeoutBranch, /\b(?:sessionState|mutex|teardown)\b/)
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
    'finishActivityRequest(request)',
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

test('both activity finish paths consume the same captured request once', () => {
  assert.equal(source.match(/\.finishActivity\(/g)?.length, 1)
  assert.match(
    source,
    /fun finishActivityRequest\(request: AssociationLaunch\) \{\s*if \(!request\.needsActivityFinish\) return\s*request\.needsActivityFinish = false\s*try \{\s*request\.caller\.finishActivity\(request\.requestCode\)/,
  )
})

test('the Gradle source replacement is limited to production variants', () => {
  assert.match(overlay, /if \(task\.name in \['compileDebugKotlin', 'compileReleaseKotlin'\]\) \{/)
  assert.match(overlay, /task\.exclude \{ entry -> entry\.file == originalFile \}\s*task\.source\(replacement\)/)
})

test('the native bridge logs only fixed messages', () => {
  const logCalls = source.match(/Log\.[a-z]\([^\n]+/g)
  assert.ok(logCalls?.length)
  for (const call of logCalls) {
    assert.match(call, /^Log\.[a-z]\(TAG, (?:"[^"$]*"|ASSOCIATION_CANCELLED)\)$/)
  }
})
