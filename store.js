// Dati: prima sul telefono (localStorage), poi copiati nel database privato dell'utente, se c'è.
// La simulazione usa una memoria separata (window.DEMO_KEY)
const KEY = window.DEMO_KEY || 'ultimate-fitness-v1';
const COLS = ['programs', 'sessions', 'custom', 'prefs'];

const Store = (() => {
  let data = { programs: {}, sessions: {}, custom: {}, prefs: {}, pending: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) data = Object.assign(data, saved);
  } catch (e) { /* memoria non disponibile: si lavora in RAM */ }

  let root = null, localOk = true, syncError = '', flushing = false, timer = null, stamp = 0;
  let onChange = () => {}, onStatus = () => {};

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); localOk = true; }
    catch (e) { localOk = false; }
  }
  function mark(col, id, op) {
    data.pending[col + '/' + id] = { op, n: Date.now() + '-' + (++stamp) };
    persist(); schedule(); onStatus();
  }
  function schedule(ms = 1200) { clearTimeout(timer); timer = setTimeout(flush, ms); }

  async function flush() {
    if (!root || flushing) return;
    flushing = true;
    try {
      for (const [key, job] of Object.entries(data.pending)) {
        const [col, id] = key.split('/');
        const ref = root.collection(col).doc(id);
        if (job.op === 'del') await ref.delete();
        else if (data[col][id]) await ref.set(JSON.parse(JSON.stringify(data[col][id])));
        if (data.pending[key] && data.pending[key].n === job.n) delete data.pending[key];
        persist();
      }
      syncError = '';
    } catch (e) {
      syncError = e && e.code === 'quota_exceeded' ? 'Spazio online pieno' : 'Salvato sul telefono, riprovo';
      schedule(15000);
    }
    flushing = false;
    if (!syncError && Object.keys(data.pending).length) schedule(200);
    onStatus();
  }

  function merge(col, snap) {
    const remote = {};
    snap.docs.forEach(d => { remote[d.id] = JSON.parse(JSON.stringify(d.data())); });
    const local = data[col], next = {};
    for (const id in remote) if (!data.pending[col + '/' + id]) next[id] = remote[id];
    // Una lettura non confermata non può cancellare niente.
    for (const id in local) if (data.pending[col + '/' + id] || (snap.metadata.fromCache && !next[id])) next[id] = local[id];
    if (JSON.stringify(next) === JSON.stringify(local)) return;
    data[col] = next; persist(); onChange();
  }

  async function connect() {
    if (!window.claude || !window.claude.use) return;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const uid = user && await user.id();
      if (!db || !uid) return;
      root = db.doc('data/users/' + uid + '/app');
      COLS.forEach(col => root.collection(col).onSnapshot(
        s => merge(col, s),
        () => { syncError = 'Sincronizzazione ferma'; onStatus(); }
      ));
      schedule(300); onStatus();
    } catch (e) { syncError = 'Solo su questo telefono'; onStatus(); }
  }
  window.addEventListener('online', () => schedule(200));

  return {
    all: col => Object.values(data[col]),
    get: (col, id) => data[col][id],
    put(col, obj) { data[col][obj.id] = obj; mark(col, obj.id, 'set'); },
    del(col, id) { delete data[col][id]; mark(col, id, 'del'); },
    status() {
      if (!localOk && !root) return '⚠ Il telefono non sta salvando';
      if (syncError) return syncError;
      if (!root) return 'Salvato sul telefono';
      return Object.keys(data.pending).length ? 'Salvataggio…' : 'Sincronizzato';
    },
    start(change, status) { onChange = change; onStatus = status; connect(); }
  };
})();
