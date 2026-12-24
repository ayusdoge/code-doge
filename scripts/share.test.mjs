import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { decode, MAX_BYTES, MAX_URL, shareLink } from '../src/share.ts'
import { paths, read } from './content.mjs'

const PAGE = 'https://example.test/'
const payloadOf = (url) => url.split('#/shared/')[1]
const pack = (value) => '1' + deflateRawSync(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url')
const roundTrip = async (data) => {
  const url = await shareLink(data, PAGE)
  assert.match(url, /^https:\/\/example\.test\/#\/shared\/1[\w-]+$/)
  assert.deepEqual(await decode(payloadOf(url)), { viz: undefined, ...data })
}

test('round trips: scripts, emojis, quotes, line ends, input, empty code', async () => {
  for (const code of [
    'print("नमस्ते दुनिया")  # हिंदी', 'snake = "🐍👩‍💻"\nprint(snake)', `print('it''s', "\\"quoted\\"", '''a\n"b"''')`,
    '<img src=x onerror=alert(1)></script>', 'a\r\n\tb\0\\n', '\ud800 lone', '',
  ]) {
    await roundTrip({ code, stdin: '' })
    await roundTrip({ code, stdin: '5\nआशा 🙂\n' })
  }
})
test('round trips: long code that still fits', async () => {
  await roundTrip({ code: Array.from({ length: 400 }, (_, i) => `value_${i} = ${i} * 7\nprint(value_${i})`).join('\n'), stdin: '' })
})
test('round trips: every lesson example with its drawing hints', async () => {
  let hints = 0
  for (const e of paths.flatMap((p) => read(`${p}.yaml`).examples)) {
    await roundTrip({ code: e.code.trimEnd(), stdin: e.stdin ?? '', viz: e.viz })
    if (e.viz) hints++
  }
  assert.ok(hints > 10)
})
test('code too long for a link gives null', async () => {
  let x = 1
  const noise = Array.from({ length: 12_000 }, () => String.fromCharCode(33 + ((x = (x * 48271) % 2147483647) % 90))).join('')
  assert.equal(await shareLink({ code: noise, stdin: '' }, PAGE), null)
  // Repeated text packs small, but the link would be refused when opened.
  assert.equal(await shareLink({ code: 'x'.repeat(MAX_BYTES), stdin: '' }, PAGE), null)
})
test('broken links are refused', async () => {
  const good = payloadOf(await shareLink({ code: 'for i in range(3):\n    print(i)', stdin: 'a' }, PAGE))
  for (let n = 0; n < good.length; n++) await assert.rejects(decode(good.slice(0, n)), `cut at ${n}`)
  for (const bad of ['1', '2' + good.slice(1), good + '.', good + 'AAAA', '1%%%', '1नमस्ते', '1' + 'A'.repeat(MAX_URL), pack('not json'), '1' + deflateRawSync(Buffer.from([0x22, 0xff, 0x22])).toString('base64url')]) await assert.rejects(decode(bad), bad.slice(0, 40))
})
test('wrong types are refused', async () => {
  const viz = (v) => ({ c: 'x', v })
  for (const bad of [
    null, 1, 'x', [], {}, { c: 1 }, { c: null }, { c: 'x', s: 1 }, { c: 'x', s: null }, { c: 'x', s: ['a'] },
    viz(null), viz([]), viz('bars'), viz({ a: null }), viz({ a: [] }), viz({ a: 'bars' }), viz({ a: { as: 'evil' } }), viz({ a: { as: ['bars'] } }),
    viz({ a: { pointers: 'i' } }), viz({ a: { pointers: [1] } }), viz({ a: { pointers: Array(21).fill('i') } }), viz({ a: { current: {} } }), viz({ a: { row: 1 } }), viz({ a: { base: 2 } }), viz({ a: { base: '1' } }),
    viz({ a: { constructor: 'x' } }), viz({ a: { extra: 1 } }), viz({ ['n'.repeat(101)]: {} }), viz(Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`v${i}`, {}]))),
  ]) await assert.rejects(decode(pack(bad)), JSON.stringify(bad).slice(0, 80))
  await assert.rejects(decode(pack('{"c":"x","v":{"a":{"__proto__":{"as":"bars"}}}}')))
  await decode(pack({ c: 'x', v: { a: { as: 'heap', pointers: ['i'], base: 1 }, b: {} } }))
})
test('a decompression bomb is refused', async () => {
  const bomb = '1' + deflateRawSync(JSON.stringify({ c: 'a'.repeat(5_000_000) }), { level: 9 }).toString('base64url')
  assert.ok(bomb.length < MAX_URL && inflateRawSync(Buffer.from(bomb.slice(1), 'base64url')).length > 5_000_000)
  await assert.rejects(decode(bomb), /Too much text/)
})
