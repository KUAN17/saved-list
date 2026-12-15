'use strict';
/* 收藏清單 PWA（高彩度版）：首頁分類大卡片 → 分類列表 → 貼文詳情（內嵌原貼文）。紀錄只存在這台裝置（localStorage）。 */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => (s && s.length > n ? s.slice(0, n) + '…' : s || '');

const PW_KEY = 'ss-pw';
const MARK_KEY = 'ss-marks';
const UI_KEY = 'ss-ui';
const INTERESTS = ['旅遊', '健身伸展', '做菜料理', '居家生活', '工作與 AI', '生活靈感', '購物好物', '心理與成長'];
const COUNTRIES = ['台灣', '日本', '義大利', '其他國家', '地點未定'];
const UNSURE = '城市未定';
const TYPES = ['餐廳', '景點', '住宿', '購物'];
const PRICES = ['$', '$$', '$$$', '$$$$'];
const PERIODS = [['1y', '近一年'], ['3y', '近三年'], ['old', '三年以前'], ['none', '沒有日期']];
const STATUSES = [['want', '想去'], ['been', '去過'], ['none', '還沒標']];
const PLAT = { Instagram: 'IG', Facebook: 'FB', Threads: 'Threads' };

// 分類：顏色、圖示
const COLORS = { 旅遊: '#2350E6', 健身伸展: '#0FA968', 做菜料理: '#FF6A2B', 居家生活: '#8B5CF6', '工作與 AI': '#0EA5E9',
  生活靈感: '#F2A007', 購物好物: '#F0436B', 心理與成長: '#12B5A6', 全部: '#111426' };
const ICONS = {
  全部: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  旅遊: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.5"/>',
  健身伸展: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  做菜料理: '<path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z"/><path d="M2 11h20M9 7c0-1.5 1-1.5 1-3M14 7c0-1.5 1-1.5 1-3"/>',
  居家生活: '<path d="M4 11l8-6.5 8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
  '工作與 AI': '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  生活靈感: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  購物好物: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  心理與成長: '<path d="M12 20v-7"/><path d="M12 13c0-4 3-7 8-7 0 5-3 7-8 7zM12 15c0-3-2.5-5-7-5 0 3.5 2.5 5 7 5z"/>',
  想去: '<path d="M7 4h10v16l-5-3.5L7 20z"/>',
  去過: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  搜尋: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
};
const I = {
  back: '<svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  search: `<svg class="i" viewBox="0 0 24 24">${ICONS.搜尋}</svg>`,
  filter: '<svg class="i" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  shuffle: '<svg class="i" viewBox="0 0 24 24"><path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.7 0 2.8-1.1 3.7-2.6M13.3 9.6C14.2 8.1 15.3 7 17 7h3M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>',
  want: `<svg class="i" viewBox="0 0 24 24">${ICONS.想去}</svg>`,
  been: `<svg class="i" viewBox="0 0 24 24">${ICONS.去過}</svg>`,
};
const colorOf = (i) => COLORS[i] || COLORS.全部;
const art = (i) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[i] || ICONS.全部}</svg>`;

let DATA = null;
let byUrl = new Map();
let marks = load(MARK_KEY, {});
const ui = Object.assign({ view: 'list' }, load(UI_KEY, {}));

function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }
function save(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
function emptyFilters() {
  return { country: new Set(), city: new Set(), district: new Set(), type: new Set(), cuisine: new Set(), occasion: new Set(), price: new Set(),
    saved_by: new Set(), body_part: new Set(), status: new Set(), period: new Set(), hideStale: false };
}
const countBy = (arr, fn) => { const c = {}; for (const it of arr) for (const v of [].concat(fn(it) ?? [])) if (v) c[v] = (c[v] || 0) + 1; return c; };

/* ---------- 解密 ---------- */
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function decrypt(pw) {
  const res = await fetch('data.enc', { cache: 'no-cache' });
  if (!res.ok) throw new Error('net');
  const enc = await res.json();
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(enc.salt), iterations: enc.iter, hash: 'SHA-256' }, base,
    { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let plain;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(enc.iv) }, key, b64(enc.ct)); }
  catch { throw new Error('pw'); }
  const stream = new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}

async function start() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const pw = localStorage.getItem(PW_KEY);
  if (pw) {
    try { return boot(await decrypt(pw)); } catch (e) { if (e.message !== 'pw') return showLock('讀不到資料，請檢查網路後重新整理。'); localStorage.removeItem(PW_KEY); }
  }
  showLock();
}
function showLock(msg = '') {
  $('#lock').hidden = false; $('#app').hidden = true; $('#lock-err').textContent = msg;
  setTimeout(() => $('#lock-pw').focus(), 50);
}
$('#lock-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#lock-form button'); btn.disabled = true; btn.textContent = '解鎖中…'; $('#lock-err').textContent = '';
  const pw = $('#lock-pw').value;
  try {
    const d = await decrypt(pw);
    localStorage.setItem(PW_KEY, pw);
    $('#lock-pw').value = '';
    boot(d);
  } catch (err) {
    $('#lock-err').textContent = err.message === 'pw' ? '密碼不對，再試一次。' : '讀不到資料，請檢查網路。';
  } finally { btn.disabled = false; btn.textContent = '解鎖'; }
});

/* ---------- 資料前處理 ---------- */
function boot(d) {
  DATA = d;
  const now = Date.now(); const Y = 365 * 864e5;
  for (const it of d.items) {
    it.cuisine = it.cuisine || []; it.occasion = it.occasion || []; it.body_part = it.body_part || [];
    const t = it.date ? Date.parse(it.date) : NaN;
    it._t = isNaN(t) ? 0 : t;
    it._period = !it._t ? 'none' : now - t <= Y ? '1y' : now - t <= 3 * Y ? '3y' : 'old';
    // 國家／地區：從 place_detail 拆，例如「日本／京都」→ 日本、日本／京都
    const pd = it.place_detail || '';
    const [c0, c1] = pd.split('／');
    if (!pd || pd === '未定' || c0 === '國家未定') { it._country = it.interest === '旅遊' ? '地點未定' : null; it._city = null; }
    else {
      it._country = ['台灣', '日本', '義大利'].includes(c0) ? c0 : '其他國家';
      it._city = it._country === '其他國家' ? (c1 && c1 !== UNSURE ? pd : `${c0}／${UNSURE}`) : `${c0}／${c1 || UNSURE}`;
    }
    it._area = it.district || (it.place_detail || '').replace(/^台灣／/, '').replace('城市未定', '').replace(/／$/, '') || '';
    it._s = [it.name, it.summary, it.title, it.district, it.place_detail, it.category, it.author, ...it.cuisine, ...it.occasion]
      .filter(Boolean).join(' ').toLowerCase();
  }
  byUrl = new Map(d.items.map((it) => [it.url, it]));
  $('#lock').hidden = true; $('#app').hidden = false;
  updateCounts();
  root({ pg: 'home' });
}

/* ---------- 路由：一疊畫面，返回鍵＝上一層 ---------- */
let stack = [];
const top_ = () => stack[stack.length - 1];
function remember() {
  const c = top_(); if (!c) return;
  c.y = scrollY;
  if (c.pg === 'home') c.rx = $('#pg-home .rail')?.scrollLeft || 0;
}
function go(route) { remember(); closeSheet(); stack.push(route); history.pushState({ d: stack.length }, ''); show(false); }
function root(route) { remember(); closeSheet(); stack = [route]; history.replaceState({ d: 1 }, ''); show(false); }
function back() { if (stack.length > 1) history.back(); else root({ pg: 'home' }); }
addEventListener('popstate', (e) => {
  const d = e.state?.d || 1;
  if (d < stack.length) { stack = stack.slice(0, d); closeSheet(); show(true); }
});
function show(isBack) {
  const r = top_();
  for (const id of ['home', 'list', 'detail', 'settings']) $(`#pg-${id}`).hidden = id !== r.pg;
  const tab = r.pg === 'list' ? r.kind : r.pg;
  const nav = ['home', 'want', 'been', 'settings'].includes(tab);
  $('#tabbar').hidden = !nav;
  $(`#pg-${r.pg}`).classList.toggle('has-nav', nav);
  $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  if (r.pg === 'home') renderHome(r, isBack);
  else if (r.pg === 'list') renderListPage(r, isBack);
  else if (r.pg === 'detail') renderDetail(r);
  else renderSettings();
  const y = isBack ? r.y || 0 : 0;
  window.scrollTo(0, y);
  requestAnimationFrame(() => window.scrollTo(0, y));
}
$('#tabbar').addEventListener('click', (e) => {
  const t = e.target.closest('button')?.dataset.tab; if (!t) return;
  const r = top_();
  const curTab = r.pg === 'list' ? r.kind : r.pg;
  if (t === curTab && stack.length === 1) return window.scrollTo({ top: 0, behavior: 'smooth' });
  root(t === 'want' || t === 'been' ? { pg: 'list', kind: t } : { pg: t });
});

const statusOf = (it) => marks[it.url]?.s || 'none';
function setMark(url, data) {
  if (!data) delete marks[url]; else marks[url] = { ...data, t: Date.now() };
  save(MARK_KEY, marks); updateCounts();
}
function markCounts() { let w = 0; let b = 0; for (const k in marks) { if (marks[k].s === 'want') w++; else if (marks[k].s === 'been') b++; } return [w, b]; }
function updateCounts() { const [w, b] = markCounts(); $('#want-n').textContent = w || ''; $('#been-n').textContent = b || ''; }
const headOf = (it) => it.name || it.summary || clip(it.title, 40);
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
function toggleWant(url) {
  const on = marks[url]?.s === 'want';
  setMark(url, on ? null : { s: 'want' });
  toast(on ? '已從想去移除' : '已加入想去');
}

/* ---------- 首頁 ---------- */
let randomPick = null;
function shuffle() {
  const a = DATA.items.filter((it) => it.name || it.summary);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  randomPick = a.slice(0, 10);
}
function tile(it) {
  const sub = it.interest === '旅遊' ? [it._area, it.cuisine[0]].filter(Boolean).join(' · ') : `${PLAT[it.platform] || it.platform}${it.date ? ' · ' + it.date.slice(0, 4) : ''}`;
  return `<button class="tile" data-url="${esc(it.url)}" style="--c:${colorOf(it.interest)}"><span class="ic">${art(it.interest)}</span>
    <em>${esc(it.interest)}</em><b>${esc(headOf(it))}</b><small>${esc(sub)}</small></button>`;
}
function renderHome(r, isBack) {
  if (!randomPick) shuffle();
  const items = DATA.items;
  const cnt = countBy(items, (it) => it.interest);
  const wantBy = countBy(items.filter((it) => statusOf(it) === 'want'), (it) => it.interest);
  const [w, b] = markCounts();
  const cats = [...INTERESTS.filter((i) => cnt[i]), '全部'];
  const orbs = (i) => { const n = (i.charCodeAt(0) % 5); return `<span class="orb" style="width:${150 + n * 10}px;height:${150 + n * 10}px;right:-${40 + n * 6}px;top:-${30 + n * 4}px"></span><span class="orb" style="width:90px;height:90px;left:-30px;bottom:${50 + n * 8}px;opacity:.6"></span>`; };
  const big = (i) => `<button class="big" data-cat="${esc(i)}" style="--c:${colorOf(i)}">${orbs(i)}
    <span class="fav">${I.want}${i === '全部' ? w : wantBy[i] || 0}</span><span class="art">${art(i)}</span>
    <span class="t"><b>${esc(i)}</b><span>${(i === '全部' ? items.length : cnt[i]).toLocaleString()} 篇</span></span></button>`;
  const wants = items.filter((it) => statusOf(it) === 'want').sort((a, b2) => (marks[b2.url].t || 0) - (marks[a.url].t || 0)).slice(0, 10);
  const recent = [...items].sort((a, b2) => b2._t - a._t).slice(0, 10);
  $('#pg-home').innerHTML = `
    <header class="h-head"><h1>收藏</h1><button class="round" data-act="search" aria-label="搜尋">${I.search}</button></header>
    <p class="h-sub">${items.length.toLocaleString()} 篇・想去 ${w}・去過 ${b}</p>
    <div class="rail">${cats.map(big).join('')}</div>
    <div class="sec"><b>隨機推薦</b><button data-act="shuffle">${I.shuffle}換一批</button></div>
    <div class="tiles" id="h-rand">${randomPick.map(tile).join('')}</div>
    ${wants.length ? `<div class="sec"><b>想去清單</b><button data-act="want">全部</button></div><div class="tiles">${wants.map(tile).join('')}</div>` : ''}
    <div class="sec"><b>最近收藏</b><button data-act="all">全部</button></div>
    <div class="tiles">${recent.map(tile).join('')}</div>`;
  if (isBack && r.rx) $('#pg-home .rail').scrollLeft = r.rx;
}
$('#pg-home').addEventListener('click', (e) => {
  const el = e.target.closest('[data-cat],[data-url],[data-act]'); if (!el) return;
  if (el.dataset.cat) return go({ pg: 'list', kind: 'cat', interest: el.dataset.cat });
  if (el.dataset.url) return go({ pg: 'detail', url: el.dataset.url });
  const a = el.dataset.act;
  if (a === 'search') go({ pg: 'list', kind: 'search' });
  else if (a === 'shuffle') { shuffle(); $('#h-rand').innerHTML = randomPick.map(tile).join(''); $('#h-rand').scrollLeft = 0; }
  else if (a === 'want') root({ pg: 'list', kind: 'want' });
  else if (a === 'all') go({ pg: 'list', kind: 'cat', interest: '全部' });
});

/* ---------- 列表頁 ---------- */
let L_ = null;           // 目前列表頁的 route
let current = [];
let shown = 0;
let map = null; let cluster = null;

function baseOf(r) {
  const items = DATA.items;
  if (r.kind === 'want' || r.kind === 'been') return items.filter((it) => statusOf(it) === r.kind);
  if (r.kind === 'cat' && r.interest !== '全部') return items.filter((it) => it.interest === r.interest);
  return items;
}
const isTravelCat = (r) => r.kind === 'cat' && r.interest === '旅遊';
const isFitCat = (r) => r.kind === 'cat' && r.interest === '健身伸展';
const isPeriodTabs = (r) => r.kind === 'cat' && !['全部', '旅遊', '健身伸展'].includes(r.interest);
function tabsOf(r) {
  const base = baseOf(r);
  if (isTravelCat(r)) { const c = countBy(base, (it) => it._country); return ['全部', ...COUNTRIES.filter((x) => c[x])].map((x) => [x, x]); }
  if (isFitCat(r)) { const c = countBy(base, (it) => it.body_part); return [['全部', '全部'], ...Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => [k, k])]; }
  if (isPeriodTabs(r)) return [['全部', '全部'], ['1y', '近一年'], ['3y', '近三年'], ['old', '更早']];
  const c = countBy(base, (it) => it.interest);
  return ['全部', ...INTERESTS.filter((i) => c[i])].map((x) => [x, x]);
}
function tabPass(r, it) {
  const t = r.tab;
  if (t === '全部') return true;
  if (isTravelCat(r)) return it._country === t;
  if (isFitCat(r)) return it.body_part.includes(t);
  if (isPeriodTabs(r)) return t === '3y' ? it._period === '1y' || it._period === '3y' : it._period === t;
  return it.interest === t;
}
const effInterest = (r) => (r.kind === 'cat' ? r.interest : INTERESTS.includes(r.tab) ? r.tab : '全部');
const forcedCountry = (r) => (isTravelCat(r) && r.tab !== '全部' ? r.tab : null);
function applyFilters(r) {
  const q = (r.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const f = r.f;
  const has = (set, v) => !set.size || set.has(v);
  const any = (set, arr) => !set.size || arr.some((v) => set.has(v));
  const list = baseOf(r).filter((it) => {
    if (!tabPass(r, it)) return false;
    if (q.length && !q.every((w) => it._s.includes(w))) return false;
    if (!has(f.country, it._country)) return false;
    if (!has(f.city, it._city)) return false;
    if (f.district.size && !f.district.has(it.district)) return false;
    if (!has(f.type, it.type)) return false;
    if (!any(f.cuisine, it.cuisine)) return false;
    if (!any(f.occasion, it.occasion)) return false;
    if (!has(f.price, it.price)) return false;
    if (!has(f.saved_by, it.saved_by)) return false;
    if (!any(f.body_part, it.body_part)) return false;
    if (!has(f.period, it._period)) return false;
    if (!has(f.status, statusOf(it))) return false;
    if (f.hideStale && it.stale_warning) return false;
    return true;
  });
  if (r.kind === 'want') list.sort((a, b) => (marks[b.url].t || 0) - (marks[a.url].t || 0));
  else if (r.kind === 'been') list.sort((a, b) => (marks[b.url].date || '').localeCompare(marks[a.url].date || '') || (marks[b.url].t || 0) - (marks[a.url].t || 0));
  else list.sort((a, b) => b._t - a._t);
  return list;
}
function filterCount(f) { let n = f.hideStale ? 1 : 0; for (const k of Object.keys(f)) if (f[k] instanceof Set) n += f[k].size; return n; }
function heroOf(r) {
  if (r.kind === 'want') return ['想去', COLORS.旅遊, '想去'];
  if (r.kind === 'been') return ['去過', COLORS.健身伸展, '去過'];
  if (r.kind === 'search') return ['搜尋', COLORS.全部, '搜尋'];
  return [r.interest === '全部' ? '全部收藏' : r.interest, colorOf(r.interest), r.interest];
}

function renderListPage(r, isBack) {
  if (isBack && L_ === r) return refreshList(true);
  L_ = r;
  r.f = r.f || emptyFilters(); r.tab = r.tab || '全部'; r.q = r.q || ''; r.view = r.view || (r.kind === 'cat' ? ui.view : 'list');
  const [title, color, icon] = heroOf(r);
  const rootTab = r.kind === 'want' || r.kind === 'been';
  $('#pg-list').innerHTML = `
    <header class="hero" style="--c:${color}">
      ${rootTab ? '' : `<button class="hbtn back" data-act="back" aria-label="返回">${I.back}</button>`}
      <button class="hbtn find" data-act="find" aria-label="搜尋">${I.search}</button>
      <span class="orb" style="width:240px;height:240px;right:-60px;top:-40px"></span>
      <span class="art">${art(icon)}</span>
      <h2>${esc(title)}</h2><p id="l-count"></p>
    </header>
    <div class="panel">
      <div class="tabs"><div class="tabs-scroll" id="l-tabs"></div>
        <button class="fbtn" data-act="filter" aria-label="篩選">${I.filter}<i class="badge" id="l-badge" hidden></i></button></div>
      <div class="searchbox" id="l-sb"${r.kind === 'search' || r.q ? '' : ' hidden'}><input id="l-q" type="search" enterkeyhint="search" placeholder="搜尋店名、地點、料理…" autocomplete="off"></div>
      <div class="active-row" id="l-active"></div>
      <div class="tools"><span id="l-n"></span><div class="seg" id="l-seg"><button data-view="list">列表</button><button data-view="map">地圖</button></div></div>
      <div id="l-list"></div><div class="more" id="l-more"></div>
      <div id="l-map" hidden><div class="jumps" id="l-jumps"></div><div class="mapwrap"><div id="map"></div></div><p class="map-note" id="l-note"></p></div>
    </div>`;
  $('#l-q').value = r.q;
  moreObs.observe($('#l-more'));
  refreshList(false);
  if (r.kind === 'search') setTimeout(() => $('#l-q')?.focus(), 80);
}
function refreshList(keep) {
  const r = L_;
  const base = baseOf(r);
  const tabs = tabsOf(r);
  if (!tabs.some(([v]) => v === r.tab)) r.tab = '全部';
  $('#l-tabs').innerHTML = tabs.map(([v, l]) => `<button data-tabv="${esc(v)}" class="${v === r.tab ? 'on' : ''}">${esc(l)}</button>`).join('');
  if (r.kind === 'want' || r.kind === 'been') $('#l-count').textContent = `${base.length} 個${r.kind === 'want' ? '想去' : '去過'}`;
  else if (r.kind === 'search') $('#l-count').textContent = `${base.length.toLocaleString()} 篇收藏`;
  else {
    const w = base.filter((it) => statusOf(it) === 'want').length; const b = base.filter((it) => statusOf(it) === 'been').length;
    $('#l-count').textContent = `${base.length.toLocaleString()} 篇・想去 ${w}・去過 ${b}`;
  }
  renderActive(r);
  current = applyFilters(r);
  const canMap = base.some((it) => coord(it));
  $('#l-seg').hidden = !canMap;
  if (!canMap) r.view = 'list';
  $$('#l-seg button').forEach((b) => b.classList.toggle('on', b.dataset.view === r.view));
  const n = filterCount(r.f);
  $('#l-n').textContent = current.length ? `${current.length.toLocaleString()} ${r.kind === 'want' ? '個想去' : r.kind === 'been' ? '個去過' : '篇'}${n || r.q ? '（已篩選）' : ''}` : '';
  const isMap = r.view === 'map';
  $('#l-list').hidden = isMap; $('#l-more').hidden = isMap; $('#l-map').hidden = !isMap;
  if (isMap) renderMap(); else renderRows(keep ? shown : 0);
}
function renderActive(r) {
  const f = r.f; const pills = [];
  const label = { city: cityLabel, period: (v) => PERIODS.find((p) => p[0] === v)?.[1], status: (v) => STATUSES.find((p) => p[0] === v)?.[1] };
  for (const k of Object.keys(f)) {
    if (!(f[k] instanceof Set)) continue;
    for (const v of f[k]) pills.push(`<button class="pill-x" data-k="${k}" data-v="${esc(v)}">${esc((label[k]?.(v)) || v.replace(/^台灣／/, ''))}</button>`);
  }
  if (f.hideStale) pills.push('<button class="pill-x" data-k="hideStale">隱藏可能歇業</button>');
  if (pills.length > 1) pills.push('<button class="clear-all">全部清除</button>');
  $('#l-active').innerHTML = pills.join('');
  const n = filterCount(f); $('#l-badge').hidden = !n; $('#l-badge').textContent = n;
}
function renderRows(atLeast) {
  shown = 0; $('#l-list').innerHTML = '';
  if (!current.length) {
    const r = L_;
    const msg = r.kind === 'want' ? ['還沒有想去的地方', '在貼文右邊按書籤，就會出現在這裡。']
      : r.kind === 'been' ? ['還沒有去過的紀錄', '在貼文頁按「標記去過」，可以填日期、評分和心得。']
        : r.kind === 'search' && !r.q ? ['想找什麼？', '輸入店名、地區、料理，例如「大安 義大利」。']
          : ['沒有符合的收藏', '換個關鍵字，或減少篩選條件看看。'];
    $('#l-list').innerHTML = `<div class="empty"><b>${msg[0]}</b>${msg[1]}</div>`;
    return;
  }
  more(Math.max(40, atLeast || 0));
}
function more(n = 40) {
  const next = current.slice(shown, shown + n);
  $('#l-list').insertAdjacentHTML('beforeend', next.map(row).join(''));
  shown += next.length;
}
const moreObs = new IntersectionObserver((es) => {
  if (es.some((e) => e.isIntersecting) && L_ && L_ === top_() && L_.view === 'list' && shown < current.length) more();
}, { rootMargin: '600px' });

function row(it) {
  const m = marks[it.url]; const s = m?.s;
  const meta = it.interest === '旅遊'
    ? [it._area, it.type && it.type !== '餐廳' ? it.type : '', it.cuisine.slice(0, 2).join('、')].filter(Boolean).join(' · ')
    : [it.name ? clip(it.summary, 30) : '', it.body_part.join('、')].filter(Boolean).join(' · ');
  const src = `${PLAT[it.platform] || it.platform}${it.date ? ' · ' + it.date.slice(0, 4) : ''}`;
  const line = [
    it.price ? `<span class="p">${esc(it.price)}</span>` : '',
    s === 'been' && m.rating ? `<span class="st">${'★'.repeat(m.rating)}</span>` : '',
    it.occasion[0] ? `<span>${esc(it.occasion[0])}</span>` : '',
    it.stale_warning ? '<span class="w">可能已歇業</span>' : '',
    it.saved_by === '綺綺共用' ? '<span class="s">綺綺共用</span>' : '',
  ].join('');
  const bm = s === 'been' ? `<button class="bm been" data-act="been" aria-label="去過">${I.been}</button>`
    : `<button class="bm${s === 'want' ? ' on' : ''}" data-act="want" aria-label="想去">${I.want}</button>`;
  return `<div class="row" data-url="${esc(it.url)}"><button class="open"><span class="thumb" style="--c:${colorOf(it.interest)}">${art(it.interest)}</span>
    <span class="tx"><b>${esc(headOf(it))}</b><span>${esc(meta ? `${meta} · ${src}` : src)}</span><i>${line}</i></span></button>${bm}</div>`;
}

$('#pg-list').addEventListener('click', (e) => {
  const r = L_; if (!r) return;
  const el = e.target.closest('button'); if (!el) return;
  const rowEl = el.closest('.row');
  if (rowEl) {
    const url = rowEl.dataset.url;
    if (el.classList.contains('open')) return go({ pg: 'detail', url });
    if (el.dataset.act === 'been') return go({ pg: 'detail', url });
    toggleWant(url);
    if (r.kind === 'want' && !marks[url]) { rowEl.remove(); current = current.filter((x) => x.url !== url); shown--; if (!current.length) renderRows(0); refreshCounts(r); }
    else rowEl.outerHTML = row(byUrl.get(url));
    return;
  }
  if (el.dataset.act === 'back') return back();
  if (el.dataset.act === 'find') { const sb = $('#l-sb'); sb.hidden = false; $('#l-q').focus(); return; }
  if (el.dataset.act === 'filter') return openFilter(r);
  if (el.dataset.tabv) {
    r.tab = el.dataset.tabv;
    // 切國家時，拿掉不屬於這個國家的地區
    const fc = forcedCountry(r);
    if (fc) { r.f.country.clear(); for (const c of [...r.f.city]) if (countryOf(c) !== fc) r.f.city.delete(c); pruneDistricts(r, r.f); }
    refreshList(false);
    el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    return;
  }
  if (el.dataset.view) { r.view = el.dataset.view; ui.view = r.view; save(UI_KEY, ui); return refreshList(false); }
  if (el.dataset.jump) return jump(el.dataset.jump);
  if (el.classList.contains('clear-all')) r.f = emptyFilters();
  else if (el.dataset.k === 'hideStale') r.f.hideStale = false;
  else if (el.classList.contains('pill-x')) r.f[el.dataset.k].delete(el.dataset.v);
  else return;
  refreshList(false);
});
function refreshCounts(r) { $('#l-count').textContent = `${baseOf(r).length} 個${r.kind === 'want' ? '想去' : '去過'}`; $('#l-n').textContent = current.length ? `${current.length} 個想去` : ''; }
let qTimer;
$('#pg-list').addEventListener('input', (e) => {
  if (e.target.id !== 'l-q') return;
  clearTimeout(qTimer); qTimer = setTimeout(() => { L_.q = e.target.value; refreshList(false); }, 180);
});

/* ---------- 篩選面板 ---------- */
const countryOf = (key) => { const c = key.split('／')[0]; return ['台灣', '日本', '義大利'].includes(c) ? c : '其他國家'; };
// 地區顯示名稱：台灣、日本、義大利只顯示城市；其他國家顯示「國家 城市」
function cityLabel(key) {
  const [c, city] = key.split('／');
  if (['台灣', '日本', '義大利'].includes(c)) return city;
  return city === UNSURE ? c : `${c} ${city}`;
}
function pruneDistricts(r, f) {
  const base = baseOf(r);
  for (const d of [...f.district]) if (!base.some((it) => it.district === d && f.city.has(it._city))) f.district.delete(d);
}
function openFilter(r) {
  const base = baseOf(r).filter((it) => tabPass(r, it));
  const count = (fn) => countBy(base, fn);
  const draft = Object.fromEntries(Object.entries(r.f).map(([k, v]) => [k, v instanceof Set ? new Set(v) : v]));
  const group = (title, key, opts, labelFn = (v) => v) => {
    if (!opts.length) return '';
    return `<h4>${title}</h4><div class="wrap" data-k="${key}">${opts.map(([v]) => `<button class="chip${draft[key].has(v) ? ' on' : ''}" data-v="${esc(v)}">${esc(labelFn(v))}</button>`).join('')}</div>`;
  };
  const ordered = (list, c) => list.filter((v) => c[v]).map((v) => [v, c[v]]);
  const byCount = (c) => Object.entries(c).sort((a, b) => b[1] - a[1]);
  const intr = effInterest(r);
  const travel = intr === '旅遊';
  const forced = forcedCountry(r);
  const draw = () => {
    const countries = forced ? new Set([forced]) : draft.country;
    const inCountry = base.filter((it) => countries.has(it._country));
    const cCity = countBy(inCountry, (it) => it._city);
    const cities = Object.entries(cCity).sort((a, b) => (a[0].endsWith(UNSURE) - b[0].endsWith(UNSURE)) || b[1] - a[1]);
    const inCity = inCountry.filter((it) => draft.city.has(it._city));
    const cDist = countBy(inCity, (it) => it.district);
    let html = '<h2>篩選</h2>';
    if (r.kind === 'cat' || r.kind === 'search') html += group('狀態', 'status', STATUSES.map(([v]) => [v]), (v) => STATUSES.find((s) => s[0] === v)[1]);
    if (travel) {
      if (!forced) html += group('國家', 'country', ordered(COUNTRIES, count((it) => it._country)));
      const picked = COUNTRIES.filter((c) => countries.has(c) && cities.some(([k]) => countryOf(k) === c));
      if (picked.length) {
        html += '<h4>地區</h4>' + picked.map((c) => {
          const opts = cities.filter(([k]) => countryOf(k) === c);
          return `${picked.length > 1 ? `<p class="sub-h">${c}</p>` : ''}<div class="wrap" data-k="city">${opts.map(([v]) => `<button class="chip${draft.city.has(v) ? ' on' : ''}" data-v="${esc(v)}">${esc(cityLabel(v))}</button>`).join('')}</div>`;
        }).join('');
      }
      if (Object.keys(cDist).length) html += group('行政區', 'district', byCount(cDist));
      html += group('類型', 'type', ordered(TYPES, count((it) => it.type)));
      html += group('料理', 'cuisine', ordered(DATA.cuisine_list || [], count((it) => it.cuisine)));
      html += group('場合', 'occasion', ordered(DATA.occasion_list || [], count((it) => it.occasion)));
      html += group('價位', 'price', ordered(PRICES, count((it) => it.price)));
    }
    if (intr === '健身伸展') html += group('部位', 'body_part', byCount(count((it) => it.body_part)));
    html += group('誰收藏的', 'saved_by', byCount(count((it) => it.saved_by)));
    if (!isPeriodTabs(r)) { const cp = count((it) => it._period); html += group('收藏時間', 'period', PERIODS.filter(([v]) => cp[v]).map(([v]) => [v]), (v) => PERIODS.find((p) => p[0] === v)[1]); }
    if (base.some((it) => it.stale_warning)) html += `<label class="switch">隱藏「可能已歇業」<input type="checkbox" id="hide-stale"${draft.hideStale ? ' checked' : ''}></label>`;
    html += '<div class="sheet-actions"><button class="btn-ghost" id="f-reset">清除</button><button class="btn-primary" id="f-apply">套用</button></div>';
    const y = $('#sheet').hidden ? 0 : $('#sheet').scrollTop;
    if ($('#sheet').hidden) openSheet(html); else { $('#sheet-body').innerHTML = html; $('#sheet').scrollTop = y; }
    $('#sheet-body').onclick = (e) => {
      const b = e.target.closest('.wrap .chip'); if (!b) return;
      const k = b.closest('.wrap').dataset.k; const v = b.dataset.v;
      draft[k].has(v) ? draft[k].delete(v) : draft[k].add(v);
      // 取消上一層時，把下一層已經不適用的選項一起拿掉
      if (k === 'country') for (const c of [...draft.city]) if (!draft.country.has(countryOf(c))) draft.city.delete(c);
      if (k === 'country' || k === 'city') pruneDistricts(r, draft);
      draw();
    };
    $('#hide-stale')?.addEventListener('change', (e) => { draft.hideStale = e.target.checked; });
    $('#f-reset').onclick = () => { r.f = emptyFilters(); closeSheet(); refreshList(false); };
    $('#f-apply').onclick = () => { r.f = draft; closeSheet(); refreshList(false); };
  };
  draw();
}

/* ---------- 地圖 ---------- */
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function coord(it) {
  const g = DATA.geo; let p = null; let r = 0;
  if (it.district && g.district[it.place_detail]?.[it.district]) { p = g.district[it.place_detail][it.district]; r = 0.006; }
  else if (g.city[it.place_detail]) { p = g.city[it.place_detail]; r = 0.018; }
  if (!p) return null;
  const h = hash(it.url); const a = (h % 360) * Math.PI / 180; const d = r * Math.sqrt(((h >>> 9) % 1000) / 1000);
  return [p[0] + d * Math.sin(a), p[1] + d * Math.cos(a) * 1.1];
}
const JUMPS = { 台北: [[25.17, 121.45], [24.96, 121.66]], 北台灣: [[25.3, 121.0], [24.7, 121.95]], 台灣: [[25.35, 119.9], [21.9, 122.1]], 日本: [[36.5, 127.3], [25.9, 140.5]], 義大利: [[46.5, 7.5], [38.5, 16.5]] };
function renderMap() {
  const pts = []; let miss = 0;
  for (const it of current) { const c = coord(it); if (c) pts.push([it, c]); else miss++; }
  if (map) { map.remove(); map = null; }
  map = L.map('map', { zoomControl: false }).setView([25.04, 121.53], 12);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    maxZoom: 19, subdomains: 'abcd', attribution: '© OpenStreetMap © CARTO',
  }).addTo(map);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix(false);
  cluster = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 44,
    iconCreateFunction: (c) => L.divIcon({ html: `<div>${c.getChildCount()}</div>`, className: 'marker-cluster', iconSize: [40, 40] }) });
  map.addLayer(cluster);
  map.on('popupopen', (e) => {
    const b = e.popup.getElement().querySelector('button[data-url]');
    if (b) b.onclick = () => { map.closePopup(); go({ pg: 'detail', url: b.dataset.url }); };
  });
  cluster.addLayers(pts.map(([it, c]) => L.marker(c, { icon: L.divIcon({ className: '', html: `<div class="pin ${statusOf(it)}"></div>`, iconSize: [16, 16] }) })
    .bindPopup(`<b>${esc(headOf(it))}</b><span style="color:#8A8FA6">${esc([it._area, it.cuisine.join('、'), it.price].filter(Boolean).join(' · '))}</span><br><button data-url="${esc(it.url)}">看貼文</button>`)));
  $('#l-jumps').innerHTML = Object.keys(JUMPS).map((k) => `<button data-jump="${k}">${k}</button>`).join('') + '<button data-jump="fit">全部</button>';
  $('#l-note').textContent = `${pts.length} 個在地圖上${miss ? `，${miss} 個沒有地點` : ''}。位置是行政區或城市的大概位置，確切地址請看貼文裡的「Google 地圖」。`;
  setTimeout(() => {
    map.invalidateSize();
    if (!pts.length) return;
    const tw = pts.filter(([, c]) => c[1] > 119 && c[1] < 123 && c[0] > 21 && c[0] < 26);
    const use = tw.length >= pts.length * 0.6 ? tw : pts;
    map.fitBounds(L.latLngBounds(use.map(([, c]) => c)), { padding: [30, 30], maxZoom: 14 });
  }, 30);
}
function jump(k) {
  if (!map) return;
  if (k === 'fit') { const b = cluster.getBounds(); if (b.isValid()) map.fitBounds(b, { padding: [30, 30] }); }
  else map.fitBounds(JUMPS[k]);
}

/* ---------- 貼文詳情（內嵌原貼文） ---------- */
function embedOf(url) {
  let m = url.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/);
  if (m) return { src: `https://www.instagram.com/${m[1] === 'reel' || m[1] === 'reels' ? 'reel' : 'p'}/${m[2]}/embed/captioned/`, h: 640, app: 'IG' };
  m = url.match(/threads\.(?:com|net)\/(@[\w.]+)\/post\/([\w-]+)/);
  if (m) return { src: `https://www.threads.com/${m[1]}/post/${m[2]}/embed`, h: 600, app: 'Threads' };
  if (/^https?:\/\/([\w-]+\.)?(facebook\.com|fb\.watch)\//.test(url)) {
    const video = /\/(reel|reels|videos|watch)\b|fb\.watch/.test(url);
    return { src: `https://www.facebook.com/plugins/${video ? 'video' : 'post'}.php?href=${encodeURIComponent(url)}&show_text=true&width=500`, h: video ? 680 : 620, app: 'FB' };
  }
  return null;
}
function renderDetail(r) {
  const it = byUrl.get(r.url); if (!it) return back();
  const travel = it.interest === '旅遊';
  const meta = [it._area, it.type, it.cuisine.join('、')].filter(Boolean);
  if (!travel) meta.push(it.interest, ...it.body_part);
  meta.push(`${PLAT[it.platform] || it.platform}${it.date ? ' · 收藏於 ' + it.date : ''}`);
  const desc = it.name ? it.summary : '';
  const tags = [...it.occasion.map((o) => `<span>${esc(o)}</span>`), it.stale_warning ? `<span class="w">${esc(it.stale_warning)}</span>` : '', it.uncertain ? '<span>部分欄位是推測的</span>' : ''].join('');
  const em = embedOf(it.url);
  const app = em?.app || '原網頁';
  $('#pg-detail').innerHTML = `
    <header class="dhero" style="--c:${colorOf(it.interest)}">
      <button class="hbtn back" data-act="back" aria-label="返回">${I.back}</button>
      <span class="glow"></span><span class="art">${art(it.interest)}</span>
    </header>
    <div class="dsheet">
      <h2>${esc(headOf(it))}</h2>
      <p class="m">${esc(meta.join(' · '))}</p>
      ${desc ? `<p class="d">${esc(desc)}</p>` : ''}
      ${travel && (it.price || it.type === '餐廳' || it.booking) ? `<div class="price${it.price ? '' : ' tbd'}">${it.price ? `<b>${esc(it.price)}</b>` : ''}<span>${it.price ? '' : '價位待確認・'}${esc(it.booking ? (it.booking === '不用訂位' ? '不用訂位' : `訂位：${it.booking}`) : '訂位方式待確認')}</span></div>` : ''}
      <div id="d-mark"></div>
      ${tags ? `<div class="dtags">${tags}</div>` : ''}
      <div class="links">${it.maps_url ? `<a href="${esc(it.maps_url)}" target="_blank" rel="noopener">Google 地圖</a>` : ''}<a href="${esc(it.url)}" target="_blank" rel="noopener">在 ${app} 開啟</a></div>
      <div class="embed-h"><b>原貼文</b><a href="${esc(it.url)}" target="_blank" rel="noopener">載不出來？在 ${app} 開啟</a></div>
      <div class="embed" id="d-embed">${em
        ? `<div class="wait">原貼文載入中…</div><iframe src="${esc(em.src)}" style="height:${em.h}px" loading="lazy" scrolling="no" allowfullscreen
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" title="原貼文"></iframe>`
        : `<div class="none">這篇不是社群貼文，沒辦法直接嵌入。<br><a href="${esc(it.url)}" target="_blank" rel="noopener">開啟原網頁</a></div>`}</div>
    </div>
    <div class="cta"><button class="sq" data-act="want" aria-label="想去">${I.want}</button><button class="main" data-act="been"></button></div>`;
  const f = $('#d-embed iframe');
  if (f) f.addEventListener('load', () => $('#d-embed .wait')?.remove(), { once: true });
  paintDetail(it);
}
function paintDetail(it) {
  const m = marks[it.url] || {};
  const been = m.s === 'been';
  const who = it.saved_by === '綺綺共用' ? '<i>冠</i><i>綺</i>綺綺共用' : '<i>冠</i>冠勳收藏';
  const st = been && m.rating ? `<span class="stars">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= m.rating ? 'on' : ''}">★</span>`).join('')}</span>`
    : `<span class="stars">★★★★★<small>${been ? '還沒評分' : '還沒去過'}</small></span>`;
  const note = been && (m.date || m.note || m.again)
    ? `<div class="note-box">${m.date ? `${esc(m.date)} 去過` : '去過'}${m.again ? '・想再去' : ''}${m.note ? `<br>${esc(m.note)}` : ''}</div>` : '';
  $('#d-mark').innerHTML = `<div class="meta2">${st}<span class="who">${who}</span></div>${note}`;
  $('#pg-detail .cta .sq').classList.toggle('on', m.s === 'want');
  const main = $('#pg-detail .cta .main');
  main.classList.toggle('done', been); main.textContent = been ? '編輯去過紀錄' : '標記去過';
}
$('#pg-detail').addEventListener('click', (e) => {
  const a = e.target.closest('button[data-act]')?.dataset.act; if (!a) return;
  const url = top_().url; const it = byUrl.get(url);
  if (a === 'back') return back();
  if (a === 'want') {
    if (marks[url]?.s === 'been' && !confirm('改成「想去」會清掉去過紀錄，確定嗎？')) return;
    toggleWant(url); paintDetail(it);
  }
  if (a === 'been') openBeenForm(url);
});
// IG 內嵌會回報內容高度，照著調整 iframe
addEventListener('message', (e) => {
  let host = ''; try { host = new URL(e.origin).hostname; } catch { return; }
  if (!host.endsWith('instagram.com')) return;
  let d = e.data; try { if (typeof d === 'string') d = JSON.parse(d); } catch { return; }
  const h = d?.type === 'MEASURE' && d.details?.height;
  if (!h) return;
  for (const f of $$('#d-embed iframe')) if (f.contentWindow === e.source) { f.style.height = `${Math.ceil(h)}px`; $('#d-embed .wait')?.remove(); }
});

function openBeenForm(url) {
  const it = byUrl.get(url);
  const m = marks[url]?.s === 'been' ? marks[url] : {};
  let rating = m.rating || 0;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  openSheet(`
    <h2>去過紀錄</h2>
    <p class="m" style="color:var(--muted);margin:0">${esc(headOf(it))}</p>
    <label class="field">去的日期<input type="date" id="f-date" value="${esc(m.date || today)}" max="${today}"></label>
    <div class="field">評分<div class="rate">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-r="${n}" aria-label="${n} 顆星">★</button>`).join('')}</div></div>
    <label class="field">心得<textarea id="f-note" placeholder="好吃嗎？點了什麼？">${esc(m.note || '')}</textarea></label>
    <label class="switch">想再去<input type="checkbox" id="f-again"${m.again ? ' checked' : ''}></label>
    ${m.date || m.rating || m.note || marks[url]?.s === 'been' ? '<button class="text-btn" id="b-clear">清除去過紀錄</button>' : ''}
    <div class="sheet-actions"><button class="btn-ghost" id="b-cancel">取消</button><button class="btn-primary" id="b-save">儲存</button></div>`);
  const paint = () => $$('.rate button').forEach((b) => b.classList.toggle('on', +b.dataset.r <= rating));
  paint();
  $('.rate').onclick = (e) => { const b = e.target.closest('button'); if (b) { rating = +b.dataset.r === rating ? 0 : +b.dataset.r; paint(); } };
  $('#b-cancel').onclick = closeSheet;
  $('#b-clear')?.addEventListener('click', () => { setMark(url, null); closeSheet(); toast('已清除去過紀錄'); paintDetail(it); });
  $('#b-save').onclick = () => {
    setMark(url, { s: 'been', date: $('#f-date').value, rating, note: $('#f-note').value.trim(), again: $('#f-again').checked });
    closeSheet(); toast('已記錄去過'); paintDetail(it);
  };
}

/* ---------- 底部面板 ---------- */
function openSheet(html) {
  $('#sheet-body').innerHTML = html; $('#sheet').hidden = false; $('#scrim').hidden = false;
  $('#sheet').scrollTop = 0; document.body.style.overflow = 'hidden';
}
function closeSheet() { $('#sheet').hidden = true; $('#scrim').hidden = true; document.body.style.overflow = ''; }
$('#scrim').addEventListener('click', closeSheet);

/* ---------- 設定 ---------- */
function renderSettings() {
  const [w, b] = markCounts();
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('#pg-settings').innerHTML = `
    <header class="s-head"><h1>設定</h1></header>
    <div class="s-body">
    ${standalone ? '' : '<p class="set-h">加到主畫面</p><div class="set-group"><div class="set-row" style="display:block;line-height:1.6">在 Safari 按下方的「分享」→「加入主畫面」，就能像 App 一樣打開，沒網路也能看。</div></div>'}
    <p class="set-h">我的紀錄</p>
    <div class="set-group">
      <div class="set-row">想去<span>${w} 個</span></div>
      <div class="set-row">去過<span>${b} 個</span></div>
      <div class="set-row">匯出備份<button id="s-export">匯出</button></div>
      <div class="set-row">從備份匯入<button id="s-import">選擇檔案</button></div>
    </div>
    <p class="set-note">想去、去過的紀錄只存在這支手機。換手機、清除 Safari 資料前，請先匯出備份。匯入會和現有紀錄合併，同一篇以較新的為準。</p>
    <p class="set-h">收藏資料</p>
    <div class="set-group">
      <div class="set-row">資料日期<span>${esc(DATA.generated || '')}</span></div>
      <div class="set-row">收藏篇數<span>${DATA.items.length.toLocaleString()} 篇</span></div>
    </div>
    <p class="set-h">安全</p>
    <div class="set-group"><div class="set-row">鎖定這台裝置<button id="s-lock" class="danger">鎖定</button></div></div>
    <p class="set-note">鎖定後要重新輸入密碼。想去、去過的紀錄不會被刪掉。</p>
    <input type="file" id="s-file" accept="application/json,.json" hidden>
    </div>`;
  $('#s-export').onclick = exportMarks;
  $('#s-import').onclick = () => $('#s-file').click();
  $('#s-file').onchange = importMarks;
  $('#s-lock').onclick = () => { if (confirm('鎖定後要重新輸入密碼，確定嗎？')) { localStorage.removeItem(PW_KEY); location.reload(); } };
}
async function exportMarks() {
  const d = new Date(); const name = `收藏清單備份-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
  const blob = new Blob([JSON.stringify({ app: 'saved-posts', v: 1, exported: d.toISOString(), marks }, null, 1)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function importMarks(e) {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.marks || typeof d.marks !== 'object') throw new Error();
    let n = 0;
    for (const [url, m] of Object.entries(d.marks)) {
      if (!m || !['want', 'been'].includes(m.s)) continue;
      if (!marks[url] || (m.t || 0) > (marks[url].t || 0)) { marks[url] = m; n++; }
    }
    save(MARK_KEY, marks); updateCounts(); renderSettings(); toast(`已匯入 ${n} 筆`);
  } catch { toast('這個檔案不是收藏清單的備份'); }
}

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

start();
