"""Builds the Home Screen web app (web/) and the iPhone app's files from WyldBound.html.
Run by GitHub Actions; you never need to run this yourself."""
import hashlib, json, os, shutil, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
GAME = 'WyldBound.html'
if not os.path.exists(GAME):
    sys.exit('WyldBound.html is missing. Upload it to the top level of the repository.')
html = open(GAME, encoding='utf-8').read()

icon = Image.open('icon/icon-1024.png').convert('RGB')

# ---- iPhone app ----
shutil.copy(GAME, 'ios/WyldBoundApp/WyldBound/WyldBound.html')
icon.save('ios/WyldBoundApp/WyldBound/Assets.xcassets/AppIcon.appiconset/icon-1024.png')

# ---- Android app ----
os.makedirs('android/app/src/main/assets',exist_ok=True)
shutil.copy(GAME,'android/app/src/main/assets/WyldBound.html')
for d,size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    os.makedirs(f'android/app/src/main/res/mipmap-{d}',exist_ok=True)
    icon.resize((size,size),Image.LANCZOS).save(f'android/app/src/main/res/mipmap-{d}/ic_launcher.png')

# ---- Home Screen web app ----
os.makedirs('web', exist_ok=True)
ver = hashlib.sha1(html.encode()).hexdigest()[:10]
head = ('<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
        '<meta name="apple-mobile-web-app-title" content="WyldBound"><meta name="mobile-web-app-capable" content="yes">'
        '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="apple-touch-icon.png">'
        '<link rel="icon" href="icon-192.png">')
reg = ('<script>if("serviceWorker" in navigator&&/^https?:/.test(location.protocol)){'
       'navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>{});'
       'if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}</script>')
web = html.replace('<title>', head + '<title>', 1)
web = web.replace('</body>', reg + '</body>', 1) if '</body>' in web else web + reg
open('web/index.html', 'w', encoding='utf-8').write(web)
for name, size in [('icon-192.png', 192), ('icon-512.png', 512), ('apple-touch-icon.png', 180)]:
    icon.resize((size, size), Image.LANCZOS).save('web/' + name)
json.dump({"name": "WyldBound", "short_name": "WyldBound", "start_url": "./", "scope": "./",
           "display": "fullscreen", "orientation": "portrait",
           "background_color": "#3a2e6e", "theme_color": "#3a2e6e",
           "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                     {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]},
          open('web/manifest.webmanifest', 'w'), indent=1)
open('web/sw.js', 'w').write("""// WyldBound offline cache. VERSION changes with every new game file so phones pick up updates.
const VERSION='wyldbound-%s';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('wyldbound-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);if(url.origin!==location.origin)return;
  if(url.pathname.includes('/games/'))return; // ByteBound: Off the Web has its own offline cache
  // The game page: get the newest version when online (3 second limit), otherwise use the saved copy.
  if(e.request.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('index.html')){
    e.respondWith(Promise.race([fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const c=r.clone();caches.open(VERSION).then(k=>k.put('index.html',c));}return r;}),
      new Promise((_,rej)=>setTimeout(rej,3000))]).catch(()=>caches.match('index.html')));return;}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
});
""" % ver)
open('web/.nojekyll', 'w').write('')

# ---- ByteBound: Off the Web (game hub at /games/) ----
if os.path.isdir('hub'):
    G = 'web/games'
    if os.path.isdir(G): shutil.rmtree(G)
    shutil.copytree('hub', G)
    inj = ('<title>WyldBound</title>\n<link rel="manifest" href="manifest.webmanifest"><meta name="mobile-web-app-capable" content="yes">'
           '<meta name="apple-mobile-web-app-title" content="Off the Web"><meta name="apple-mobile-web-app-status-bar-style" content="black">'
           '<link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">\n<script>window.WB_HUB="./";</script>')
    open(G + '/wyldbound.html', 'w', encoding='utf-8').write(html.replace('<title>WyldBound</title>', inj, 1))
    files = []
    for dp, dns, fns in os.walk(G):
        dns[:] = sorted(d for d in dns if not d.startswith('.'))
        for f in sorted(fns):
            rel = os.path.relpath(os.path.join(dp, f), G).replace(os.sep, '/')
            if rel in ('sw.js', 'README.md') or f.startswith('.'): continue
            files.append(rel)
    hv = hashlib.sha1(b''.join(rel.encode() + open(os.path.join(G, rel), 'rb').read() for rel in files)).hexdigest()[:10]
    files = ['./', 'retro/'] + files if os.path.isdir(G + '/retro') else ['./'] + files
    open(G + '/sw.js', 'w').write("""// ByteBound: Off the Web offline cache.
const CACHE = 'off-the-web-%s';
const FILES = %s;
// The retro emulator (EmulatorJS) comes from its makers' server and is kept here once used or saved.
// Its cache is separate so app updates don't throw it away.
const EMU_CACHE = 'otw-emulator-4.2.3', EMU_PREFIX = 'https://cdn.emulatorjs.org/4.2.3/';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('off-the-web-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url;
  if (url.startsWith('https://cdn.emulatorjs.org/')) {
    if (!url.startsWith(EMU_PREFIX)) return;   // e.g. the emulator's "is there a newer version" check
    e.respondWith(caches.open(EMU_CACHE).then(c => c.match(url, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok && r.type !== 'opaque') c.put(url.split('?')[0], r.clone());
      return r;
    }))));
    return;
  }
  if (new URL(url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).catch(() => caches.match('./'))));
});
""" % (hv, json.dumps(files)))
    print('Prepared web/games (Off the Web), version', hv)
print('Prepared web/ and iOS files, version', ver)
