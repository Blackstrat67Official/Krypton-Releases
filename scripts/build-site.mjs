// Costruisce il sito (GitHub Pages) in _site/:
//  - index.html: panoramica, motori, ultime novità e download dell'ultima versione pubblicata
//  - changelog.html: tutte le versioni, lette dai file changelogs/<versione>.md
// Uso: node scripts/build-site.mjs   (GITHUB_TOKEN facoltativo, per leggere le release senza limiti)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { marked } from 'marked'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, '_site')
const REPO = process.env.GITHUB_REPOSITORY || 'Blackstrat67Official/Krypton-Releases'

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const semver = (v) => v.split(/[.-]/).map((n) => (/^\d+$/.test(n) ? Number(n) : n))
const newer = (a, b) => {
  const x = semver(a), y = semver(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === y[i]) continue
    if (x[i] === undefined) return 1
    if (y[i] === undefined) return -1
    return typeof x[i] === 'number' && typeof y[i] === 'number' ? y[i] - x[i] : String(y[i]).localeCompare(String(x[i]))
  }
  return 0
}

// --- changelog: intestazione tra --- (version, date, title) e testo in Markdown
function readChangelogs() {
  const dir = path.join(ROOT, 'changelogs')
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
    const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n?/g, '\n')
    const m = /^---\n([\s\S]*?)\n---\n?/.exec(src)
    const meta = {}
    if (m) for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '') }
    const body = m ? src.slice(m[0].length) : src
    const version = meta.version || f.replace(/\.md$/, '')
    return { version, date: meta.date || '', title: meta.title || '', html: marked.parse(body, { gfm: true }), summary: summaryOf(body) }
  }).sort((a, b) => newer(a.version, b.version))
}

// le prime voci di elenco, per le "ultime novità" in home
function summaryOf(md) {
  return md.split('\n').filter((l) => /^\s{0,1}[-*] /.test(l)).slice(0, 3).map((l) => marked.parseInline(l.replace(/^\s*[-*] /, '')))
}

const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
const dateIt = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : esc(d) }

// --- release pubblicate (per i download e per sapere quali versioni sono già uscite)
async function readReleases() {
  try {
    const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'krypton-site' }
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
    const url = `https://api.github.com/repos/${REPO}/releases?per_page=50`
    let res = await fetch(url, { headers })
    // token non valido: riprova senza (le release di un repo pubblico si leggono anche così)
    if (res.status === 401 && headers.Authorization) { delete headers.Authorization; res = await fetch(url, { headers }) }
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()).filter((r) => !r.draft && !r.prerelease)
  } catch (e) {
    console.warn('Release non lette:', e.message)
    return []
  }
}

const PLATFORMS = [
  { id: 'windows', name: 'Windows', note: 'Windows 10 e 11 · 64 bit', match: /\.exe$/i },
  { id: 'mac', name: 'macOS', note: 'Mac con chip Apple o Intel', match: /\.dmg$/i },
  { id: 'linux', name: 'Linux', note: 'AppImage · 64 bit', match: /\.AppImage$/i },
]
const ICONS = {
  windows: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5.5 10.5 4.4v7.1H3zM11.5 4.3 21 3v8.5h-9.5zM3 12.5h7.5v7.1L3 18.5zM11.5 12.5H21V21l-9.5-1.3z"/></svg>',
  // icone generiche (portatile e terminale), senza marchi
  mac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 19h20"/></svg>',
  linux: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M12 15h5"/></svg>',
}
const mb = (n) => `${Math.round(n / 1e6)} MB`

function downloads(latest) {
  return PLATFORMS.map((p) => {
    const a = latest?.assets?.find((x) => p.match.test(x.name))
    const action = a
      ? `<a class="btn btn--primary" href="${esc(a.browser_download_url)}" data-platform="${p.id}">Scarica <small>${mb(a.size)}</small></a>`
      : '<span class="btn btn--disabled">Presto disponibile</span>'
    return `<div class="dl" data-os="${p.id}"><span class="dl__icon">${ICONS[p.id]}</span><strong>${p.name}</strong><small>${p.note}</small>${action}<a class="dl__how" href="#primo-avvio">Come aprirlo la prima volta</a></div>`
  }).join('\n')
}

function newsCards(entries) {
  if (!entries.length) return '<p class="muted">Le novità arriveranno con la prima versione.</p>'
  return entries.slice(0, 3).map((e) => `
    <a class="news" href="changelog.html#v${esc(e.version)}">
      <span class="news__head"><b>${esc(e.version)}</b>${e.date ? `<time>${dateIt(e.date)}</time>` : ''}${e.upcoming ? '<em>In arrivo</em>' : ''}</span>
      <strong>${esc(e.title || `Krypton ${e.version}`)}</strong>
      <ul>${e.summary.map((s) => `<li>${s}</li>`).join('')}</ul>
      <span class="news__more">Leggi tutto →</span>
    </a>`).join('\n')
}

function changelogList(entries) {
  if (!entries.length) return '<p class="muted">Nessuna versione ancora.</p>'
  return entries.map((e) => `
    <article class="release" id="v${esc(e.version)}">
      <aside class="release__side">
        <a class="release__version" href="#v${esc(e.version)}">${esc(e.version)}</a>
        ${e.date ? `<time datetime="${esc(e.date)}">${dateIt(e.date)}</time>` : ''}
        ${e.upcoming ? '<em class="tag tag--soon">In arrivo</em>' : e.latest ? '<em class="tag">Ultima versione</em>' : ''}
      </aside>
      <div class="release__body">
        <h2>${esc(e.title || `Krypton ${e.version}`)}</h2>
        <div class="prose">${e.html}</div>
      </div>
    </article>`).join('\n')
}

function fill(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in values ? values[k] : m))
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true })
  for (const f of fs.readdirSync(from)) {
    const a = path.join(from, f), b = path.join(to, f)
    if (fs.statSync(a).isDirectory()) copyDir(a, b)
    else if (!f.endsWith('.html')) fs.copyFileSync(a, b)
  }
}

const entries = readChangelogs()
const releases = await readReleases()
const published = new Set(releases.map((r) => r.tag_name.replace(/^v/, '')))
const latest = releases.sort((a, b) => newer(a.tag_name.replace(/^v/, ''), b.tag_name.replace(/^v/, '')))[0]
const latestVersion = latest?.tag_name.replace(/^v/, '')
for (const e of entries) {
  e.upcoming = !published.has(e.version)
  e.latest = e.version === latestVersion
}

const values = {
  VERSION: latestVersion ? `Versione ${esc(latestVersion)}` : 'In arrivo',
  DOWNLOADS: downloads(latest),
  NEWS: newsCards(entries),
  CHANGELOG: changelogList(entries),
  YEAR: String(new Date().getFullYear()),
  RELEASES_URL: `https://github.com/${REPO}/releases`,
}

fs.rmSync(OUT, { recursive: true, force: true })
copyDir(path.join(ROOT, 'site'), OUT)
for (const page of ['index.html', 'changelog.html']) {
  fs.writeFileSync(path.join(OUT, page), fill(fs.readFileSync(path.join(ROOT, 'site', page), 'utf8'), values))
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '')
console.log(`Sito pronto in _site: ${entries.length} versioni nel changelog, ultima pubblicata: ${latestVersion ?? 'nessuna'}`)
