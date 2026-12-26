import assert from 'node:assert/strict'
import { test } from 'node:test'
import { curriculum, read } from './content.mjs'
import { pagesOf, sitemapOf } from './pages.mjs'

const lessons = new Map(curriculum.flatMap((s) => s.lessons.map((id) => [id, { id, ...read(`${s.id}/${id}.yaml`) }])))
const stages = curriculum.map((s) => ({ ...s, lessons: s.lessons.map((id) => ({ id, title: lessons.get(id).title })) }))
const pages = pagesOf('https://example.org', stages, (id) => lessons.get(id)), addresses = new Set(pages.map(([path]) => path))

test('every lesson has a page in both languages, and the list and the sitemap know them all', () => {
  assert.equal(addresses.size, lessons.size * 2 + 1)
  const list = pages[0][1], map = sitemapOf('https://example.org', pages)
  for (const path of addresses) {
    assert.ok(map.includes(`<loc>https://example.org${path}</loc>`), path)
    if (path !== '/learn') assert.ok(list.includes(`href="${path}"`), path)
  }
})

test('links between the pages work, titles differ, and nothing on them can run', () => {
  const titles = new Set()
  for (const [path, html] of pages) {
    for (const [, to] of html.matchAll(/href="(\/learn[^"]*)"/g)) assert.ok(addresses.has(to), `${path} links to ${to}`)
    for (const [, id] of html.matchAll(/href="\/#\/lesson\/([^"]*)"/g)) assert.ok(lessons.has(id), `${path} opens ${id}`)
    assert.ok(!/<script|javascript:/i.test(html), path)
    titles.add(html.match(/<title>(.*?)<\/title>/)[1])
  }
  assert.equal(titles.size, pages.length)
})
