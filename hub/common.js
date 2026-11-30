// Shared helpers for the box's games: saved scores, and two-player sessions
// (against the computer, two people on one phone, or two phones over the box's Wi-Fi).
(function () {
  const API = '/games/api';

  // ---- who's playing: a profile chosen on the Games page, shared by every phone on the box.
  // With a player picked, saved games and scores live on the box under that player;
  // with no player ("Guest") they stay on this phone, as before.
  const PREFIX = 'box-games:';
  const ls = {
    get(k) { try { return localStorage.getItem(PREFIX + k); } catch (e) { return null; } },
    set(k, v) { try { v == null ? localStorage.removeItem(PREFIX + k) : localStorage.setItem(PREFIX + k, v); } catch (e) {} },
  };
  const COLORS = { red: '#d64545', orange: '#e07b24', yellow: '#c9a100', green: '#3c9a5f',
                   teal: '#1f9a9a', blue: '#2f74c8', purple: '#7a55c7', pink: '#cf4f93' };
  let player = null;   // phone-only version: scores and saves stay on this phone
  let data = null;            // the player's saved data, loaded once per page
  let dirty = {};             // keys not yet saved to the box (retried on the next page load)

  function syncGet(url) {      // one small request while the page loads, so games can read saves right away
    const x = new XMLHttpRequest();
    x.open('GET', url, false);
    x.send();
    return x;
  }
  if (player && player.id) {
    const local = () => { try { return JSON.parse(ls.get('p:' + player.id) || '{}'); } catch (e) { return {}; } };
    try { dirty = JSON.parse(ls.get('p:' + player.id + ':dirty') || '{}'); } catch (e) {}
    try {
      const x = syncGet(API + '/profiles/' + player.id + '/data');
      if (x.status === 200) {
        data = JSON.parse(x.responseText).data || {};
        const mine = local();
        for (const k in dirty) data[k] = k in mine ? mine[k] : null;   // this phone's unsent changes win
        for (const k in data) if (data[k] === null) delete data[k];
      } else if (x.status === 404) {
        player = null; ls.set('player', null);                        // that player was removed
      } else data = local();
    } catch (e) { data = local(); }
  }
  function persist(key, val) {
    ls.set('p:' + player.id, JSON.stringify(data));
    dirty[key] = 1;
    ls.set('p:' + player.id + ':dirty', JSON.stringify(dirty));
    const id = player.id;
    const body = JSON.stringify({ key, value: val === undefined ? null : val });
    fetch(API + '/profiles/' + id + '/data', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: body.length < 60000, body,
    }).then(r => {
      if (r.ok && player && player.id === id) { delete dirty[key]; ls.set('p:' + id + ':dirty', JSON.stringify(dirty)); }
    }).catch(() => {});
  }
  if (player && data && Object.keys(dirty).length) {
    for (const k of Object.keys(dirty)) persist(k, data[k]);
  }

  // ---- saved settings / best scores (per player, or per phone for guests)
  const store = {
    get(key, def) {
      if (player && data) return key in data ? JSON.parse(JSON.stringify(data[key])) : def;
      try { const v = ls.get(key); return v == null ? def : JSON.parse(v); }
      catch (e) { return def; }
    },
    set(key, val) {
      if (player && data) { if (val === undefined) delete data[key]; else data[key] = JSON.parse(JSON.stringify(val)); persist(key, val); return; }
      try { ls.set(key, JSON.stringify(val)); } catch (e) {}
    },
  };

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
    list: () => call('GET', '/profiles').then(d => d.profiles || []),
    create: (name, color) => call('POST', '/profiles', { name, color }),
    update: (id, name, color) => call('POST', '/profiles/' + id, { name, color }),
    remove: (id) => call('POST', '/profiles/' + id + '/delete', {}).then(() => {
      ls.set('p:' + id, null); ls.set('p:' + id + ':dirty', null);
      if (player && player.id === id) players.choose(null);
    }),
    // This phone's guest saves (everything saved before players existed), for copying into a player.
    guestData() {
      const out = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k.startsWith(PREFIX)) continue;
          const key = k.slice(PREFIX.length);
          if (key === 'player' || key === 'chosen' || key.startsWith('p:') || key.startsWith('retro:')) continue;
          try { out[key] = JSON.parse(localStorage.getItem(k)); } catch (e) {}
        }
      } catch (e) {}
      return out;
    },
    async importData(id, obj) {
      for (const k in obj) await call('POST', '/profiles/' + id + '/data', { key: k, value: obj[k] });
    },
    // Raw save files (retro games). Resolves to an ArrayBuffer, or null if there's no save yet.
    async getFile(name) {
      const r = await fetch(API + '/profiles/' + player.id + '/files/' + encodeURIComponent(name), { cache: 'no-store' });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('The box did not answer.');
      return r.arrayBuffer();
    },
    async putFile(name, bytes, keepalive) {
      const r = await fetch(API + '/profiles/' + player.id + '/files/' + encodeURIComponent(name), {
        method: 'PUT', body: bytes, keepalive: !!keepalive,
        headers: { 'Content-Type': 'application/octet-stream' },
      });
      if (!r.ok) throw new Error('Could not save to the box.');
    },
    files: () => call('GET', '/profiles/' + player.id + '/files').then(d => d.files || []),
  };

  // A small "who's playing" chip in each game's top bar; tapping it goes back to the player picker.
  function chip() {
    return;   // no player switching in the phone-only version
    const top = document.querySelector('.top');
    if (!top || document.body.dataset.noChip != null) return;
    const a = document.createElement('a');
    a.className = 'who';
    a.href = (location.pathname.includes('/retro/') ? '../' : '') + './?who=1&back=' + encodeURIComponent(location.pathname);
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

  window.Box = { store, room, lobby, rand, shuffle, players };
})();

// Works offline once opened: cache every file on this phone.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
