import { allClips, deleteClip } from './db.js';

const state = { topic: null, tech: null, clips: [], queues: {} };
const QUEUES = {
  'Craig Dennis': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/craig-queue.json', local: 'craig-queue.json', order: 'release' },
  '3070 8GB to 16GB VRAM Mod': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/skills-3070-vram-queue.json', local: 'skills-3070-vram-queue.json', order: 'order', skills: true },
  'Switch OLED No-Boot Troubleshooting': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/switch-oled-noboot-queue.json', local: 'switch-oled-noboot-queue.json', order: 'order', skills: true },
  'GPU Solutions': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/gpu-solutions-queue.json', local: 'gpu-solutions-queue.json', order: 'order' },
  'NorthridgeFix': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/northridgefix-queue.json', local: 'northridgefix-queue.json', order: 'order' },
  'Tech Cemetery': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/tech-cemetery-queue.json', local: 'tech-cemetery-queue.json', order: 'order' },
  'Electronics Repair School': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/electronics-repair-school-queue.json', local: 'electronics-repair-school-queue.json', order: 'order' },
  'VIK-on': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/vikon-queue.json', local: 'vikon-queue.json', order: 'order' },
  'The Mindful Machine': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/themindfulmachine-queue.json', local: 'themindfulmachine-queue.json', order: 'order' },
  'Emad Mostaque': { remote: 'https://raw.githubusercontent.com/azjhf-dev/sabr-ump-poc/main/docs/emad-mostaque-queue.json', local: 'emad-mostaque-queue.json', order: 'order' },
};

function todaySG() { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' }); }

async function loadQueue(cfg) {
  let j = null;
  try { j = await (await fetch(cfg.remote, { cache: 'no-store' })).json(); } catch (e) {}
  if (!j) { try { j = await (await fetch(cfg.local)).json(); } catch (e) {} }
  const today = todaySG();
  const items = ((j && j.items) || []).filter(i => i.release <= today);
  const sorted = cfg.order === 'order'
    ? items.sort((a, b) => (a.order || 0) - (b.order || 0))
    : items.sort((a, b) => b.release.localeCompare(a.release));
  return { items: sorted, note: (j && j.note) || null };
}

async function loadQueues() {
  const out = {};
  for (const [topic, cfg] of Object.entries(QUEUES)) out[topic] = await loadQueue(cfg);
  return out;
}


const $ = (sel) => document.querySelector(sel);

async function boot() {
  const cfg = await (await fetch('topics.json')).json();
  document.title = cfg.siteName + ' - Library';
  state.clips = await allClips();
  state.queues = await loadQueues();
  renderTopics(cfg);
  renderChips(cfg);
  renderGrid();
}

function countsByTopic() {
  const m = new Map();
  for (const c of state.clips) m.set(c.topic, (m.get(c.topic) || 0) + 1);
  return m;
}

function renderTopics(cfg) {
  const el = $('#topics');
  el.innerHTML = '';
  const counts = countsByTopic();
  const all = document.createElement('div');
  all.className = 'topic' + (state.topic === null ? ' active' : '');
  all.innerHTML = `<span>All</span><span class="count">${state.clips.length}</span>`;
  all.onclick = () => { state.topic = null; renderTopics(cfg); renderGrid(); };
  el.appendChild(all);
  const addHeader = (text) => {
    const h = document.createElement('h3');
    h.textContent = text;
    el.appendChild(h);
  };
  const addItem = (t) => {
    const d = document.createElement('div');
    d.className = 'topic' + (state.topic === t ? ' active' : '');
    const label = document.createElement('span');
    label.textContent = t;
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = state.queues[t] ? state.queues[t].items.length : counts.get(t) || 0;
    d.append(label, count);
    d.onclick = () => { state.topic = t; renderTopics(cfg); renderGrid(); };
    el.appendChild(d);
  };
  addHeader('Topics');
  for (const t of cfg.topics) addItem(t);
  for (const cat of (cfg.categories || [])) {
    addHeader(cat.name);
    for (const t of cat.topics) addItem(t);
  }
}

function renderChips(cfg) {
  const el = $('#techChips');
  el.innerHTML = '';
  const used = new Set();
  for (const c of state.clips) for (const t of (c.tags || [])) used.add(t);
  for (const t of cfg.technologies) {
    if (!used.has(t)) continue;
    const s = document.createElement('span');
    s.className = 'chip' + (state.tech === t ? ' active' : '');
    s.textContent = t;
    s.onclick = () => { state.tech = state.tech === t ? null : t; renderChips(cfg); renderGrid(); };
    el.appendChild(s);
  }
}

function renderQueue(grid, queue, cfg) {
  grid.classList.add('queue-grid');
  $('#empty').hidden = true;
  const items = queue.items || queue;
  if (queue.note) {
    const n = document.createElement('div');
    n.className = 'queue-note';
    n.textContent = queue.note;
    grid.appendChild(n);
  }
  const stars = n => '\u2605'.repeat(n) + '\u2606'.repeat(5 - n);
  const groups = new Map();
  for (const i of items) { if (!groups.has(i.group)) groups.set(i.group, []); groups.get(i.group).push(i); }
  for (const [g, items] of groups) {
    const h = document.createElement('h3'); h.textContent = g; h.style.cssText = 'grid-column:1/-1;margin:10px 0 0;color:var(--muted);';
    grid.appendChild(h);
    for (const i of items) {
      const card = document.createElement('div'); card.className = 'card';
      const box = document.createElement('div'); box.style.cssText = 'position:relative;aspect-ratio:16/9;background:#000;cursor:pointer;';
      const img = document.createElement('img'); img.loading = 'lazy'; img.src = 'https://i.ytimg.com/vi/' + i.vid + '/hqdefault.jpg'; img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
      box.appendChild(img);
      box.onclick = () => { box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + i.vid + '?autoplay=1" style="width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'; };
      const meta = document.createElement('div'); meta.className = 'meta';
      meta.innerHTML = '<p class="title"></p><div class="sub"><span class="src"></span><span class="rt"></span></div><div class="sub why"></div>';
      meta.querySelector('.title').textContent = i.title;
      meta.querySelector('.src').textContent = (cfg && cfg.skills)
        ? i.source + (i.level ? ' \u00b7 ' + i.level : '')
        : i.source + ' \u00b7 added ' + i.release;
      meta.querySelector('.rt').textContent = stars(i.stars);
      meta.querySelector('.why').textContent = i.why + (i.verify ? ' (Presenter unconfirmed.)' : '');
      if (i.also) {
        const dup = document.createElement('div');
        dup.className = 'sub also';
        dup.textContent = 'Also under ' + i.also;
        meta.appendChild(dup);
      }
      if (i.content) {
        const det = document.createElement('details'); det.className = 'transcript';
        const sum = document.createElement('summary'); sum.textContent = 'Abridged transcript';
        const p = document.createElement('p'); p.textContent = i.content;
        det.append(sum, p); meta.appendChild(det);
      }
      card.append(box, meta); grid.appendChild(card);
    }
  }
}

function renderGrid() {
  const grid = $('#grid');
  grid.classList.remove('queue-grid');
  grid.innerHTML = '';
  if (state.queues[state.topic]) return renderQueue(grid, state.queues[state.topic], QUEUES[state.topic]);
  const clips = state.clips
    .filter(c => state.topic === null || c.topic === state.topic)
    .filter(c => state.tech === null || (c.tags || []).includes(state.tech))
    .sort((a, b) => b.created - a.created);
  $('#empty').hidden = clips.length > 0;
  for (const c of clips) {
    const card = document.createElement('div');
    card.className = 'card';
    const url = URL.createObjectURL(c.blob);
    const v = document.createElement('video');
    v.src = url; v.controls = true; v.preload = 'metadata'; v.playsInline = true;
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML = `<p class="title"></p>
      <div class="sub"><span>${c.topic}</span><span>${Math.round(c.durationSec)}s</span></div>
      <div class="sub">${(c.tags || []).map(t => `<span class="badge">${t}</span>`).join(' ')}</div>`;
    meta.querySelector('.title').textContent = c.title;
    const actions = document.createElement('div');
    actions.className = 'actions';
    const a = document.createElement('a');
    a.className = 'secondary'; a.href = url; a.download = (c.title || 'short').replace(/[^\w\- ]+/g, '') + '.mp4';
    a.textContent = 'Download';
    a.style.cssText = 'background:var(--panel-2);border:1px solid var(--line);border-radius:10px;font-weight:600;font-size:12.5px;display:flex;align-items:center;justify-content:center;';
    const del = document.createElement('button');
    del.className = 'ghost'; del.textContent = 'Delete';
    del.onclick = async () => { if (confirm('Delete this short?')) { await deleteClip(c.id); state.clips = await allClips(); renderTopics(await (await fetch('topics.json')).json()); renderChips(await (await fetch('topics.json')).json()); renderGrid(); } };
    actions.append(a, del);
    card.append(v, meta, actions);
    grid.appendChild(card);
  }
}

boot();
