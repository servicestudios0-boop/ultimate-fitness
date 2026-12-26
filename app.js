const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('it-IT');
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const asDate = k => new Date(k + 'T12:00:00');
const niceDate = k => asDate(k).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const color = m => MUSCLES[m] || '#c8ff00';
const PALETTE = ['#c8ff00', '#ff5a1f', '#2f6bff', '#ff2e7e', '#19d3a2', '#ffc400'];
const LABELS = { reps: ['kg', 'Ripetizioni'], time: ['kg extra', 'Secondi'], cardio: ['Minuti', 'Km'] };

let ui = { view: 'home', program: null, session: null, exercise: null, q: '', muscle: '' };
try { Object.assign(ui, JSON.parse(localStorage.getItem(KEY + '-ui')) || {}); } catch (e) {}

// ---------- dati derivati ----------
const exercises = () => Store.all('custom').concat(LIBRARY);
const programs = () => Store.all('programs').sort((a, b) => a.created - b.created);
const sessions = () => Store.all('sessions').sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
const activeProgram = () => {
  const p = Store.get('prefs', 'main');
  return (p && Store.get('programs', p.active)) || programs()[0];
};
// "a" e "b" sono le due caselle di una serie (vedi LABELS)
const filled = s => s.done || (s.a !== '' && s.a != null) || (s.b !== '' && s.b != null);
function lastEntry(exId, before) {
  for (const s of sessions()) {
    if (s.id === before) continue;
    const e = s.entries.find(x => x.exId === exId && x.sets.some(t => t.done));
    if (e) return { session: s, entry: e };
  }
  return null;
}
function describe(e) {
  return e.sets.filter(s => s.done).map(s => {
    if (e.kind === 'cardio') return fmt(num(s.a)) + "'" + (num(s.b) ? ' / ' + fmt(num(s.b)) + ' km' : '');
    if (e.kind === 'time') return fmt(num(s.b)) + 's' + (num(s.a) ? ' +' + fmt(num(s.a)) + 'kg' : '');
    return (num(s.a) ? fmt(num(s.a)) + 'kg' : 'c.l.') + '×' + fmt(num(s.b));
  }).join(' · ');
}
const volume = s => s.entries.reduce((t, e) => t + (e.kind === 'reps' ? e.sets.reduce((x, r) => x + (r.done ? num(r.a) * num(r.b) : 0), 0) : 0), 0);
const doneSets = s => s.entries.reduce((t, e) => t + e.sets.filter(r => r.done).length, 0);
const allSets = s => s.entries.reduce((t, e) => t + e.sets.length, 0);

// ---------- azioni sui dati ----------
function buildEntry(item) {
  const last = lastEntry(item.exId);
  const prev = last ? last.entry.sets.filter(s => s.done) : [];
  const count = Math.max(1, Math.round(num(item.sets)) || prev.length || 3);
  const sets = [];
  for (let i = 0; i < count; i++) {
    const p = prev[i] || prev[prev.length - 1];
    const a = p ? p.a : item.kind === 'cardio' ? item.reps : item.weight;
    // Un obiettivo scritto a parole ("Cedimento", "12/15") non va nella casella dei numeri
    const b = p ? p.b : item.kind === 'cardio' || !/^\d+([.,]\d+)?$/.test(String(item.reps).trim()) ? '' : item.reps;
    sets.push({ a: a || '', b: b || '', done: false });
  }
  const target = item.kind === 'cardio' || !item.reps ? '' : count + ' × ' + item.reps + (item.kind === 'time' ? ' s' : '');
  return { id: uid(), exId: item.exId, name: item.name, muscle: item.muscle, kind: item.kind, rest: item.rest, note: item.note || '', target, sets };
}
function startSession(programId, dayId) {
  const p = Store.get('programs', programId);
  const d = p && p.days.find(x => x.id === dayId);
  const s = {
    id: uid(), created: Date.now(), date: dayKey(), done: false,
    programId: p ? p.id : null, dayId: d ? d.id : null,
    title: d ? d.name : 'Allenamento libero', programName: p ? p.name : '',
    entries: d ? d.items.map(buildEntry) : []
  };
  Store.put('sessions', s);
  go('session', { session: s.id });
}
const newItem = ex => ({ id: uid(), exId: ex.id, name: ex.name, muscle: ex.muscle, kind: ex.kind, sets: ex.kind === 'cardio' ? '1' : '3', reps: ex.kind === 'cardio' ? '20' : ex.kind === 'time' ? '30' : '10', weight: '', rest: ex.kind === 'cardio' ? '' : '90' });

// ---------- viste ----------
function week() {
  const now = new Date(), monday = new Date(now);
  monday.setDate(now.getDate() - (now.getDay() + 6) % 7);
  const trained = new Set(sessions().filter(s => doneSets(s)).map(s => s.date));
  let out = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const k = dayKey(d);
    out += `<div class="${trained.has(k) ? 'on' : ''} ${k === dayKey() ? 'today' : ''}">${'LMMGVSD'[i]}<b>${d.getDate()}</b></div>`;
  }
  return `<div class="week" aria-label="Questa settimana">${out}</div>`;
}
const sessionCard = s => `<button class="card tap" style="--c:${s.done ? 'var(--volt)' : 'var(--fire)'}" data-act="open-session" data-id="${s.id}">
  <span class="grow"><span class="mute">${esc(niceDate(s.date))}${s.done ? '' : ' · in corso'}</span><h3>${esc(s.title)}</h3>
  <span class="mute">${plural(doneSets(s), 'serie', 'serie')}${volume(s) ? ' · ' + fmt(volume(s)) + ' kg totali' : ''}</span></span><span class="go">›</span></button>`;

const views = {
  home() {
    const open = sessions().find(s => !s.done);
    const p = activeProgram();
    const hero = open
      ? `<h1>Sei in campo</h1><p>${esc(open.title)} · ${doneSets(open)}/${allSets(open)} serie</p><button data-act="open-session" data-id="${open.id}">Riprendi allenamento</button>`
      : p ? `<h1>Oggi si spinge</h1><p>Scegli il giorno della scheda e parti.</p>`
      : `<h1>Il tuo spazio</h1><p>Crea la tua prima scheda: giorni, esercizi e pesi li decidi tu.</p><button data-act="new-program">Crea scheda</button>`;
    const days = p ? `<h2>${esc(p.name)}</h2>` + (p.days.map((d, i) => `
      <button class="card tap" style="--c:${p.color}" data-act="start" data-p="${p.id}" data-d="${d.id}">
      <span class="grow"><h3>${esc(d.name)}</h3><span class="mute">${plural(d.items.length, 'esercizio', 'esercizi')}${d.items.length ? ' · ' + [...new Set(d.items.map(x => x.muscle))].map(esc).join(', ') : ''}</span></span>
      <span class="go">VIA ›</span></button>`).join('') || '<p class="mute">Questa scheda non ha ancora giorni.</p>') : '';
    return `<div class="hero">${hero}</div>${week()}${days}
      <button class="ghost wide" data-act="start">Allenamento libero</button>`;
  },

  programs() {
    const act = activeProgram();
    return `<h1>Le tue schede</h1>${programs().map(p => `
      <button class="card tap" style="--c:${p.color}" data-act="open-program" data-id="${p.id}">
      <span class="grow">${act && act.id === p.id ? '<span class="tag">In uso</span>' : ''}<h3>${esc(p.name)}</h3><span class="mute">${plural(p.days.length, 'giorno', 'giorni')} · ${plural(p.days.reduce((t, d) => t + d.items.length, 0), 'esercizio', 'esercizi')}</span></span><span class="go">›</span></button>`).join('') || '<p class="mute">Nessuna scheda. Creane una per iniziare.</p>'}
      <button class="primary wide" data-act="new-program">Nuova scheda</button>`;
  },

  program() {
    const p = Store.get('programs', ui.program);
    if (!p) return views.programs();
    const act = activeProgram();
    const d = p.days.find(x => x.id === ui.day) || p.days[0];
    const di = p.days.indexOf(d);
    return `<div class="bar"><button class="ghost small" data-act="back">‹</button><h2 class="grow" style="color:${p.color}">${esc(p.name)}</h2>${act && act.id === p.id ? '<span class="tag">In uso</span>' : '<button class="primary small" data-act="use-program">Usa</button>'}</div>
    <div class="tools"><button class="ghost small" data-act="edit-program">Modifica</button><button class="ghost small" data-act="copy-program">Duplica</button><button class="danger small" data-act="del-program">Elimina</button></div>
    <div class="chips">${p.days.map(x => `<button style="--c:${p.color}" data-act="day" data-d="${x.id}" aria-pressed="${x === d}">${esc(x.name)}</button>`).join('')}<button data-act="add-day" aria-label="Aggiungi giorno">+</button></div>
    ${!d ? '<p class="mute">Aggiungi il primo giorno con +.</p>' : `
      ${d.items.map((x, i) => {
        const open = ui.open === x.id;
        const sum = x.kind === 'cardio' ? (x.reps || '–') + ' min' : (x.sets || '–') + ' × ' + (x.reps || '–') + (x.kind === 'time' ? ' s' : '') + (x.weight ? ' · ' + x.weight + ' kg' : '');
        return `<div class="card fold" style="--c:${color(x.muscle)}">
        <button class="toggle" data-act="open" data-id="${x.id}" aria-expanded="${open}"><span class="grow"><h3>${esc(x.name)}</h3></span><span class="mute">${esc(sum)}</span></button>
        ${open ? `<div class="fields">${(x.kind === 'cardio' ? [['reps', 'Minuti']] : [['sets', 'Serie'], ['reps', x.kind === 'time' ? 'Secondi' : 'Rip.'], ['weight', 'Kg'], ['rest', 'Rec. s']]).map(([f, l]) =>
          `<div><label for="f-${x.id}-${f}">${l}</label><input id="f-${x.id}-${f}" inputmode="${f === 'reps' ? 'text' : 'decimal'}" value="${esc(x[f])}" data-item="${x.id}" data-d="${d.id}" data-f="${f}"></div>`).join('')}</div>
        <div class="tools">${i ? `<button class="ghost small" data-act="move-item" data-d="${d.id}" data-i="${x.id}">↑ Sposta su</button>` : ''}<button class="ghost small" data-act="del-item" data-d="${d.id}" data-i="${x.id}">Togli</button></div>` : ''}
      </div>`;
      }).join('')}
      <div class="row" style="margin-top:10px"><button class="grow" data-act="add-ex" data-d="${d.id}">+ Esercizio</button><button class="primary grow" data-act="start" data-p="${p.id}" data-d="${d.id}">Allenati</button></div>
      <div class="tools"><button class="ghost small" data-act="rename-day" data-d="${d.id}">Rinomina giorno</button>${di ? `<button class="ghost small" data-act="move-day" data-d="${d.id}">← Sposta</button>` : ''}<button class="ghost small" data-act="del-day" data-d="${d.id}">Elimina giorno</button></div>`}`;
  },

  session() {
    const s = Store.get('sessions', ui.session);
    if (!s) return views.home();
    const total = allSets(s), done = doneSets(s);
    const e = s.entries.find(x => x.id === ui.open) || s.entries.find(x => x.sets.some(r => !r.done)) || s.entries[0];
    const at = s.entries.indexOf(e);
    let card = '<p class="mute">Aggiungi il primo esercizio.</p>';
    if (e) {
      const last = lastEntry(e.exId, s.id);
      const [la, lb] = LABELS[e.kind];
      card = `<div class="card" style="--c:${color(e.muscle)}">
        <h3>${esc(e.name)}</h3><span class="mute">${esc(e.muscle)}${e.target ? ' · Obiettivo ' + esc(e.target) : ''}${e.note ? ' · ' + esc(e.note) : ''}</span>
        <p class="mute">${last ? 'Ultima volta: ' + esc(describe(last.entry)) : 'Prima volta: segna il tuo punto di partenza.'}</p>
        <div class="sets"><div class="set head"><span></span><span>${la}</span><span>${lb}</span><span>Fatta</span><span></span></div>
        ${e.sets.map((r, i) => `<div class="set ${r.done ? 'done' : ''}"><span class="n">${i + 1}</span>
          ${['a', 'b'].map((f, j) => `<input id="r-${e.id}-${i}-${f}" inputmode="decimal" value="${esc(r[f])}" aria-label="${[la, lb][j]} serie ${i + 1}" data-e="${e.id}" data-s="${i}" data-f="${f}">`).join('')}
          <button class="check" data-act="toggle" data-e="${e.id}" data-s="${i}" aria-pressed="${r.done}" aria-label="Serie ${i + 1} fatta">✓</button>
          <button class="x" data-act="del-set" data-e="${e.id}" data-s="${i}" aria-label="Elimina serie ${i + 1}">✕</button></div>`).join('')}</div>
        <div class="tools"><button class="ghost small" data-act="add-set" data-e="${e.id}">+ Serie</button><button class="ghost small" data-act="del-entry" data-e="${e.id}">Togli esercizio</button></div></div>`;
    }
    return `<div class="bar"><button class="ghost small" data-act="back">‹</button><h2 class="grow">${esc(s.title)}</h2><input type="date" id="s-date" aria-label="Data" value="${s.date}"></div>
    <div class="row"><div class="progress grow"><i style="width:${total ? done / total * 100 : 0}%"></i></div><span class="mute">${done}/${total} serie</span></div>
    <div class="steps">${s.entries.map((x, i) => {
      const full = x.sets.length && x.sets.every(r => r.done);
      return `<button class="${full ? 'full' : ''}" style="--c:${color(x.muscle)}" data-act="open" data-id="${x.id}" aria-pressed="${x === e}" aria-label="${esc(x.name)}${full ? ', fatto' : ''}">${full ? '✓' : i + 1}</button>`;
    }).join('')}<button data-act="add-ex" aria-label="Aggiungi esercizio">+</button></div>
    ${card}
    <div class="row">${at > 0 ? `<button data-act="open" data-id="${s.entries[at - 1].id}">‹ Prima</button>` : ''}${at >= 0 && at < s.entries.length - 1 ? `<button class="grow" data-act="open" data-id="${s.entries[at + 1].id}">Prossimo ›</button>` : '<span class="grow"></span>'}${s.done ? '' : '<button class="primary" data-act="finish">Fine</button>'}</div>
    <div class="tools"><button class="ghost small" data-act="del-session">Elimina allenamento</button></div>`;
  },

  library() {
    return `<h1>Tutti gli esercizi</h1>${filters()}<div id="lib-list">${libList()}</div>`;
  },

  history() {
    const all = sessions().filter(s => doneSets(s));
    const month = dayKey().slice(0, 7);
    const mine = all.filter(s => s.date.startsWith(month));
    const seen = new Map();
    all.forEach(s => s.entries.forEach(e => { if (e.sets.some(r => r.done) && !seen.has(e.exId)) seen.set(e.exId, e); }));
    const tabs = `<h1>I tuoi numeri</h1><div class="chips two"><button data-act="tab" data-t="progress" aria-pressed="${ui.tab !== 'diary'}">Progressi</button><button data-act="tab" data-t="diary" aria-pressed="${ui.tab === 'diary'}">Diario</button></div>`;
    if (ui.tab === 'diary') return tabs + (sessions().map(sessionCard).join('') || '<p class="mute">Qui compariranno i tuoi allenamenti, giorno per giorno.</p>') + (window.STANDALONE ? backupBox() : '');
    return tabs + `<div class="stats"><div><b>${mine.length}</b><span>allenamenti</span></div><div><b>${mine.reduce((t, s) => t + doneSets(s), 0)}</b><span>serie</span></div><div><b>${fmt(mine.reduce((t, s) => t + volume(s), 0) / 1000)}</b><span>tonnellate</span></div></div>
    ${seen.size ? `<select id="h-ex" aria-label="Esercizio" style="margin-top:10px">${[...seen.values()].map(e => `<option value="${esc(e.exId)}" ${e.exId === ui.exercise ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>${chart(seen.get(ui.exercise) || seen.values().next().value)}` : ''}`;
  }
};

function chart(ref) {
  const rows = sessions().slice().reverse().map(s => {
    const sets = s.entries.filter(e => e.exId === ref.exId).flatMap(e => e.sets).filter(r => r.done);
    return sets.length ? { date: s.date, sets } : null;
  }).filter(Boolean);
  // La misura principale (kg, secondi, minuti); "extra" spareggia: a parità di kg contano le ripetizioni
  const noWeight = ref.kind === 'reps' && !rows.some(r => r.sets.some(x => num(x.a)));
  const main = ref.kind === 'time' || noWeight ? 'b' : 'a';
  const other = main === 'a' ? 'b' : 'a';
  const unit = ref.kind === 'cardio' ? 'min' : ref.kind === 'time' ? 's' : noWeight ? 'rip.' : 'kg';
  const extraUnit = ref.kind === 'reps' && !noWeight ? 'rip.' : '';
  const pts = rows.map(r => {
    const best = r.sets.slice().sort((p, q) => num(q[main]) - num(p[main]) || num(q[other]) - num(p[other]))[0];
    return { date: r.date, v: num(best[main]), x: extraUnit ? num(best[other]) : 0 };
  });
  const compare = (now, before) => {
    const dv = now.v - before.v, dx = now.x - before.x;
    const d = dv || dx;
    return { dir: d > 0 ? 'up' : d < 0 ? 'down' : 'same', text: d ? (d > 0 ? '▲ +' : '▼ −') + fmt(Math.abs(d)) + ' ' + (dv ? unit : extraUnit) : '= uguale' };
  };
  const first = pts[0], last = pts[pts.length - 1], total = compare(last, first);
  const show = v => fmt(v.v) + ' ' + unit + (extraUnit ? ' × ' + fmt(v.x) : '');
  const verdict = pts.length < 2 ? 'Primo allenamento' : { up: 'Sei migliorato', down: 'Sei sceso', same: 'Sei stabile' }[total.dir];
  const max = Math.max(...pts.map(p => p.v)) || 1;
  const recent = pts.slice(-4);
  const offset = pts.length - recent.length;
  return `<div class="verdict ${pts.length < 2 ? 'same' : total.dir}"><h2>${verdict}</h2>
    ${pts.length < 2 ? `<p>Hai fatto ${show(first)}${unit === 'rip.' ? '' : '.'} Dal prossimo allenamento vedi il confronto.</p>`
      : `<p>${esc(niceDate(first.date))}: <b>${show(first)}</b><br>${esc(niceDate(last.date))}: <b>${show(last)}</b></p><p class="delta">${total.text}</p>`}</div>
    
    <ol class="bars">${recent.map((p, i) => {
      const prev = pts[offset + i - 1];
      const c = prev ? compare(p, prev) : { dir: 'same', text: 'inizio' };
      return `<li class="${c.dir}"><span>${esc(asDate(p.date).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }))}</span><b>${show(p)}</b><em>${c.text}</em><div><i style="width:${p.v / max * 100}%"></i></div></li>`;
    }).join('')}</ol>`;
}

// ---------- backup (solo nell'app a sé) ----------
const backupBox = () => `<h2>Backup</h2><p class="mute">I dati stanno solo su questo telefono. Salva ogni tanto una copia.</p>
  <button class="primary wide" data-act="export">Salva una copia</button><button class="ghost wide" data-act="import">Carica da file</button>
  <input type="file" id="import-file" accept=".json,application/json" hidden><p id="backup-msg" class="mute" role="status"></p>`;
const say = text => { const el = $('#backup-msg'); if (el) el.textContent = text; };
async function exportBackup() {
  const copy = { app: 'ultimate-fitness', version: 1 };
  COLS.forEach(c => { copy[c] = Store.all(c); });
  const file = new File([JSON.stringify(copy)], 'ultimate-fitness-' + dayKey() + '.json', { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file); link.download = file.name; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
  } catch (e) { if (e.name !== 'AbortError') say('Copia non riuscita, riprova.'); }
}
// Un file caricato finisce nella pagina: si accettano solo dati con la forma giusta
function valid(col, o) {
  const id = v => /^[\w-]+$/.test(v);
  const item = x => id(x.id) && id(x.exId) && LABELS[x.kind] && typeof x.name === 'string';
  if (!o || !id(o.id)) return false;
  if (col === 'programs') return PALETTE.includes(o.color) && typeof o.name === 'string' && o.days.every(d => id(d.id) && d.items.every(item));
  if (col === 'sessions') return /^\d{4}-\d\d-\d\d$/.test(o.date) && o.entries.every(e => item(e) && e.sets.every(s => typeof s === 'object'));
  if (col === 'custom') return item(Object.assign({ exId: o.id }, o)) && typeof o.muscle === 'string';
  return id(o.active);
}
async function importBackup(file) {
  try {
    const copy = JSON.parse(await file.text());
    if (copy.app !== 'ultimate-fitness') throw new Error('altro file');
    const found = COLS.flatMap(c => (copy[c] || []).map(o => [c, o]));
    if (!found.every(([c, o]) => valid(c, o))) throw new Error('dati non validi');
    found.forEach(([c, o]) => Store.put(c, o));
    render(); say('Caricato: schede e allenamenti sono al loro posto.');
  } catch (e) { say('Questo file non è un backup di Ultimate Fitness.'); }
}

// ---------- libreria e selettore ----------
const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function matches() {
  const words = norm(ui.q).split(/\s+/).filter(Boolean);
  return exercises().filter(e => (!ui.muscle || e.muscle === ui.muscle) && words.every(w => norm(e.name + ' ' + e.muscle + ' ' + e.gear).includes(w)));
}
const filters = () => `<label for="q">Cerca (es. curl, leg press, manubri)</label><input id="q" type="search" value="${esc(ui.q)}" autocomplete="off">
  <div class="chips"><button data-act="muscle" data-m="" aria-pressed="${!ui.muscle}">Tutti</button>${Object.keys(MUSCLES).map(m => `<button style="--c:${color(m)}" data-act="muscle" data-m="${m}" aria-pressed="${ui.muscle === m}">${m}</button>`).join('')}</div>`;
function libList(picked) {
  const list = matches();
  return `<p class="mute">${plural(list.length, 'esercizio', 'esercizi')}</p>` + list.map(e => picked
    ? `<button class="ex" style="--c:${color(e.muscle)}" data-act="pick" data-id="${esc(e.id)}" aria-pressed="${picked.has(e.id)}"><span class="grow">${esc(e.name)}<small>${esc(e.muscle)} · ${esc(e.gear)}</small></span></button>`
    : `<div class="ex card" style="--c:${color(e.muscle)};margin-bottom:6px;padding:10px 12px"><span class="grow">${esc(e.name)}<small>${esc(e.muscle)} · ${esc(e.gear)}</small></span>${e.mine ? `<button class="icon ghost" data-act="del-custom" data-id="${e.id}" aria-label="Elimina esercizio">✕</button>` : ''}</div>`
  ).join('') + `<button class="ghost wide" data-act="new-custom">+ Crea un esercizio tuo</button>`;
}
function refreshList() {
  const box = picker ? $('#pick-list') : $('#lib-list');
  if (box) box.innerHTML = libList(picker && picker.picked);
}

// ---------- finestre ----------
let picker = null, confirmFn = null, formFn = null, formColor = null;
function sheet(html) { $('#sheet').innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; $('#sheet').hidden = false; }
function closeSheet() {
  const wasPicker = picker;
  $('#sheet').hidden = true; $('#sheet').innerHTML = ''; picker = confirmFn = formFn = null;
  if (wasPicker) { ui.q = ''; ui.muscle = ''; render(); }
}
function ask(title, text, label, fn) {
  confirmFn = fn;
  sheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p><button class="danger wide" data-act="confirm">${esc(label)}</button><button class="wide" data-act="close">Annulla</button>`);
}
function nameForm(title, value, fn, withColor) {
  formFn = fn; formColor = withColor || null;
  sheet(`<h2>${esc(title)}</h2><form id="form"><label for="name">Nome</label><input id="name" maxlength="60" value="${esc(value)}" autocomplete="off">
    ${withColor ? `<p class="mute">Colore</p><div class="row wrap">${PALETTE.map((c, i) => `<button type="button" class="swatch" style="--c:${c}" data-act="swatch" data-c="${c}" aria-pressed="${c === withColor}" aria-label="Colore ${i + 1}"></button>`).join('')}</div>` : ''}
    <button class="primary wide">Salva</button><button type="button" class="wide" data-act="close">Annulla</button></form>`);
  $('#name').focus();
}
function openPicker(onDone) {
  picker = { picked: new Set(), onDone };
  ui.q = ''; ui.muscle = '';
  drawPicker();
}
function drawPicker() {
  sheet(`<h2>Aggiungi esercizi</h2>${filters()}<div class="scroll" id="pick-list">${libList(picker.picked)}</div>
    <div class="row" style="margin-top:8px"><button data-act="close">Annulla</button><button class="primary grow" id="pick-ok" data-act="pick-ok">Aggiungi (${picker.picked.size})</button></div>`);
}
function customForm() {
  const back = picker;
  sheet(`<h2>Nuovo esercizio</h2><form id="custom"><label for="c-name">Nome</label><input id="c-name" maxlength="60" value="${esc(ui.q)}">
    <p></p><label for="c-muscle">Muscolo</label><select id="c-muscle">${Object.keys(MUSCLES).map(m => `<option ${m === ui.muscle ? 'selected' : ''}>${m}</option>`).join('')}</select>
    <p></p><label for="c-kind">Cosa registri</label><select id="c-kind"><option value="reps">Peso e ripetizioni</option><option value="time">Tempo</option><option value="cardio">Cardio (minuti e km)</option></select>
    <button class="primary wide">Crea</button><button type="button" class="wide" data-act="close">Annulla</button></form>`);
  $('#custom').addEventListener('submit', ev => {
    ev.preventDefault();
    const name = $('#c-name').value.trim();
    if (!name) return $('#c-name').focus();
    const ex = { id: 'mio-' + uid(), name, muscle: $('#c-muscle').value, gear: 'Creato da te', kind: $('#c-kind').value, mine: true };
    Store.put('custom', ex);
    ui.q = ''; ui.muscle = '';
    if (back) { picker = back; picker.picked.add(ex.id); drawPicker(); }
    else { closeSheet(); render(); }
  });
}

// ---------- timer recupero ----------
let restEnd = 0, restTick = null;
function rest(seconds) {
  if (!seconds) return;
  restEnd = Date.now() + seconds * 1000;
  clearInterval(restTick); restTick = setInterval(tick, 250); tick();
}
function tick() {
  const left = Math.ceil((restEnd - Date.now()) / 1000);
  if (left <= 0) { stopRest(); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); return; }
  $('#timer').hidden = false;
  $('#timer-left').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
}
function stopRest() { clearInterval(restTick); $('#timer').hidden = true; }

// ---------- navigazione ----------
const TABS = [['home', 'Oggi'], ['programs', 'Schede'], ['library', 'Esercizi'], ['history', 'Progressi']];
function saveUi() { try { localStorage.setItem(KEY + '-ui', JSON.stringify(ui)); } catch (e) {} }
function render() {
  const tab = ui.view === 'program' ? 'programs' : ui.view === 'session' ? 'home' : ui.view;
  $('#app').innerHTML = `<header class="top"><span class="brand"><span class="stripes"><i></i><i></i><i></i></span>Ultimate Fitness</span><span id="sync">${esc(Store.status())}</span></header>` + views[ui.view]();
  $('#nav').innerHTML = TABS.map(([v, l]) => `<button data-act="nav" data-v="${v}" ${v === tab ? 'aria-current="page"' : ''}>${l}</button>`).join('');
  saveUi();
}
// La cronologia del telefono segue le schermate, così lo scorrimento dal bordo torna indietro
const PARENT = { program: 'programs', session: 'home' };
const scrolls = [];
let depth = (history.state && history.state.depth) || 0;
const snapshot = () => ({ depth, view: ui.view, program: ui.program, session: ui.session });
function go(view, extra) {
  const push = PARENT[view] && view !== ui.view;
  scrolls[depth] = window.scrollY;
  Object.assign(ui, { view, q: '', muscle: '', open: undefined }, extra);
  if (push) { depth++; history.pushState(snapshot(), ''); }
  else history.replaceState(snapshot(), '');
  render(); window.scrollTo(0, 0);
}
function back() {
  if (depth > 0) history.back();
  else go(PARENT[ui.view] || 'home');
}
window.addEventListener('popstate', ev => {
  const s = ev.state || { depth: 0, view: 'home' };
  depth = s.depth;
  if (!$('#sheet').hidden) { picker = confirmFn = formFn = null; $('#sheet').hidden = true; $('#sheet').innerHTML = ''; }
  Object.assign(ui, { view: s.view, program: s.program, session: s.session, q: '', muscle: '', open: undefined });
  render(); window.scrollTo(0, scrolls[depth] || 0);
});

// ---------- eventi ----------
const prog = () => Store.get('programs', ui.program);
const sess = () => Store.get('sessions', ui.session);
const save = (col, obj) => { Store.put(col, obj); render(); };
const moveUp = (list, id) => { const i = list.findIndex(x => x.id === id); if (i > 0) list.splice(i - 1, 2, list[i], list[i - 1]); };

const actions = {
  nav: d => go(d.v),
  back,
  day: d => { ui.day = d.d; ui.open = undefined; render(); },
  open: (d, b) => { ui.open = b.getAttribute('aria-expanded') === 'true' ? '' : d.id; render(); },
  tab: d => { ui.tab = d.t; render(); },
  close: closeSheet,
  confirm: () => { const fn = confirmFn; closeSheet(); fn(); },
  swatch: (d, b) => { formColor = d.c; document.querySelectorAll('.swatch').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  'new-program': () => nameForm('Nuova scheda', '', name => {
    const p = { id: uid(), created: Date.now(), name, color: formColor, days: [{ id: uid(), name: 'Giorno A', items: [] }] };
    Store.put('programs', p);
    if (programs().length === 1) Store.put('prefs', { id: 'main', active: p.id });
    go('program', { program: p.id });
  }, PALETTE[programs().length % PALETTE.length]),
  'open-program': d => go('program', { program: d.id }),
  'edit-program': () => { const p = prog(); nameForm('Modifica scheda', p.name, name => save('programs', Object.assign(p, { name, color: formColor })), p.color); },
  'use-program': () => save('prefs', { id: 'main', active: ui.program }),
  'copy-program': () => {
    const c = JSON.parse(JSON.stringify(prog()));
    Object.assign(c, { id: uid(), created: Date.now(), name: c.name + ' (copia)' });
    c.days.forEach(d => { d.id = uid(); d.items.forEach(x => { x.id = uid(); }); });
    Store.put('programs', c); go('program', { program: c.id });
  },
  'del-program': () => ask('Eliminare la scheda?', `"${prog().name}" sparisce. Gli allenamenti già registrati restano nel diario.`, 'Elimina scheda', () => { Store.del('programs', ui.program); go('programs'); }),
  'add-day': () => nameForm('Nuovo giorno', 'Giorno ' + 'ABCDEFGHIJ'[prog().days.length % 10], name => { const p = prog(), day = { id: uid(), name, items: [] }; p.days.push(day); ui.day = day.id; save('programs', p); }),
  'rename-day': d => { const p = prog(), day = p.days.find(x => x.id === d.d); nameForm('Nome del giorno', day.name, name => { day.name = name; save('programs', p); }); },
  'move-day': d => { const p = prog(); moveUp(p.days, d.d); save('programs', p); },
  'del-day': d => ask('Eliminare il giorno?', 'Gli esercizi di questo giorno vengono tolti dalla scheda.', 'Elimina giorno', () => { const p = prog(); p.days = p.days.filter(x => x.id !== d.d); save('programs', p); }),
  'move-item': d => { const p = prog(); moveUp(p.days.find(x => x.id === d.d).items, d.i); save('programs', p); },
  'del-item': d => { const p = prog(), day = p.days.find(x => x.id === d.d); day.items = day.items.filter(x => x.id !== d.i); save('programs', p); },
  'add-ex': d => openPicker(list => {
    if (ui.view === 'program') { const p = prog(); p.days.find(x => x.id === d.d).items.push(...list.map(newItem)); Store.put('programs', p); }
    else { const s = sess(); const added = list.map(e => buildEntry(newItem(e))); s.entries.push(...added); if (added[0]) ui.open = added[0].id; Store.put('sessions', s); }
  }),
  muscle: d => {
    ui.muscle = d.m;
    document.querySelectorAll('.chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === d.m));
    refreshList();
  },
  pick: (d, b) => {
    const set = picker.picked;
    set.has(d.id) ? set.delete(d.id) : set.add(d.id);
    b.setAttribute('aria-pressed', set.has(d.id));
    $('#pick-ok').textContent = `Aggiungi (${set.size})`;
  },
  'pick-ok': () => {
    const all = exercises();
    picker.onDone([...picker.picked].map(id => all.find(e => e.id === id)).filter(Boolean));
    closeSheet();
  },
  'new-custom': customForm,
  'del-custom': d => ask('Eliminare l\'esercizio?', 'Resta nelle schede e nel diario dove lo hai già usato.', 'Elimina esercizio', () => { Store.del('custom', d.id); render(); }),
  start: d => {
    const open = sessions().find(s => !s.done);
    if (!open) return startSession(d.p, d.d);
    // Un solo allenamento aperto alla volta: prima si riprende quello
    confirmFn = () => startSession(d.p, d.d);
    sheet(`<h2>Allenamento in corso</h2><p>Hai ancora aperto "${esc(open.title)}".</p><button class="primary wide" data-act="resume" data-id="${open.id}">Riprendi quello</button><button class="wide" data-act="confirm">Iniziane uno nuovo</button><button class="ghost wide" data-act="close">Annulla</button>`);
  },
  resume: d => { closeSheet(); go('session', { session: d.id }); },
  'open-session': d => go('session', { session: d.id }),
  toggle: d => {
    const s = sess(), e = s.entries.find(x => x.id === d.e), r = e.sets[+d.s];
    r.done = !r.done;
    // finito l'esercizio si apre il successivo
    ui.open = r.done && e.sets.every(x => x.done) ? undefined : e.id;
    // Il peso appena usato passa alle serie successive ancora vuote
    if (r.done) e.sets.slice(+d.s + 1).forEach(n => { if (!n.done && (n.a === '' || n.a == null)) n.a = r.a; });
    save('sessions', s);
    if (r.done && !s.done && s.date === dayKey()) rest(num(e.rest));
  },
  'add-set': d => { const s = sess(), e = s.entries.find(x => x.id === d.e), l = e.sets[e.sets.length - 1] || { a: '', b: '' }; e.sets.push({ a: l.a, b: l.b, done: false }); save('sessions', s); },
  'del-set': d => { const s = sess(); s.entries.find(x => x.id === d.e).sets.splice(+d.s, 1); save('sessions', s); },
  'del-entry': d => {
    const s = sess(), e = s.entries.find(x => x.id === d.e);
    const remove = () => { s.entries = s.entries.filter(x => x.id !== d.e); save('sessions', s); };
    e.sets.some(r => r.done) ? ask('Togliere l\'esercizio?', 'Perdi le serie già segnate per ' + e.name + '.', 'Togli esercizio', remove) : remove();
  },
  finish: () => {
    const s = sess();
    const close = () => {
      // Restano solo le serie spuntate
      s.entries.forEach(e => { e.sets = e.sets.filter(r => r.done); });
      s.entries = s.entries.filter(e => e.sets.length);
      s.done = true; Store.put('sessions', s); stopRest(); go('history');
    };
    if (!doneSets(s)) return ask('Nessuna serie spuntata', 'Spunta con ✓ le serie fatte. Se esci ora, questo allenamento viene eliminato.', 'Elimina allenamento', () => { Store.del('sessions', s.id); go('home'); });
    if (doneSets(s) < allSets(s)) return ask('Chiudere l\'allenamento?', `Le ${allSets(s) - doneSets(s)} serie senza ✓ non vengono salvate.`, 'Chiudi allenamento', close);
    close();
  },
  'del-session': () => ask('Eliminare l\'allenamento?', 'Serie e pesi di questa giornata vengono cancellati.', 'Elimina allenamento', () => { Store.del('sessions', ui.session); stopRest(); go('history'); }),
  'timer-add': () => { restEnd += 15000; tick(); },
  'timer-stop': stopRest,
  'export': exportBackup,
  'import': () => $('#import-file').click()
};

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]');
  if (b) actions[b.dataset.act](b.dataset, b);
  else if (ev.target.id === 'sheet') closeSheet();
});
// Le caselle salvano mentre scrivi, senza ridisegnare la pagina
document.addEventListener('input', ev => {
  const t = ev.target, d = t.dataset;
  if (t.id === 'q') { ui.q = t.value; refreshList(); }
  else if (d.item) {
    const p = prog(), x = p.days.find(y => y.id === d.d).items.find(y => y.id === d.item);
    x[d.f] = t.value; Store.put('programs', p);
  } else if (d.s != null && d.e) {
    const s = sess(); s.entries.find(x => x.id === d.e).sets[+d.s][d.f] = t.value; Store.put('sessions', s);
  }
});
document.addEventListener('change', ev => {
  if (ev.target.id === 's-date' && ev.target.value) { const s = sess(); s.date = ev.target.value; save('sessions', s); }
  if (ev.target.id === 'import-file' && ev.target.files[0]) importBackup(ev.target.files[0]);
  if (ev.target.id === 'h-ex') { ui.exercise = ev.target.value; render(); }
});
document.addEventListener('submit', ev => {
  if (ev.target.id !== 'form') return;
  ev.preventDefault();
  const name = $('#name').value.trim();
  if (!name) return $('#name').focus();
  const fn = formFn; fn(name); closeSheet();
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

if (!views[ui.view]) ui.view = 'home';
ui.q = ''; ui.muscle = '';
history.scrollRestoration = 'manual';
// Riaprendo su una scheda o un allenamento, sotto ci deve essere la schermata da cui si arriva
if (PARENT[ui.view] && !depth) {
  const open = ui.view;
  ui.view = PARENT[open]; history.replaceState(snapshot(), '');
  ui.view = open; depth = 1; history.pushState(snapshot(), '');
} else history.replaceState(snapshot(), '');
render();
Store.start(
  // Dati arrivati da un altro dispositivo: non ridisegnare mentre si scrive
  () => { const a = document.activeElement; if (!(a && /INPUT|SELECT/.test(a.tagName)) && $('#sheet').hidden) render(); },
  () => { const el = $('#sync'); if (el) el.textContent = Store.status(); }
);
