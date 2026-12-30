// The lessons as plain pages. The app is one address with everything behind a #, and search engines see only that one.
// These pages hold the same text, one address for each lesson and language, and send people into the app.
import { Marked } from 'marked'

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const marked = new Marked({ renderer: { html: ({ text }) => escape(text) } })
const md = (text) => marked.parse(text, { async: false }), line = (text) => marked.parseInline(String(text), { async: false })
/** In the text only, for the title and the description. */
const plain = (text) => escape(String(text).replace(/[`*]/g, ''))

const STYLE = `*{box-sizing:border-box}body{margin:0;font:1.125rem/1.6 system-ui,sans-serif;color:#172a45;background:#fff}header{background:#7fd3ff;padding:.9rem max(1rem,calc(50vw - 23rem))}header a{display:inline-flex;align-items:center;gap:.5rem;font-weight:800;color:inherit;text-decoration:none}main,footer{max-width:46rem;margin:auto;padding:1.5rem 1rem}h1{font-size:2.25rem;line-height:1.15;margin:.5rem 0}h2{margin:2.25rem 0 .5rem;line-height:1.25}a{color:#14539a}pre{overflow-x:auto;padding:1rem;background:#eef4fc;border-radius:6px}code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.95em}:not(pre)>code{background:#eef4fc;padding:.1em .3em;border-radius:4px}table{border-collapse:collapse;display:block;overflow-x:auto}td,th{border:1px solid #c9d6e6;padding:.4rem .7rem;text-align:left}.go{display:inline-block;margin:.75rem 0;padding:.8rem 1.4rem;border-radius:14px;background:#d42a55;color:#fff;font-weight:700;text-decoration:none;box-shadow:0 5px 0 #9c1a3b}nav{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem}main>nav{margin-top:2.5rem}li{margin:.3rem 0}@media (prefers-color-scheme:dark){:root{color-scheme:dark}body{color:#f1f6fd;background:#101f36}header{background:#1c4a78}a{color:#9bd0ff}header a,.go{color:#fff}pre,:not(pre)>code{background:#182c49}td,th{border-color:#2e4666}}`

/** Every page as [address, html]. `site` is the address of the live app, without a / at the end. */
export function pagesOf(site, stages, lessonOf) {
  const page = ({ path, lang, title, about, body, others = [] }) => [path, `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Code Doge</title>
<meta name="description" content="${about}">
<link rel="canonical" href="${site}${path}">
${others.map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${site}${p}">\n`).join('')}<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${site}/preview.png">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>${STYLE}</style>
</head>
<body>
<header><a href="/"><img src="/icon.svg" alt="" width="38" height="36">Code Doge</a></header>
<main>
${body}
</main>
<footer><nav><a href="/">Open the app</a><a href="/learn">All lessons</a><a href="/#/privacy">Privacy</a></nav><p>Code Doge is free and open source. No sign-up needed.</p></footer>
</body>
</html>
`]
  const all = stages.flatMap((s) => s.lessons.map((l) => ({ ...l, stage: s.title })))
  const lessons = all.flatMap(({ id, stage }, i) => {
    const l = lessonOf(id), en = `/learn/${id}`, hi = `${en}/hinglish`
    const others = [['en', en], ['hi-Latn', hi], ['x-default', en]]
    const start = (text) => `<p><a class="go" href="/#/lesson/${id}">${text}</a></p>`
    const near = (end, before, after) => `<nav>${i ? `<a href="/learn/${all[i - 1].id}${end}">${before}: ${escape(all[i - 1].title)}</a>` : ''}${all[i + 1] ? `<a href="/learn/${all[i + 1].id}${end}">${after}: ${escape(all[i + 1].title)}</a>` : ''}</nav>`
    const costs = l.complexity ? `<table><tr><th>Operation</th><th>Time</th><th>Extra space</th></tr>${l.complexity.map((c) => `<tr><td>${line(c.what)}</td><td>${escape(c.time)}</td><td>${escape(c.space)}</td></tr>`).join('')}</table>` : ''
    return [
      page({
        path: en, lang: 'en', others, title: `${plain(l.title)} in Python, for beginners`, about: plain(l.summary),
        body: `<p>${escape(stage)}</p>
<h1>${escape(l.title)}</h1>
<p>${line(l.summary)}</p>
${start('Start this lesson, free')}
<p>In the lesson you can run every program on this page, watch it move one line at a time, and solve ${l.exercises.length} problems. <a href="${hi}" hreflang="hi-Latn">Read this in Hinglish</a></p>
${md(l.en)}
${costs && `<h2>What it costs</h2>${costs}`}
${l.examples.map((e) => `<h2>${escape(e.title)}</h2><p>${line(e.note)}</p><pre><code>${escape(e.code.trimEnd())}</code></pre>`).join('\n')}
<h2>Easy mistakes to make</h2>
<ul>${l.mistakes.map((m) => `<li>${line(m)}</li>`).join('')}</ul>
${start('Practise it in the lesson')}
${near('', 'Before this', 'Next')}`,
      }),
      page({
        path: hi, lang: 'hi-Latn', others, title: `${plain(l.title)} in Hinglish, Python ke saath`, about: `${plain(l.title)} Hinglish mein, aasaan shabdon aur Python code ke saath. Free, bina sign-up ke.`,
        body: `<h1>${escape(l.title)}, Hinglish mein</h1>
${start('Yeh lesson shuru karo, free')}
<p>Lesson mein tum code khud chala sakte ho, aur use line by line chalte hue dekh sakte ho. <a href="${en}" hreflang="en">Read this in English</a></p>
${md(l.hi)}
${costs}
${start('Lesson mein practice karo')}
${near('/hinglish', 'Pichhla', 'Agla')}`,
      }),
    ]
  })
  const list = page({
    path: '/learn', lang: 'en', title: 'Learn Python and DSA, all lessons', about: `${all.length} free Python and DSA lessons for beginners, in English and Hinglish.`,
    body: `<h1>All ${all.length} lessons</h1>
<p>Python and DSA from the first program to dynamic programming, in English and Hinglish.</p>
<p><a class="go" href="/">Start learning, free</a></p>
${stages.map((s) => `<h2>${escape(s.title)}</h2><ul>${s.lessons.map((l) => `<li><a href="/learn/${l.id}">${escape(l.title)}</a> (<a href="/learn/${l.id}/hinglish" hreflang="hi-Latn">Hinglish</a>)</li>`).join('')}</ul>`).join('\n')}`,
  })
  return [list, ...lessons]
}

export const sitemapOf = (site, pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...pages.map(([path]) => path)].map((path) => `<url><loc>${site}${path}</loc></url>`).join('\n')}
</urlset>
`
