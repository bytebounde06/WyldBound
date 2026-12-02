// Shared helpers for the games: players, saved scores, and two-player sessions
// (against the computer, two people on one phone, or two phones with connect.js).
(function () {
  const API = '/games/api';   // only used by the old box rooms, which stay hidden here

  // ---- who's playing: players live on this phone (localStorage); retro saves and game files
  // live in this phone's IndexedDB. With no player ("Guest") scores are kept as before.
  const PREFIX = 'box-games:';
  const ls = {
    get(k) { try { return localStorage.getItem(PREFIX + k); } catch (e) { return null; } },
    set(k, v) { try { v == null ? localStorage.removeItem(PREFIX + k) : localStorage.setItem(PREFIX + k, v); } catch (e) {} },
  };
  const COLORS = { red: '#d64545', orange: '#e07b24', yellow: '#c9a100', green: '#3c9a5f',
                   teal: '#1f9a9a', blue: '#2f74c8', purple: '#7a55c7', pink: '#cf4f93' };
  const readJSON = (k, def) => { try { const v = ls.get(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } };
  const profiles = () => readJSON('profiles', []);
  const saveProfiles = ps => ls.set('profiles', JSON.stringify(ps));

  let player = readJSON('player', null);
  if (player && !profiles().some(p => p.id === player.id)) { player = null; ls.set('player', null); }
  let data = player ? readJSON('p:' + player.id, {}) : null;
  function persist() { ls.set('p:' + player.id, JSON.stringify(data)); }

  // ---- saved settings / best scores (per player, or per phone for guests)
  const store = {
    get(key, def) {
      if (player && data) return key in data ? JSON.parse(JSON.stringify(data[key])) : def;
      try { const v = ls.get(key); return v == null ? def : JSON.parse(v); }
      catch (e) { return def; }
    },
    set(key, val) {
      if (player && data) { if (val === undefined) delete data[key]; else data[key] = JSON.parse(JSON.stringify(val)); persist(); return; }
      try { ls.set(key, JSON.stringify(val)); } catch (e) {}
    },
  };

  // ---- IndexedDB: "files" = save files per player ("<id or guest>/<name>"), "roms" = game files on this phone
  let dbp = null;
  function db() {
    return dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('off-the-web', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('roms'); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => { dbp = null; rej(r.error || new Error('This phone would not open its storage.')); };
    }));
  }
  async function tx(storeName, mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(storeName, mode), s = t.objectStore(storeName);
      let out;
      Promise.resolve(fn(s)).then(v => { out = v; });
      t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out);
      t.onerror = () => rej(t.error || new Error('Could not use this phone\'s storage.'));
      t.onabort = () => rej(t.error || new Error('This phone is out of storage space.'));
    });
  }
  const idb = {
    get: (s, k) => tx(s, 'readonly', st => st.get(k)),
    put: (s, k, v) => tx(s, 'readwrite', st => { st.put(v, k); }),
    del: (s, k) => tx(s, 'readwrite', st => { st.delete(k); }),
    keys: (s) => tx(s, 'readonly', st => st.getAllKeys()),
    all: (s) => tx(s, 'readonly', st => new Promise(res => {   // [[key, value], ...]
      const out = [], c = st.openCursor();
      c.onsuccess = () => { const cur = c.result; if (cur) { out.push([cur.key, cur.value]); cur.continue(); } else res(out); };
    })),
  };
  const owner = () => (player ? player.id : 'guest');
  const toBytes = v => v instanceof Uint8Array ? v : typeof v === 'string' ? new TextEncoder().encode(v) : new Uint8Array(v);
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(16).padStart(2, '0')).join('');

  const players = {
    current: () => player,
    color: c => COLORS[c] || COLORS.blue,
    COLORS,
    choose(p) {
      player = p && p.id ? { id: p.id, name: p.name, color: p.color } : null;
      ls.set('player', player ? JSON.stringify(player) : null);
      try { sessionStorage.setItem(PREFIX + 'chosen', '1'); } catch (e) {}
    },
    chosenThisVisit() { try { return !!sessionStorage.getItem(PREFIX + 'chosen'); } catch (e) { return true; } },
    async list() { return profiles(); },
    async create(name, color, id) {
      const ps = profiles();
      name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
      if (!name) throw new Error('Type a name.');
      if (ps.length >= 30) throw new Error('That\'s the most players this phone can hold.');
      const p = { id: id || newId(), name, color: COLORS[color] ? color : 'blue', created: Math.floor(Date.now() / 1000) };
      ps.push(p); saveProfiles(ps); return p;
    },
    async update(id, name, color) {
      const ps = profiles(), p = ps.find(x => x.id === id);
      if (!p) throw new Error('That player was removed.');
      name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
      if (!name) throw new Error('Type a name.');
      p.name = name; if (COLORS[color]) p.color = color;
      saveProfiles(ps); return p;
    },
    async remove(id) {
      saveProfiles(profiles().filter(x => x.id !== id));
      ls.set('p:' + id, null);
      for (const k of await idb.keys('files')) if (String(k).startsWith(id + '/')) await idb.del('files', k);
      if (player && player.id === id) players.choose(null);
    },
    // This phone's guest saves (everything saved before players existed), for copying into a player.
    guestData() {
      const out = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k.startsWith(PREFIX)) continue;
          const key = k.slice(PREFIX.length);
          if (['player', 'chosen', 'profiles'].includes(key) || key.startsWith('p:') || key.startsWith('retro')) continue;
          try { out[key] = JSON.parse(localStorage.getItem(k)); } catch (e) {}
        }
      } catch (e) {}
      return out;
    },
    async importData(id, obj) {
      const d = readJSON('p:' + id, {});
      Object.assign(d, obj);
      ls.set('p:' + id, JSON.stringify(d));
    },
    // Raw save files (retro games) for the current player, or the guest. Resolves to an ArrayBuffer or null.
    async getFile(name) {
      const v = await idb.get('files', owner() + '/' + name);
      if (v == null) return null;
      const u8 = toBytes(v);
      return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
    },
    async putFile(name, bytes) { await idb.put('files', owner() + '/' + name, toBytes(bytes)); },
    async files() {
      const pre = owner() + '/';
      return (await idb.keys('files')).filter(k => String(k).startsWith(pre)).map(k => ({ name: String(k).slice(pre.length) }));
    },
  };

  // ---- game files kept on this phone (retro ROMs): { name, size, added, data: Blob }
  const roms = {
    list: async () => (await idb.all('roms')).map(([name, r]) => ({ name, size: r.size, added: r.added })),
    get: name => idb.get('roms', name),
    async add(file) {
      // Read it into memory first: iPhones can't keep a File picked from the Files app.
      const buf = await file.arrayBuffer();
      await idb.put('roms', file.name, { size: buf.byteLength, added: Date.now(), data: new Blob([buf]) });
    },
    put: (name, blob) => idb.put('roms', name, { size: blob.size, added: Date.now(), data: blob }),
    remove: name => idb.del('roms', name),
  };

  // ---- backup: every player, their scores and their game saves (not the game files) in one file
  const backup = {
    async make() {
      const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
      const out = { app: 'off-the-web', v: 1, made: new Date().toISOString(), profiles: profiles(), data: {}, files: {} };
      for (const p of out.profiles) out.data[p.id] = readJSON('p:' + p.id, {});
      for (const [k, v] of await idb.all('files')) out.files[k] = b64(toBytes(v));
      return out;
    },
    // Adds players and saves from a backup. A player already on this phone (same id) gets the
    // backup's saves for the games in the backup; everything else on the phone stays.
    async restore(obj) {
      if (!obj || obj.app !== 'off-the-web' || !Array.isArray(obj.profiles)) throw new Error('That file isn\'t an Off the Web backup.');
      const dec = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
      const ps = profiles();
      let added = 0, files = 0;
      for (const p of obj.profiles) {
        if (!p || !/^[a-z0-9]{8}$/.test(p.id)) continue;
        const have = ps.find(x => x.id === p.id);
        if (!have) { ps.push({ id: p.id, name: String(p.name || 'Player').slice(0, 24), color: COLORS[p.color] ? p.color : 'blue', created: p.created || 0 }); added++; }
        if (obj.data && obj.data[p.id]) { const d = readJSON('p:' + p.id, {}); Object.assign(d, obj.data[p.id]); ls.set('p:' + p.id, JSON.stringify(d)); }
      }
      saveProfiles(ps);
      for (const [k, v] of Object.entries(obj.files || {})) {
        if (!/^(guest|[a-z0-9]{8})\/[A-Za-z0-9][A-Za-z0-9._-]{0,150}$/.test(k)) continue;
        await idb.put('files', k, dec(v)); files++;
      }
      if (player) data = readJSON('p:' + player.id, {});
      return { added, files };
    },
  };

  // A small "who's playing" chip in each game's top bar; tapping it goes back to the player picker.
  function chip() {
    const top = document.querySelector('.top');
    if (!top || document.body.dataset.noChip != null) return;
    const a = document.createElement('a');
    a.className = 'who';
    const inRetro = location.pathname.includes('/retro/');
    a.href = (inRetro ? '../' : './') + '?who=1&back=' + encodeURIComponent((inRetro ? 'retro/' : '') + (location.pathname.split('/').pop() || ''));
    a.innerHTML = '<i></i><span></span>';
    a.querySelector('i').style.background = player ? players.color(player.color) : 'var(--muted)';
    a.querySelector('span').textContent = player ? player.name : 'Guest';
    a.title = 'Change player';
    top.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chip); else chip();

  async function call(method, path, body) {
    const r = await fetch(API + path, {
      method, cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.error || 'The box did not answer.'); e.status = r.status; e.data = d; throw e; }
    return d;
  }

  // ---- online rooms: the box only stores and relays the game state; each page holds the rules.
  const room = {
    create: (game, state) => call('POST', '/room', { game, state }),
    join: (code, game) => call('POST', '/room/' + encodeURIComponent(code.trim().toUpperCase()) + '/join', { game }),
    leave: (code) => call('POST', '/room/' + code + '/leave', {}).catch(() => {}),
    push: (code, state, version) => call('POST', '/room/' + code, { state, version }),
    // Calls onUpdate({state, version, players}) whenever something changes. Returns stop().
    watch(code, version, onUpdate) {
      let stopped = false, v = version;
      (async function loop() {
        while (!stopped) {
          try {
            const d = await call('GET', '/room/' + code + '?since=' + v);
            if (stopped) break;
            if (d.version !== v || d.changed) { v = d.version; onUpdate(d); }
          } catch (e) {
            if (e.status === 404) { onUpdate({ gone: true }); break; }
            await new Promise(r => setTimeout(r, 2000));
          }
        }
      })();
      return () => { stopped = true; };
    },
  };

  // ---- lobby: one panel that starts a two-player game in any of the three ways.
  // opts: { game, title, firstState(): state, onStart(session), aiName?, levels? }
  // session: { mode:'ai'|'local'|'online', level, me (0 or 1; online only), code,
  //            send(state) -> Promise, onRemote(cb(state)), end() }
  function lobby(host, opts) {
    const levels = opts.levels || ['easy', 'medium'];
    let level = store.get(opts.game + ':level', levels[levels.length > 1 ? 1 : 0]);
    host.innerHTML = `
      <div class="panel" data-lobby>
        <h2>Play</h2>
        <div class="row">
          <span class="grow">Against the computer</span>
          <span class="seg" data-levels>${levels.map(l => `<button type="button" data-level="${l}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</span>
          <button class="btn" data-ai type="button">Play</button>
        </div>
        <div class="row">
          <span class="grow">Two people, one phone</span>
          <button class="btn alt" data-local type="button">Play</button>
        </div>
        <div class="row">
          <span class="grow">Two phones nearby <span class="note" style="display:block">Scan a code, then play live. Same Wi-Fi or a hotspot.</span></span>
          <button class="btn alt" data-p2p-host type="button">Start</button>
          <button class="btn alt" data-p2p-join type="button">Join</button>
        </div>
        <div class="row">
          <span class="grow">Play by message <span class="note" style="display:block">Send each move as a link, in Messages or AirDrop.</span></span>
          <button class="btn alt" data-msg-new type="button">Start</button>
        </div>
        <div class="row" data-msg-cont hidden>
          <span class="grow">Your game by message</span>
          <button class="btn" data-msg-go type="button">Continue</button>
        </div>
        <div class="row">
          <input type="text" class="grow" data-msg-link placeholder="Paste a link the other player sent" autocomplete="off" aria-label="Game link">
          <button class="btn alt" data-msg-open type="button">Open</button>
        </div>
        <div class="row" hidden>
          <span class="grow">Two phones on the box's Wi-Fi</span>
          <button class="btn alt" data-create type="button">Start a game</button>
        </div>
        <div class="row" hidden>
          <input type="text" class="grow" data-code placeholder="Code from the other phone" maxlength="4" autocapitalize="characters" autocomplete="off" aria-label="Game code">
          <button class="btn alt" data-join type="button">Join</button>
        </div>
        <p class="status bad" data-err hidden></p>
      </div>
      <div class="panel" data-wait hidden>
        <h2>Waiting for the other phone</h2>
        <p class="note">On the other phone, open Games, pick this game and type this code:</p>
        <div class="code" data-showcode></div>
        <button class="btn alt small" data-cancel type="button">Cancel</button>
      </div>`;
    const $ = s => host.querySelector(s);
    const err = msg => { $('[data-err]').textContent = msg; $('[data-err]').hidden = !msg; };
    const paintLevels = () => host.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === level));
    paintLevels();
    if (levels.length < 2) $('[data-levels]').hidden = true;
    host.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { level = b.dataset.level; store.set(opts.game + ':level', level); paintLevels(); });

    let stopWatch = null;
    const hide = () => { host.hidden = true; };
    const offline = (mode) => ({
      mode, level, me: null, code: null,
      send: () => Promise.resolve(), onRemote() {}, end() {},
    });

    // ---- no-server two-phone play (connect.js)
    const C = window.Connect, copts = Object.assign({ title: document.title }, opts, {
      onStart: (session, state) => { host.hidden = true; opts.onStart(session, state); } });
    const lobbyPanel = $('[data-lobby]');
    const showLobby = () => { lobbyPanel.hidden = false; };
    if (C) {
      $('[data-p2p-host]').onclick = () => { err(''); lobbyPanel.hidden = true; C.nearby(host, copts, 'host', showLobby); };
      $('[data-p2p-join]').onclick = () => { err(''); lobbyPanel.hidden = true; C.nearby(host, copts, 'join', showLobby); };
      $('[data-msg-new]').onclick = () => {
        if (C.load(opts.game) && !confirm('Start a new game by message? Your current one will be replaced.')) return;
        C.newMessageGame(copts);
      };
      const cur = C.load(opts.game);
      if (cur && cur.state) { $('[data-msg-cont]').hidden = false; $('[data-msg-go]').onclick = () => C.startMessage(copts, cur); }
      const openIt = async t => { err(''); try { await C.openLink(copts, t); } catch (e) { err(e.message); } };
      $('[data-msg-open]').onclick = () => openIt($('[data-msg-link]').value);
      if (/#g=/.test(location.hash)) { const h = location.hash; history.replaceState(null, '', location.pathname); openIt(h); }
    } else host.querySelectorAll('[data-p2p-host],[data-msg-new],[data-msg-link]').forEach(b => b.closest('.row').hidden = true);

    $('[data-ai]').onclick = () => { hide(); opts.onStart(offline('ai')); };
    $('[data-local]').onclick = () => { hide(); opts.onStart(offline('local')); };

    function online(code, me, version) {
      // One version number shared by sending and listening, so an older state from the
      // box can never overwrite a newer move, and our own echo is skipped.
      let v = version, listener = () => {}, stopped = false, chain = Promise.resolve();
      const s = {
        mode: 'online', level, me, code,
        send(state) {
          const p = chain.then(async () => {
            try { const d = await room.push(code, state, v); v = Math.max(v, d.version); }
            catch (e) {
              if (e.status === 409 && e.data && e.data.version != null) { v = e.data.version; listener(e.data.state); }
              else throw e;
            }
          });
          chain = p.catch(() => {});   // one failed send must not block the later ones
          return p;
        },
        onRemote(cb) {
          listener = cb;
          (async function loop() {
            while (!stopped) {
              try {
                const d = await call('GET', '/room/' + code + '?since=' + v);
                if (stopped) break;
                if (d.version > v) { v = d.version; cb(d.state); }
              } catch (e) {
                if (e.status === 404) { if (s.onGone) s.onGone(); break; }
                await new Promise(r => setTimeout(r, 2000));
              }
            }
          })();
        },
        end() { stopped = true; },
      };
      return s;
    }

    $('[data-create]').onclick = async () => {
      err('');
      try {
        const d = await room.create(opts.game, opts.firstState());
        $('[data-lobby]').hidden = true; $('[data-wait]').hidden = false;
        $('[data-showcode]').textContent = d.code;
        stopWatch = room.watch(d.code, d.version, u => {
          if (u.players >= 2) { stopWatch(); hide(); opts.onStart(online(d.code, 0, u.version), u.state); }
        });
        $('[data-cancel]').onclick = () => { stopWatch(); room.leave(d.code); $('[data-wait]').hidden = true; $('[data-lobby]').hidden = false; };
      } catch (e) { err(e.message); }
    };
    $('[data-join]').onclick = async () => {
      err('');
      const code = $('[data-code]').value.trim().toUpperCase();
      if (code.length !== 4) return err('Type the 4-letter code shown on the other phone.');
      try {
        const d = await room.join(code, opts.game);
        hide(); opts.onStart(online(code, d.player, d.version), d.state);
      } catch (e) { err(e.status === 404 ? 'No game with that code. Check the letters.' : e.message); }
    };
  }

  // Small helpers games share
  const rand = n => Math.floor(Math.random() * n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  window.Box = { store, room, lobby, rand, shuffle, players, roms, backup };
})();

// Works offline once opened: cache every file on this phone.
if ('serviceWorker' in navigator) navigator.serviceWorker.register(location.pathname.includes('/retro/') ? '../sw.js' : 'sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
