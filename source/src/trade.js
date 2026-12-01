// =====================================================================
//  TRADING
//   - Between two phones: trade codes (copy/paste through Messages, AirDrop, Notes...). See tradeMenu.
//   - Between two files on the same phone: swap directly.
//   Nuzlocke files can't trade.
// =====================================================================
function gameId(){if(!G.gid)G.gid=Math.random().toString(36).slice(2,10);return G.gid;}
function tsum(s){let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h.toString(36);}
function packTrade(o){const j=JSON.stringify(o);return'WBT1-'+btoa(unescape(encodeURIComponent(j)))+'-'+tsum(j);}
function unpackTrade(code){const m=/^WBT1-([A-Za-z0-9+/=]+)-([a-z0-9]+)$/.exec((code||'').replace(/\s+/g,''));if(!m)return null;
  try{const j=decodeURIComponent(escape(atob(m[1])));if(tsum(j)!==m[2])return null;return JSON.parse(j);}catch(e){return null;}}
function cleanMon(m){if(!m||!SPECIES[m.sid])return null;const c=JSON.parse(JSON.stringify(m));c.lvl=Math.max(1,Math.min(100,c.lvl|0));
  c.moves=(c.moves||[]).filter(x=>x&&MOVES[x.id]).slice(0,4);if(!c.moves.length)return null;calcStats(c);c.hp=Math.min(Math.max(1,c.hp|0),c.stats[0]);return c;}
function receiveMon(m,from){m.ot=m.ot||from;addSeen(m.sid);addCaught(m.sid);if(G.party.length<6)G.party.push(m);else G.box.push(m);}
// Trade data moves phone-to-phone by QR code: one phone shows it, the other scans it with the camera.
// (A text version is still available as a backup, e.g. for trading over Messages.)
function qrCanvas(text,px){const q=qrcode(0,'L');q.addData(text,'Byte');q.make();const n=q.getModuleCount(),quiet=4,cell=Math.max(2,Math.floor(px/(n+quiet*2)));
  const c=document.createElement('canvas');c.width=c.height=cell*(n+quiet*2);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+quiet)*cell,(y+quiet)*cell,cell,cell);c.style.cssText='width:100%;max-width:300px;image-rendering:pixelated;display:block;margin:6px auto;border-radius:6px';return c;}
function decodeImageData(im){const r=jsQR(im.data,im.width,im.height,{inversionAttempts:'attemptBoth'});return r&&r.data?r.data:null;}
function tradePanel(title,code,note){return new Promise(res=>{const ov=document.getElementById('overlay');ov.innerHTML='';ov.style.display='flex';
  const card=document.createElement('div');card.className='card';ov.appendChild(card);let stream=null,raf=0;
  const stop=()=>{cancelAnimationFrame(raf);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}};
  const close=v=>{stop();ov.style.display='none';ov.innerHTML='';res(v);};
  const h=document.createElement('h3');h.textContent=title;card.appendChild(h);
  const p=document.createElement('p');p.style.cssText='font-size:13px;color:#605848;margin:4px 0 6px';card.appendChild(p);
  const body=document.createElement('div');card.appendChild(body);const msg=document.createElement('p');msg.style.cssText='font-size:13px;color:#c03040;margin:4px 0';card.appendChild(msg);
  const row=document.createElement('div');row.className='row';row.style.flexWrap='wrap';card.appendChild(row);
  const btn=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;row.appendChild(b);return b;};
  const accept=txt=>{const o=unpackTrade(txt);if(!o){msg.textContent='That isn\'t a WyldBound trade code.';return false;}close(o);return true;};
  if(code){ // ---- show ----
    const showQR=()=>{body.innerHTML='';row.innerHTML='';p.textContent=(note?note+' ':'')+'Hold your screen up so your friend can scan it from TRADE on a healing center PC.';body.appendChild(qrCanvas(code,300));
      btn('Done',()=>close(true));btn('Text code instead',showText);};
    const showText=()=>{body.innerHTML='';row.innerHTML='';p.textContent='Send this text to your friend (Messages, AirDrop, Notes...).';const t=document.createElement('textarea');t.readOnly=true;t.value=code;body.appendChild(t);
      if(navigator.share)btn('Share',()=>navigator.share({text:code}).catch(()=>{}));
      const cp=btn('Copy',()=>navigator.clipboard.writeText(code).then(()=>cp.textContent='Copied!',()=>{t.select();cp.textContent='Select + copy';}));btn('Show QR',showQR);btn('Done',()=>close(true));};
    showQR();}
  else{ // ---- scan ----
    const photo=document.createElement('input');photo.type='file';photo.accept='image/*';photo.capture='environment';photo.style.display='none';card.appendChild(photo);
    photo.onchange=()=>{const f=photo.files&&photo.files[0];if(!f)return;const img=new Image();img.onload=()=>{const sc=Math.min(1,1400/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=img.width*sc|0;c.height=img.height*sc|0;
      const g=c.getContext('2d');g.drawImage(img,0,0,c.width,c.height);const t=decodeImageData(g.getImageData(0,0,c.width,c.height));if(!t){msg.textContent='Couldn\'t find a QR code in that photo. Try again, closer and steadier.';return;}accept(t);};img.src=URL.createObjectURL(f);};
    const scan=async()=>{body.innerHTML='';row.innerHTML='';msg.textContent='';p.textContent='Point your camera at your friend\'s QR code.';
      const v=document.createElement('video');v.setAttribute('playsinline','');v.muted=true;v.autoplay=true;v.style.cssText='width:100%;max-width:300px;border-radius:6px;display:block;margin:6px auto;background:#000';body.appendChild(v);
      btn('Use a photo',()=>{stop();photo.click();});btn('Paste text code',paste);btn('Cancel',()=>close(null));
      try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});v.srcObject=stream;await v.play();}
      catch(e){p.textContent='The camera isn\'t available here. You can take a photo of the QR code instead, or paste a text code.';v.remove();return;}
      const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});let n=0;
      const tick=()=>{if(!stream)return;if(v.readyState>=2&&(n++%3===0)){const w=v.videoWidth,hh=v.videoHeight,sc=Math.min(1,640/Math.max(w,hh));c.width=w*sc|0;c.height=hh*sc|0;g.drawImage(v,0,0,c.width,c.height);
        const t=decodeImageData(g.getImageData(0,0,c.width,c.height));if(t){if(accept(t))return;}}raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);};
    const paste=()=>{stop();body.innerHTML='';row.innerHTML='';msg.textContent='';p.textContent='Paste the text code your friend sent you.';const t=document.createElement('textarea');t.placeholder='Paste the trade code here';body.appendChild(t);
      btn('OK',()=>accept(t.value));btn('Scan QR instead',scan);btn('Cancel',()=>close(null));};
    scan();}
});}
async function pickToTrade(prompt){if(G.party.length<2){await say('You need at least two Wyldkin on your team to trade one away.');return null;}
  const i=await teamScreen('pick',{msg:prompt});if(i==null||i<0||!G.party[i])return null;return i;}
// Four codes keep a trade honest even with no internet:
//   OFFER (A→B)  →  REPLY (B→A)  →  CONFIRM (A→B)          … or, if A backs out:  CANCEL (A→B)
// Nobody receives anything until the other side has committed, so nothing can be duplicated.
async function tradeMenu(){
  if(nuzOn())return say('Trading is turned off in Nuzlocke runs. Every Wyldkin has to be your own.');
  gameId();
  while(true){const pend=G.tradePending,ans=G.tradeAnswer;const items=[];
    if(G.tradeJournal){const r=await choose(['NEARBY TRADE (WI-FI)','BACK'],{x:30,y:6,w:190,prompt:`A trade with ${G.tradeJournal.partnerName} is on hold. Connect with them to settle it.`});if(r===0){await nearbyTrade();continue;}return;}
    if(pend)items.push('FINISH MY OFFER','CANCEL MY OFFER');else items.push('OFFER A WYLDKIN');
    if(ans)items.push('COMPLETE MY ANSWER');else items.push('ANSWER A FRIEND\'S OFFER');
    items.push('NEARBY TRADE (WI-FI)','TRADE ON THIS PHONE','HOW IT WORKS','BACK');
    const r=await choose(items,{x:30,y:6,w:190});if(r<0)return;const it=items[r];
    if(it==='BACK')return;
    if(it==='HOW IT WORKS'){
      await say('Both players need to be at a healing center PC to trade.');await say('Stand together with your phones. 1. One of you picks OFFER A WYLDKIN and shows the QR code.');
      await say('2. The other picks ANSWER A FRIEND\'S OFFER, scans it, picks a Wyldkin to send back, and shows their reply QR.');
      await say('3. The first player picks FINISH MY OFFER and scans the reply, then shows a confirm QR.');
      await say('4. The second player picks COMPLETE MY ANSWER and scans it. Done!');
      await say('Trading far apart? Every QR screen has a text code you can send over Messages instead. If the first player cancels, their cancel code returns the other Wyldkin.');continue;}
    if(it==='OFFER A WYLDKIN'){const i=await pickToTrade('Which Wyldkin will you offer?');if(i==null)continue;const m=G.party[i];
      if(!await yesno(`Offer ${monName(m)}? It leaves your team until the trade finishes or you cancel.`))continue;
      const id=Math.random().toString(36).slice(2,10);G.party.splice(i,1);G.tradePending={id,mon:m};writeSave('manual');
      await tradePanel(`Offer code for ${monName(m)}`,packTrade({k:'offer',id,gid:G.gid,from:G.name,mon:m}),'Let your friend scan this. Then scan their reply in TRADE → FINISH MY OFFER.');continue;}
    if(it==='ANSWER A FRIEND\'S OFFER'){const o=await tradePanel('Scan your friend\'s offer');if(!o)continue;
      if(o.k!=='offer'){await say('That isn\'t an offer code.');continue;}
      if(o.gid===G.gid){await say('That\'s your own offer! Send it to a friend instead.');continue;}
      if((G.tradesDone||[]).includes(o.id)){await say('You already answered that offer.');continue;}
      const theirs=cleanMon(o.mon);if(!theirs){await say('Something is wrong with that Wyldkin\'s data. The trade can\'t happen.');continue;}
      await say(`${o.from} is offering ${monName(theirs)} (${SPECIES[theirs.sid].name}, Lv${theirs.lvl}).`);
      const i=await pickToTrade(`What will you send ${o.from} for ${monName(theirs)}?`);if(i==null)continue;const mine=G.party[i];
      if(!await yesno(`Send your ${monName(mine)} for ${o.from}'s ${monName(theirs)}? ${monName(mine)} will wait in the trade until ${o.from} confirms.`))continue;
      G.party.splice(i,1);G.tradeAnswer={id:o.id,from:o.from,theirs,mine};G.tradesDone=(G.tradesDone||[]).concat(o.id).slice(-50);writeSave('manual');
      await tradePanel('Reply code',packTrade({k:'reply',id:o.id,gid:G.gid,from:G.name,mon:mine}),`Let ${o.from} scan this. Then scan their confirm code in TRADE → COMPLETE MY ANSWER to receive ${monName(theirs)}.`);continue;}
    if(it==='FINISH MY OFFER'){const o=await tradePanel('Scan your friend\'s reply');if(!o)continue;
      if(o.k==='reply'&&(G.tradeCancelled||[]).includes(o.id)){await say('You cancelled that trade, so it can\'t be finished. Send your friend the cancel code so they get their Wyldkin back.');continue;}
      if(o.k!=='reply'||o.id!==pend.id){await say('That code doesn\'t match your current offer.');continue;}
      const theirs=cleanMon(o.mon);if(!theirs){await say('Something is wrong with that Wyldkin\'s data.');continue;}
      receiveMon(theirs,o.from);G.tradePending=null;writeSave('manual');await tradeScene(pend.mon,theirs,o.from);
      await tradePanel('Confirm code',packTrade({k:'confirm',id:pend.id,from:G.name}),`Let ${o.from} scan this so they receive ${monName(pend.mon)}.`);continue;}
    if(it==='CANCEL MY OFFER'){if(!await yesno(`Cancel the offer and take ${monName(pend.mon)} back?`))continue;
      receiveMon(pend.mon,G.name);G.tradeCancelled=(G.tradeCancelled||[]).concat(pend.id).slice(-50);const id=pend.id;G.tradePending=null;writeSave('manual');
      await say(`${monName(pend.mon)} came back to your team. This trade is blocked now, even if your friend already answered.`);
      await tradePanel('Cancel code',packTrade({k:'cancel',id,from:G.name}),'If your friend already answered, let them scan this so their Wyldkin goes back to them.');continue;}
    if(it==='COMPLETE MY ANSWER'){const o=await tradePanel(`Scan ${ans.from}'s confirm or cancel code`);if(!o)continue;
      if(o.id!==ans.id||(o.k!=='confirm'&&o.k!=='cancel')){await say('That code doesn\'t match the trade you answered.');continue;}
      G.tradeAnswer=null;
      if(o.k==='confirm'){receiveMon(ans.theirs,ans.from);writeSave('manual');await tradeScene(ans.mine,ans.theirs,ans.from);}
      else{receiveMon(ans.mine,G.name);writeSave('manual');await say(`${ans.from} cancelled the trade. ${monName(ans.mine)} came back to your team.`);}
      continue;}
    if(it==='TRADE ON THIS PHONE'){await localTrade();continue;}
    if(it==='NEARBY TRADE (WI-FI)'){await nearbyTrade();continue;}
  }
}
async function localTrade(){
  const files=[];for(let s=1;s<=NSLOTS;s++){if(s===SLOT)continue;const sv=await readSlot(s);const n=newest(sv);if(n&&!n.G.nuz&&n.G.party&&n.G.party.length)files.push({s,sv,n});}
  if(!files.length)return say('There are no other normal files on this phone to trade with.');
  const f=await choose(files.map(x=>`FILE ${x.s}  ${x.n.G.name}`).concat('BACK'),{x:40,y:20,w:170});if(f<0||f===files.length)return;const other=files[f],OG=other.n.G;
  const i=await pickToTrade(`What will you send to ${OG.name}?`);if(i==null)return;
  if(OG.party.length<2)return say(`${OG.name} needs at least two Wyldkin on their team to trade.`);
  const j=await choose(OG.party.map(m=>`${monName(m)}  Lv${m.lvl}`).concat('CANCEL'),{x:40,y:10,w:170,prompt:`Which of ${OG.name}'s Wyldkin do you want?`});if(j<0||j===OG.party.length)return;
  const mine=G.party[i],theirs=cleanMon(OG.party[j]);
  if(!await yesno(`Trade your ${monName(mine)} for ${OG.name}'s ${monName(theirs)}? Both files will be saved.`))return;
  G.party.splice(i,1);receiveMon(theirs,OG.name);OG.party.splice(j,1);const give=cleanMon(mine);give.ot=give.ot||G.name;
  if(OG.party.length<6)OG.party.push(give);else OG.box.push(give);if(!OG.caught.includes(give.sid))OG.caught.push(give.sid);if(!OG.seen.includes(give.sid))OG.seen.push(give.sid);
  const keep=G,keepSlot=SLOT;G=OG;SLOT=other.s;writeSave('manual');if(other.sv.auto)writeSave('auto');G=keep;SLOT=keepSlot;writeSave('manual');
  await tradeScene(mine,theirs,OG.name);}
// a short animation: the two Wyldkin swap places
function tradeScene(out,inn,who){return new Promise(res=>{let t=0;SFX.ok();const el={full:1,bgc:'#203048',update(p){t++;if(t===60)SFX.lvl();if(t>140&&(p.has('a')||p.has('b')||t>260)){popUI(el);res();}},
  draw(c){text(c,'TRADE',120,8,'#f8f0c0',12,true,'center');const u=Math.min(1,t/90);
    c.globalAlpha=1-u*.9;c.drawImage(spriteOf(out.sid).front,0,0,SPRX,SPRX,30+u*150,40-Math.sin(u*Math.PI)*24,64,64);c.globalAlpha=Math.min(1,u*1.3);c.drawImage(spriteOf(inn.sid).front,0,0,SPRX,SPRX,146-u*116,40+Math.sin(u*Math.PI)*24,64,64);c.globalAlpha=1;
    if(t>90){text(c,`Sent ${monName(out)} to ${who}.`,120,116,'#c8d8f0',8,true,'center');text(c,`Received ${monName(inn)}!`,120,130,'#ffffff',9,true,'center');}}};pushUI(el);});}

// =====================================================================
//  NEARBY TRADE (same Wi-Fi): iPhone and Android apps, and they can trade with each other.
//  Both apps use Bonjour/mDNS "_wyldtrade._tcp" + TCP (PeerLink.swift / PeerBridge.java).
//  The web app can't reach other devices without a server, so it uses QR codes instead.
// =====================================================================
const PEER={inbox:[],waiters:[],peers:[],onPeers:null,onInvite:null,connected:null,
  ok(){return!!(window.AndroidPeer||(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.wbPeer));},
  post(o){try{if(window.AndroidPeer){const A=window.AndroidPeer;if(o.op==='start')A.start(o.name);else if(o.op==='stop')A.stop();else if(o.op==='invite')A.invite(o.id);else if(o.op==='answer')A.answer(o.id,!!o.ok);else if(o.op==='send')A.send(o.data);return;}
    window.webkit.messageHandlers.wbPeer.postMessage(o);}catch(e){}},
  push(ev){const w=this.waiters.shift();if(w)w(ev);else this.inbox.push(ev);},
  next(ms){return new Promise(res=>{if(this.inbox.length)return res(this.inbox.shift());let done=false;const w=ev=>{if(done)return;done=true;res(ev);};this.waiters.push(w);
    if(ms)setTimeout(()=>{if(done)return;done=true;this.waiters=this.waiters.filter(x=>x!==w);res({type:'timeout'});},ms);});}};
window.WBPeerEvent=ev=>{
  if(ev.type==='peers'){PEER.peers=ev.list||[];PEER.onPeers&&PEER.onPeers();return;}
  if(ev.type==='invite'){PEER.onInvite&&PEER.onInvite(ev);return;}
  if(ev.type==='connected'){PEER.connected=ev.name;}
  if(ev.type==='disconnected'&&PEER.connected!==ev.name)return;
  if(ev.type==='data'){try{ev.msg=JSON.parse(ev.data);}catch(e){return;}}
  PEER.push(ev);};
// Find a nearby trainer and connect. Resolves to their name, or null.
function nearbyConnect(){return new Promise(res=>{const ov=document.getElementById('overlay');ov.innerHTML='';ov.style.display='flex';
  const card=document.createElement('div');card.className='card';ov.appendChild(card);
  const close=v=>{PEER.onPeers=null;PEER.onInvite=null;ov.style.display='none';ov.innerHTML='';res(v);};
  card.innerHTML='<h3>Nearby trade</h3><p style="font-size:13px;color:#605848;margin:4px 0 8px">Both phones (iPhone or Android): connect to the same Wi-Fi and open TRADE → NEARBY TRADE. Tap your friend\'s name when it shows up.</p>';
  const list=document.createElement('div');card.appendChild(list);const msg=document.createElement('p');msg.style.cssText='font-size:13px;color:#806040;margin:6px 0';card.appendChild(msg);
  const row=document.createElement('div');row.className='row';card.appendChild(row);const cn=document.createElement('button');cn.textContent='Cancel';row.appendChild(cn);cn.onclick=()=>{PEER.post({op:'stop'});close(null);};
  const draw=()=>{list.innerHTML='';if(!PEER.peers.length){list.innerHTML='<p style="font-size:13px;color:#908070">Looking for nearby trainers...</p>';return;}
    PEER.peers.forEach(p=>{const b=document.createElement('button');b.textContent=p.name;b.style.cssText='display:block;width:100%;margin:4px 0';b.onclick=()=>{msg.textContent=`Asking ${p.name}...`;PEER.post({op:'invite',id:p.id});};list.appendChild(b);});};
  PEER.onPeers=draw;draw();
  PEER.onInvite=ev=>{list.innerHTML='';msg.textContent='';const q=document.createElement('p');q.textContent=`${ev.name} wants to trade with you.`;q.style.cssText='font-size:14px;margin:6px 0';list.appendChild(q);
    const r2=document.createElement('div');r2.className='row';list.appendChild(r2);const y=document.createElement('button');y.textContent='Accept';const n=document.createElement('button');n.textContent='Decline';r2.appendChild(y);r2.appendChild(n);
    y.onclick=()=>{PEER.post({op:'answer',id:ev.id,ok:true});msg.textContent='Connecting...';};n.onclick=()=>{PEER.post({op:'answer',id:ev.id,ok:false});draw();};};
  (async()=>{while(true){const ev=await PEER.next();if(ov.style.display==='none')return;if(ev.type==='connected'){close(ev.name);return;}if(ev.type==='error')msg.textContent='Problem: '+ev.message;}})();
});}
// ---- Safe nearby trades: a journal is saved before anything changes, and the swap only happens
//      once both games have saved that they're ready. If the connection drops, both games keep their
//      own Wyldkin. In the rare case the drop happens in the final split second, the next nearby
//      connection between the same two games settles it automatically, the same way on both phones.
function tradeLogHas(tid,outcome){return(G.tradeLog||[]).some(e=>e.tid===tid&&(!outcome||e.outcome===outcome));}
function tradeLogAdd(tid,partner,outcome){G.tradeLog=(G.tradeLog||[]).concat({tid,partner,outcome}).slice(-40);}
function findTagged(tid){for(const arr of [G.party,G.box]){const i=arr.findIndex(m=>m.tk===tid);if(i>=0)return{arr,i};}return null;}
function swapNow(j){const f=findTagged(j.tid);if(f)f.arr.splice(f.i,1);const t=cleanMon(j.theirs);delete t.tk;receiveMon(t,j.partnerName);}
function clearTag(tid){const f=findTagged(tid);if(f)delete f.arr[f.i].tk;}
function helloMsg(theirGid){const j=G.tradeJournal;return{t:'hello',gid:G.gid,journal:j&&{tid:j.tid,role:j.role,state:j.state,partner:j.partner},log:(G.tradeLog||[]).filter(e=>!theirGid||e.partner===theirGid)};}
// Settle an unfinished trade with this partner (both phones run the same rules on the same data).
async function reconcile(h){const j=G.tradeJournal;if(!j||j.partner!==h.gid)return;
  const tj=h.journal&&h.journal.tid===j.tid?h.journal:null,tl=(h.log||[]).find(e=>e.tid===j.tid);
  let finish;
  if(j.role==='L')finish=j.state==='committed';                       // the leader committed → it happened
  else finish=(tj&&tj.state==='committed')||(tl&&tl.outcome==='completed'); // follower finishes only if the leader committed
  if(finish){if(j.role==='F')swapNow(j);else clearTag(j.tid);
    tradeLogAdd(j.tid,j.partner,'completed');G.tradeJournal=null;writeSave('manual');
    await say(j.role==='F'?`Your unfinished trade with ${j.partnerName} is now complete. You received ${monName(j.theirs)}.`:`Your earlier trade with ${j.partnerName} is fully settled.`);}
  else{clearTag(j.tid);tradeLogAdd(j.tid,j.partner,'aborted');G.tradeJournal=null;writeSave('manual');
    await say(`Your unfinished trade with ${j.partnerName} was cancelled. You kept ${monName(j.mine)}.`);}}
async function nearbyTrade(){
  if(!PEER.ok())return say('Nearby trading over Wi-Fi works in the WyldBound phone apps (iPhone and Android). In the web app, trade with QR codes instead.');
  if(!G.tradeJournal&&G.party.length<2)return say('You need at least two Wyldkin on your team to trade one away.');
  PEER.inbox=[];PEER.waiters=[];PEER.connected=null;gameId();PEER.post({op:'start',name:G.name});
  const who=await nearbyConnect();if(!who)return;
  const send=o=>PEER.post({op:'send',data:JSON.stringify(o)});
  const end=async(m)=>{PEER.post({op:'stop'});PEER.connected=null;if(m)await say(m);};
  const nextData=async(ms,want)=>{while(true){const ev=await PEER.next(ms);if(ev.type==='disconnected'||ev.type==='timeout')return null;if(ev.type!=='data')continue;if(!want||want.includes(ev.msg.t)||ev.msg.t==='quit')return ev.msg;}};
  await say(`Connected to ${who.replace(/ #\d+$/,'')}!`);
  // 1. say hello and settle any unfinished trade between these two games
  send(helloMsg());const hello=await nextData(20000,['hello']);if(!hello||hello.t!=='hello')return end('The connection was lost.');
  if(G.tradeJournal){if(G.tradeJournal.partner===hello.gid){await reconcile(hello);}else{send({t:'quit'});return end(`You have an unfinished trade with ${G.tradeJournal.partnerName}. Connect with them first to settle it.`);}}
  if(hello.journal&&hello.journal.partner===G.gid&&!G.tradeJournal){/* they'll settle on their side using our log */}
  if(G.party.length<2){send({t:'quit'});return end('You need at least two Wyldkin on your team to trade one away.');}
  if(!await yesno('Start a new trade?')){send({t:'quit'});return end();}
  // 2. pick and show offers
  const i=await pickToTrade('Which Wyldkin will you offer?');
  if(i==null){send({t:'quit'});return end('You left the trade.');}
  const mine=G.party[i];send({t:'offer',gid:G.gid,from:G.name,mon:mine});
  await say('Waiting for your friend to pick a Wyldkin...',{auto:1});
  const offer=await nextData(180000,['offer']);if(!offer)return end('The connection was lost. Nothing was traded.');if(offer.t==='quit')return end('Your friend left the trade. Nothing was traded.');
  const theirs=cleanMon(offer.mon);if(!theirs){send({t:'quit'});return end('Something is wrong with that Wyldkin\'s data. Nothing was traded.');}
  const ok=await yesno(`${offer.from} offers ${monName(theirs)} (${SPECIES[theirs.sid].name} Lv${theirs.lvl}). Trade your ${monName(mine)} for it?`);
  send({t:'ready',ok});if(!ok)return end('You declined. Nothing was traded.');
  await say('Waiting for your friend to confirm...',{auto:1});
  const rd=await nextData(180000,['ready']);if(!rd)return end('The connection was lost. Nothing was traded.');if(rd.t==='quit'||!rd.ok)return end('Your friend declined. Nothing was traded.');
  // 3. two-step commit
  const lead=G.gid<offer.gid,partner=offer.gid,partnerName=offer.from;
  const journal=tid=>{mine.tk=tid;G.tradeJournal={tid,role:lead?'L':'F',state:'prepared',partner,partnerName,mine:JSON.parse(JSON.stringify(mine)),theirs};writeSave('manual');}; // save BEFORE the trade
  const lost='The connection dropped, so the trade was cancelled. You kept your Wyldkin.';
  if(lead){const tid=G.gid+'-'+partner+'-'+Date.now().toString(36);journal(tid);send({t:'prepare',tid});
    const pr=await nextData(12000,['prepared']);
    if(!pr||pr.t!=='prepared'||pr.tid!==tid){clearTag(tid);tradeLogAdd(tid,partner,'aborted');G.tradeJournal=null;writeSave('manual');return end(lost);}
    G.tradeJournal.state='committed';swapNow(G.tradeJournal);writeSave('manual');send({t:'commit',tid});     // swap + save together
    await tradeScene(mine,theirs,partnerName);
    const dn=await nextData(12000,['done']);
    if(dn&&dn.t==='done'){tradeLogAdd(tid,partner,'completed');G.tradeJournal=null;writeSave('manual');return end();}   // save AFTER it's fully done
    return end(`The trade finished on your side, but the connection dropped before ${partnerName}'s game confirmed. Next time you both open NEARBY TRADE, their game will finish it automatically.`);}
  else{const pp=await nextData(12000,['prepare']);if(!pp||pp.t!=='prepare')return end(lost);
    journal(pp.tid);send({t:'prepared',tid:pp.tid});
    const cm=await nextData(15000,['commit']);
    if(!cm||cm.t!=='commit'){return end(`The connection dropped at the last second, so this trade is on hold and you still have ${monName(mine)}. Next time you and ${partnerName} open NEARBY TRADE, both games will settle it the same way.`);}
    swapNow(G.tradeJournal);tradeLogAdd(pp.tid,partner,'completed');G.tradeJournal=null;writeSave('manual');send({t:'done',tid:pp.tid});
    await tradeScene(mine,theirs,partnerName);return end();}
}
