// Two-phone play with no server.
//  1) "Two phones nearby": the phones connect directly (WebRTC). They swap two QR codes to find each other.
//     Works on the same Wi-Fi, or when one phone shares its Personal Hotspot - no internet needed.
//  2) "Play by message": each move travels as a link you send yourself (Messages, AirDrop, ...).
// Both hand the game a session that looks like the old "online" one, so the game pages barely change.
(function () {
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ---------- QR tools (loaded only when needed) ----------
  let qrLoading = null;
  function loadQR() {
    return qrLoading || (qrLoading = new Promise((res, rej) => {
      if (window.qrcode && window.jsQR) return res();
      const s = document.createElement('script'); s.src = 'qr.js';
      s.onload = () => res(); s.onerror = () => { qrLoading = null; rej(new Error('Could not load the QR tools.')); };
      document.head.appendChild(s);
    }));
  }
  function qrCanvas(text, px) {
    const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make();
    const n = q.getModuleCount(), quiet = 3, cell = Math.max(2, Math.floor(px / (n + quiet * 2))), size = cell * (n + quiet * 2);
    const c = el('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#000';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + quiet) * cell, (y + quiet) * cell, cell, cell);
    c.style.cssText = 'width:100%;max-width:300px;height:auto;image-rendering:pixelated;border-radius:8px;justify-self:center';
    return c;
  }
  // Opens the back camera inside `box` and resolves with the first QR text that passes `accept`.
  function scanQR(box, accept) {
    let stream = null, stopped = false;
    const v = el('video'); v.setAttribute('playsinline', ''); v.muted = true;
    v.style.cssText = 'width:100%;max-width:300px;border-radius:10px;justify-self:center;background:#000';
    box.appendChild(v);
    const p = new Promise(async (res, rej) => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }
      catch (e) { v.remove(); return rej(new Error('The camera is not available. Allow camera access for this site in Settings, then try again.')); }
      v.srcObject = stream; try { await v.play(); } catch (e) {}
      const c = el('canvas'), g = c.getContext('2d', { willReadFrequently: true }); let n = 0;
      const tick = () => {
        if (stopped) return;
        if (v.readyState >= 2 && (n++ % 2 === 0)) {
          const w = v.videoWidth, h = v.videoHeight, sc = Math.min(1, 720 / Math.max(w, h));
          c.width = w * sc | 0; c.height = h * sc | 0; g.drawImage(v, 0, 0, c.width, c.height);
          const r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
          if (r && r.data && accept(r.data)) { stop(); return res(r.data); }
        }
        requestAnimationFrame(tick);
      };
      tick();
    });
    function stop() { stopped = true; if (stream) stream.getTracks().forEach(t => t.stop()); v.remove(); }
    p.stop = stop; return p;
  }

  // ---------- compact codes ----------
  const b64u = {
    enc(u8) { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  };
  const KEY = [87, 66, 79, 84];   // light scrambling so a Battleship fleet isn't readable at a glance
  const mix = u => { const o = new Uint8Array(u.length); for (let i = 0; i < u.length; i++) o[i] = u[i] ^ KEY[i % 4] ^ ((i * 13) & 255); return o; };
  async function pack(obj) {
    let u = new TextEncoder().encode(JSON.stringify(obj)), z = 0;
    if (window.CompressionStream && window.DecompressionStream) {
      try { u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); z = 1; } catch (e) {}
    }
    const m = mix(u), out = new Uint8Array(m.length + 1); out[0] = z; out.set(m, 1); return b64u.enc(out);
  }
  async function unpack(t) {
    const a = b64u.dec(t); let u = mix(a.subarray(1));
    if (a[0] === 1) u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return JSON.parse(new TextDecoder().decode(u));
  }

  // ---------- 1) Two phones nearby (WebRTC + QR) ----------
  // Only the parts of the connection offer that matter go in the QR code; the rest is rebuilt on the other phone.
  function sdpMin(desc, game) {
    const s = desc.sdp, g = r => (s.match(r) || [])[1];
    const fp = g(/a=fingerprint:sha-256 (\S+)/i);
    const cands = [...s.matchAll(/a=candidate:\S+ 1 udp (\d+) (\S+) (\d+) typ (\w+)/gi)].map(m => [m[2], m[3], m[4][0], m[1]].join(','));
    if (!cands.length) throw new Error('This phone has no network to connect over. Turn on Wi-Fi, or join the other phone\'s Personal Hotspot.');
    return ['OTW1', game, desc.type === 'offer' ? 'O' : 'A', g(/a=ice-ufrag:(\S+)/), g(/a=ice-pwd:(\S+)/),
      b64u.enc(new Uint8Array(fp.split(':').map(h => parseInt(h, 16)))), cands.join(';')].join('~');
  }
  function sdpMax(t) {
    const [, , ty, ufrag, pwd, fp, cs] = t.split('~');
    const fph = [...b64u.dec(fp)].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
    const typ = { h: 'host', s: 'srflx', r: 'relay', p: 'prflx' };
    const L = ['v=0', 'o=- ' + Date.now() + ' 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=ice-ufrag:' + ufrag, 'a=ice-pwd:' + pwd,
      'a=fingerprint:sha-256 ' + fph, 'a=setup:' + (ty === 'O' ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144'];
    (cs ? cs.split(';') : []).forEach((c, i) => {
      const [ip, port, k, pr] = c.split(',');
      L.push(`a=candidate:${i + 1} 1 udp ${pr} ${ip} ${port} typ ${typ[k] || 'host'}` + (k === 's' ? ' raddr 0.0.0.0 rport 0' : ''));
    });
    L.push('a=end-of-candidates');
    return { type: ty === 'O' ? 'offer' : 'answer', sdp: L.join('\r\n') + '\r\n' };
  }
  const isCode = (t, game, ty) => { const p = t.split('~'); return p[0] === 'OTW1' && p[1] === game && p[2] === ty; };
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };   // only used when there is internet; nearby play doesn't need it
  function gathered(pc, ms) {
    return new Promise(res => {
      if (pc.iceGatheringState === 'complete') return res();
      const t = setTimeout(res, ms);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
    });
  }
  function p2pSession(pc, dc, me) {
    let listener = null, queue = [], done = false;
    const s = {
      mode: 'online', kind: 'p2p', me, level: null, code: null,
      send(state) { try { dc.send(JSON.stringify({ t: 's', s: state })); return Promise.resolve(); } catch (e) { return Promise.reject(e); } },
      onRemote(cb) { listener = cb; queue.forEach(cb); queue = []; },
      end() { done = true; try { dc.send('{"t":"bye"}'); } catch (e) {} setTimeout(() => pc.close(), 200); },
    };
    const lost = () => { if (done) return; done = true; if (s.onGone) s.onGone(); };
    dc.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 's') { if (listener) listener(m.s); else queue.push(m.s); }
      if (m.t === 'bye') lost();
    };
    dc.onclose = lost;
    pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') lost(); });
    return s;
  }

  // Shows the connect screen in `host` (the lobby box). role: 'host' | 'join'.
  async function nearby(host, opts, role, back) {
    const P = el('div', 'panel'); host.appendChild(P);
    const title = el('h2', null, role === 'host' ? 'Two phones nearby' : 'Join a nearby phone');
    const step = el('p', 'note'), stat = el('p', 'status'), area = el('div'); area.style.cssText = 'display:grid;gap:10px';
    const cancel = el('button', 'btn alt small', 'Cancel'); cancel.type = 'button';
    P.append(title, step, area, stat, cancel);
    let pc = null, scanning = null, finished = false;
    const close = () => { finished = true; if (scanning) scanning.stop(); P.remove(); };
    cancel.onclick = () => { if (pc) pc.close(); close(); back(); };
    const fail = msg => { stat.className = 'status bad'; stat.textContent = msg; area.innerHTML = ''; };
    const start = (dc, me, state) => { close(); opts.onStart(p2pSession(pc, dc, me), state); };
    const info = 'Both phones need to be on the same Wi-Fi, or one phone shares its Personal Hotspot and the other joins it. No internet needed.';
    try {
      stat.textContent = 'Getting ready…';
      await loadQR();
      // Ask for the camera first: besides scanning, it lets iPhones share their local address, which helps the phones find each other.
      try { const st = await navigator.mediaDevices.getUserMedia({ video: true }); st.getTracks().forEach(t => t.stop()); } catch (e) {}
      pc = new RTCPeerConnection(ICE);
      if (role === 'host') {
        const dc = pc.createDataChannel('game', { ordered: true });
        dc.onopen = () => { const s0 = opts.firstState(); dc.send(JSON.stringify({ t: 's', s: s0 })); start(dc, 0, s0); };
        await pc.setLocalDescription(await pc.createOffer());
        await gathered(pc, 3000);
        const code = sdpMin(pc.localDescription, opts.game);
        step.innerHTML = `<b>Step 1 of 2.</b> On the other phone, open <b>${opts.title}</b>, tap <b>Join</b> next to "Two phones nearby", and scan this code.`;
        stat.textContent = ''; area.append(qrCanvas(code, 300), el('p', 'note', info));
        const next = el('button', 'btn', 'Next: scan their code'); next.type = 'button'; area.append(next);
        next.onclick = async () => {
          step.innerHTML = '<b>Step 2 of 2.</b> Point this phone at the code now showing on the other phone.';
          area.innerHTML = ''; stat.className = 'status'; stat.textContent = '';
          try {
            scanning = scanQR(area, t => isCode(t, opts.game, 'A'));
            const ans = await scanning; scanning = null;
            stat.textContent = 'Connecting…';
            await pc.setRemoteDescription(sdpMax(ans));
            setTimeout(() => { if (!finished) fail('The phones couldn\'t reach each other. Check that both are on the same Wi-Fi or hotspot, then Cancel and try again.'); }, 15000);
          } catch (e) { if (!finished) fail(e.message); }
        };
      } else {
        pc.ondatachannel = e => {
          const dc = e.channel; let started = false;
          dc.onmessage = m => { if (started) return; let d; try { d = JSON.parse(m.data); } catch (x) { return; } if (d.t === 's') { started = true; start(dc, 1, d.s); } };
        };
        step.innerHTML = `<b>Step 1 of 2.</b> Point this phone at the code on the other phone's screen.`;
        stat.textContent = '';
        scanning = scanQR(area, t => isCode(t, opts.game, 'O'));
        const offer = await scanning; scanning = null;
        stat.textContent = 'Getting ready…';
        await pc.setRemoteDescription(sdpMax(offer));
        await pc.setLocalDescription(await pc.createAnswer());
        await gathered(pc, 3000);
        const code = sdpMin(pc.localDescription, opts.game);
        step.innerHTML = '<b>Step 2 of 2.</b> On the first phone, tap <b>Next: scan their code</b> and scan this.';
        stat.textContent = 'The game starts as soon as they scan it.';
        area.append(qrCanvas(code, 300), el('p', 'note', info));
        setTimeout(() => { if (!finished) fail('Still not connected. Check that both phones are on the same Wi-Fi or hotspot, then Cancel and try again.'); }, 60000);
      }
    } catch (e) { if (!finished) fail(e.message || String(e)); }
  }

  // ---------- 2) Play by message (links) ----------
  const SAVE = game => 'otw-msg:' + game;
  const load = game => { try { return JSON.parse(localStorage.getItem(SAVE(game)) || 'null'); } catch (e) { return null; } };
  const save = (game, v) => { try { v ? localStorage.setItem(SAVE(game), JSON.stringify(v)) : localStorage.removeItem(SAVE(game)); } catch (e) {} };

  function messageSession(opts, match) {
    // match: { id, me, state, sent }
    let url = null;
    const bar = el('div', 'panel');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:50;max-width:536px;margin:0 auto;box-shadow:0 6px 24px rgba(0,0,0,.18)';
    const msg = el('p', 'note', 'Your move is ready. Send it to the other player.');
    const btn = el('button', 'btn', 'Send move ➜'); btn.type = 'button';
    const row = el('div', 'row'); msg.classList.add('grow'); row.append(msg, btn); bar.append(row);
    const show = on => { if (on) { if (!bar.isConnected) document.body.appendChild(bar); } else bar.remove(); };
    btn.onclick = async () => {
      if (!url) return;
      const text = `Your turn in ${opts.title}!`;
      try {
        if (navigator.share) { await navigator.share({ title: opts.title, text, url }); }
        else { await navigator.clipboard.writeText(url); msg.textContent = 'Link copied. Paste it in a message to the other player.'; }
        match.sent = true; save(opts.game, match); show(false);
      } catch (e) {
        if (e && e.name === 'AbortError') return;   // they closed the share sheet
        try { await navigator.clipboard.writeText(url); msg.textContent = 'Link copied. Paste it in a message to the other player.'; match.sent = true; save(opts.game, match); }
        catch (x) { prompt('Copy this link and send it:', url); match.sent = true; save(opts.game, match); show(false); }
      }
    };
    const s = {
      mode: 'online', kind: 'msg', me: match.me, level: null, code: null,
      async send(state) {
        match.state = state; match.sent = false; save(opts.game, match);
        url = location.origin + location.pathname + '#g=' + await pack({ g: opts.game, id: match.id, m: 1 - match.me, s: state });
        show(true); msg.textContent = 'Your move is ready. Send it to the other player.';
      },
      onRemote() {},
      end() { show(false); },
    };
    if (match.state && match.sent === false) s.send(match.state);
    return s;
  }
  function startMessage(opts, match) { opts.onStart(messageSession(opts, match), match.state); }
  function newMessageGame(opts) {
    const match = { id: Math.random().toString(36).slice(2, 10), me: 0, state: opts.firstState(), sent: true };
    save(opts.game, match); startMessage(opts, match);
  }
  async function openLink(opts, text) {
    const m = /#g=([A-Za-z0-9_-]+)/.exec(text || '');
    if (!m) throw new Error('That isn\'t a game link. Paste the whole link the other player sent.');
    let d; try { d = await unpack(m[1]); } catch (e) { throw new Error('That link looks cut off. Ask them to send it again.'); }
    if (d.g !== opts.game) throw new Error('That link is for a different game.');
    const old = load(opts.game);
    if (old && old.id === d.id && old.state && d.s && old.state.seq > d.s.seq) throw new Error('That\'s an older move. Open the newest link they sent.');
    const match = { id: d.id, me: d.m, state: d.s, sent: true };
    save(opts.game, match); startMessage(opts, match);
  }

  window.Connect = { nearby, newMessageGame, openLink, load, startMessage, clearMessage: game => save(game, null) };
})();
