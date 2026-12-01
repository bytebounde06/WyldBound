'use strict';
// ===================== COLOR =====================
function hex2rgb(h){h=h.replace('#','');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
function rgb2hsl([r,g,b]){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0,l=(mx+mn)/2;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6;}return[h,s,l];}
function hsl2rgb([h,s,l]){h=((h%1)+1)%1;s=Math.max(0,Math.min(1,s));l=Math.max(0,Math.min(1,l));if(s===0)return[l*255,l*255,l*255].map(Math.round);const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;const f=t=>{t=((t%1)+1)%1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};return[f(h+1/3),f(h),f(h-1/3)].map(v=>Math.round(v*255));}
function adj(rgb,dl,ds=0,dh=0){const[h,s,l]=rgb2hsl(rgb);return hsl2rgb([h+dh,s+ds,l+dl]);}
function mix(a,b,t){return a.map((v,i)=>Math.round(v+(b[i]-v)*t));}
function css(rgb){return`rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;}
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}

// ===================== CREATURE SPRITES (part-shaded) =====================
const SPR=64,SPRK=2,SPRX=SPR*SPRK; // sprites are designed on a 64 grid and rendered at 2x detail
const DECOR_COL={Normal:'#8a6848',Fire:'#ffc030',Water:'#3878d0',Grass:'#48a840',Electric:'#fff060',Ice:'#e0f8ff',Fighting:'#e04040',Poison:'#c870e8',Ground:'#a07030',Flying:'#f4f4ff',Psychic:'#ff5898',Bug:'#504028',Rock:'#8a7850',Ghost:'#c0a8ff',Dragon:'#f0e0a0',Dark:'#383038',Steel:'#d0d8e8'};
const IRIS=['#d03030','#3060d0','#30a050','#a040c0','#e0a020','#e06020','#20a0a0','#603020'];
const SHINY=new Set(['Steel','Ice','Water','Dragon','Psychic']);
const SPRITES={};
function hueToward(h,t,a){let d=t-h;if(d>.5)d-=1;if(d<-.5)d+=1;return h+d*a;}
function makeRamp(rgb){const[h,s,l]=rgb2hsl(rgb);return[
  hsl2rgb([hueToward(h,.7,.12),Math.min(1,s*1.05+.05),Math.max(.06,l-.34)]),
  hsl2rgb([hueToward(h,.7,.06),Math.min(1,s*1.03),Math.max(.1,l-.17)]),
  rgb,
  hsl2rgb([hueToward(h,.15,.05),s*.95,Math.min(.95,l+.1)]),
  hsl2rgb([hueToward(h,.15,.1),s*.8,Math.min(.97,l+.2)])];}
function genSprite(sp,fem){
  const K=SPRK,N=SPR*K,Lb=new Uint8Array(N*N),Pt=new Uint16Array(N*N);let pid=0;const eyes=[],mouths=[],dots=[];
  const inb=(x,y)=>x>=0&&y>=0&&x<N&&y<N;const get=(x,y)=>inb(x,y)?Lb[y*N+x]:0,gp=(x,y)=>inb(x,y)?Pt[y*N+x]:0;
  const put=(x,y,l,m,p)=>{if(!inb(x,y))return;const i=y*N+x;if(m===1){if(Lb[i])Lb[i]=l;return;}if(m===2&&Lb[i])return;Lb[i]=l;Pt[i]=p;};
  const np=o=>o&&o.p?o.p:++pid;
  const ellR=(cx,cy,rx,ry,l,o)=>{o=o||{};if(rx<.5||ry<.5)return 0;const p=o.m===1?0:np(o);for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1)put(x,y,l,o.m,p);}return p;};
  const rellR=(cx,cy,rx,ry,a,l,o)=>{o=o||{};const p=o.m===1?0:np(o);const R=Math.max(rx,ry),c=Math.cos(a),s=Math.sin(a);for(let y=Math.floor(cy-R);y<=cy+R;y++)for(let x=Math.floor(cx-R);x<=cx+R;x++){const px=x+.5-cx,py=y+.5-cy;const u=(px*c+py*s)/rx,v=(-px*s+py*c)/ry;if(u*u+v*v<=1)put(x,y,l,o.m,p);}return p;};
  const capR=(x1,y1,x2,y2,r,l,o)=>{o=o||{};const p=o.m===1?0:np(o);const mnx=Math.floor(Math.min(x1,x2)-r),mxx=Math.max(x1,x2)+r,mny=Math.floor(Math.min(y1,y2)-r),mxy=Math.max(y1,y2)+r;const dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy||1;for(let y=mny;y<=mxy;y++)for(let x=mnx;x<=mxx;x++){const px=x+.5,py=y+.5;let t=((px-x1)*dx+(py-y1)*dy)/L2;t=Math.max(0,Math.min(1,t));const rr=o.r2!=null?r+(o.r2-r)*t:r;const ex=x1+t*dx-px,ey=y1+t*dy-py;if(ex*ex+ey*ey<=rr*rr)put(x,y,l,o.m,p);}return p;};
  const triR=(ax,ay,bx,by,cx,cy,l,o)=>{o=o||{};const p=o.m===1?0:np(o);const mnx=Math.floor(Math.min(ax,bx,cx)),mxx=Math.max(ax,bx,cx),mny=Math.floor(Math.min(ay,by,cy)),mxy=Math.max(ay,by,cy);const ar=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(ar)<.01)return p;for(let y=mny;y<=mxy;y++)for(let x=mnx;x<=mxx;x++){const px=x+.5,py=y+.5;const w0=((bx-px)*(cy-py)-(cx-px)*(by-py))/ar,w1=((cx-px)*(ay-py)-(ax-px)*(cy-py))/ar,w2=1-w0-w1;if(w0>=0&&w1>=0&&w2>=0)put(x,y,l,o.m,p);}return p;};
  const sc=o=>o&&o.r2!=null?Object.assign({},o,{r2:o.r2*K}):o;
  const ell=(cx,cy,rx,ry,l,o)=>ellR(cx*K,cy*K,rx*K,ry*K,l,o);
  const rell=(cx,cy,rx,ry,a,l,o)=>rellR(cx*K,cy*K,rx*K,ry*K,a,l,o);
  const cap=(x1,y1,x2,y2,r,l,o)=>capR(x1*K,y1*K,x2*K,y2*K,r*K,l,sc(o));
  const tri=(ax,ay,bx,by,cx,cy,l,o)=>triR(ax*K,ay*K,bx*K,by*K,cx*K,cy*K,l,o);

  // ---- wings: real feathered wings (bird) and boned membrane wings (bat / dragon) ----
  const rad=(x,y,a,d)=>[x+Math.cos(a)*d,y+Math.sin(a)*d];
  function feather(x,y,a,len,w,l,o){const[c1,c2]=rad(x,y,a,len*.5);return rell(c1,c2,len*.5,w,a,l,o);}
  function featherWing(sx,sy,L,o={}){const m=o.behind?{m:2}:undefined;const fl=o.flip?-1:1;const A_=a=>fl>0?a:Math.PI-a;const aArm=o.arm!=null?o.arm:-.85,n=o.n||5;
    const[wx,wy]=rad(sx,sy,A_(aArm),L*.4);
    for(let i=n-1;i>=0;i--){const u=i/(n-1);feather(wx,wy,A_(-1.3+u*1.15+(o.tilt||0)),L*(.7-u*.28),1.3+st*.2,57,m);}
    for(let i=0;i<4;i++){const t=.15+i*.27;const px=sx+(wx-sx)*t,py=sy+(wy-sy)*t;feather(px,py,A_(-.12+i*.05+(o.tilt||0)*.5),L*(.36+i*.06),1.35+st*.15,56,m);}
    const mx=(sx+wx)/2,my=(sy+wy)/2;rell(mx+fl,my,L*.25,2.4+st*.4,A_(aArm),1,m);rell(mx+2.5*fl,my+1.2,L*.22,1.9+st*.3,A_(aArm+.15),56,m);
    if(!o.behind)for(let i=0;i<3;i++){const t=.25+i*.25;const px=sx+(wx-sx)*t+2.5*fl,py=sy+(wy-sy)*t+2.2;cap(px-1,py,px+1,py+.6,.35,6,{m:1});}
    return[wx,wy];}
  function foldedWing(sx,sy,L,o={}){const m=o.behind?{m:2}:undefined;
    for(let i=0;i<3;i++)feather(sx+L*.42,sy+L*.08+i*.9,.16-i*.12,L*.55,1.2+st*.15,57,m);
    rell(sx+L*.3,sy+L*.1,L*.42,L*.2,.16,56,m);rell(sx+L*.12,sy+L*.02,L*.24,L*.15,.1,1,m);
    if(!o.behind)for(let r_=0;r_<2;r_++)for(let i=0;i<3;i++){const px=sx+L*(.08+i*.15+r_*.1),py=sy+L*(.1+r_*.11);cap(px-1,py,px+1,py+.5,.35,6,{m:1});}}
  function batWing(sx,sy,L,o={}){const m=o.behind?{m:2}:{};const l=o.l||3;const fl=o.flip?-1:1;const A_=a=>fl>0?a:Math.PI-a;const[wx,wy]=rad(sx,sy,A_(o.arm!=null?o.arm:-1.15),L*.4);
    const angs=[-1.45,-.95,-.45],lens=[.62,.66,.5];const tips=angs.map((a,i)=>rad(wx,wy,A_(a+(o.tilt||0)),L*lens[i]));
    const base=[sx+fl*L*.55,sy+L*.12];const pts=[...tips,base];const p=++pid;
    for(let i=0;i<pts.length-1;i++){const[a1,b1]=pts[i],[a2,b2]=pts[i+1];const ix=wx+((a1+a2)/2-wx)*.72,iy=wy+((b1+b2)/2-wy)*.72;
      triR(wx*K,wy*K,a1*K,b1*K,ix*K,iy*K,l,Object.assign({p},m));triR(wx*K,wy*K,ix*K,iy*K,a2*K,b2*K,l,Object.assign({p},m));}
    triR(sx*K,sy*K,wx*K,wy*K,base[0]*K,base[1]*K,l,Object.assign({p},m));
    if(!o.behind){cap(sx,sy,wx,wy,1.1+st*.15,1);tips.forEach(([tx_,ty_])=>cap(wx,wy,tx_,ty_,.55,6,{m:1}));ell(wx,wy,1.3,1.3,1);tri(wx-1,wy,wx+1,wy,wx-.5,wy-2.5,8);}
    return[wx,wy];}
  const get64=(x,y)=>get(Math.floor(x*K+K/2),Math.floor(y*K+K/2));
  const fr=mulberry32(sp.seed);const pick=a=>a[Math.floor(fr()*a.length)];
  const f={bw:.88+fr()*.3,bh:.88+fr()*.3,hs:.9+fr()*.25,ear:pick(['point','round','long','none','point','horn','floppy','tuft']),tail:pick(['long','short','bushy','long','curl','club','tuft']),
    belly:fr()<.75,snout:fr()<.65,eye:pick(['round','round','almond','angry','sleepy','big']),iris:pick(IRIS),pat:pick(['none','none','stripes','spots','tip','mask','back','socks']),
    cheek:fr()<.3,fang:fr()<.35,mane:fr()<.3,neck:fr(),spikes:fr()<.4,whisk:fr()<.25};
  const scales=sp.stages>=3?[.62,.8,.98]:sp.stages===2?[.72,.98]:[.95];
  const s=(scales[sp.stage]||.98)*(sp.rar==='L'||sp.rar==='M'?1.02:1);
  const st=Math.min(2,sp.stage+(sp.stages===2&&sp.stage===1?1:0)+(sp.stages===1?1:0));
  const T1=sp.types[0],T2=sp.types[1];
  const D1=10+TYPES.indexOf(T1),D2=T2?10+TYPES.indexOf(T2):D1;
  const gy=61;let plan=sp.plan;
  const CN=conceptOf(sp);Object.assign(f,CN.f);
  const sexLock=speciesSex(sp);const femLook=!!fem||sexLock==='f';const femShift=!!fem&&!sexLock;fem=femLook;
  if(CN.plan&&!(sp.early&&sp.stage<2))plan=CN.plan;
  if(sp.early&&sp.stage===0)plan='larva';if(sp.early&&sp.stage===1)plan='pupa';
  // faces: concept first, then type, then a per-species roll (so even family members differ a little)
  {const nr=mulberry32(hashStr(sp.name)+7);const np_=a=>a[Math.floor(nr()*a.length)];
   const tEye={Ghost:['glow','glow','hollow'],Bug:['compound','compound','big'],Steel:['visor','round'],Dark:['slit','angry','almond'],Psychic:['almond','sleepy','glow'],Fighting:['angry','angry','round'],Fairy:['big','happy']}[T1];
   f.eye=CN.eye||(nr()<.6&&tEye?np_(tEye):np_(['round','almond','angry','sleepy','big','beady','happy','slit','round','big']));
   f.mouth=CN.mouth||np_(['smile','line','smile','w','fangs','grin','o','frown','tongue','smile']);
   f.brow=CN.brow||(f.eye==='angry'||T1==='Fighting'||T1==='Dark'?'angry':nr()<.12?'worried':null);
   if(f.mouth==='fangs')f.fang=true;}
  // ---- individuality: every species gets its own proportions, pose, markings and a couple of signature features ----
  const nr2=mulberry32(hashStr(sp.name)+99);const pk2=a=>a[Math.floor(nr2()*a.length)];
  f.bw*=.8+nr2()*.45;f.bh*=.82+nr2()*.4;f.hs*=.85+nr2()*.38;let legMul=CN.legs?1:.78+nr2()*.55;
  {const r=nr2();
   if(plan==='quad'&&CN.pose==='sit')plan='sitq';else if(plan==='quad'&&!CN.side&&CN.pose!=='stand'){if(r<.3&&!CN.legs)plan='sitq';else if(r<.45){f.bw*=1.25;f.bh*=.82;legMul*=.7;}}
   else if(plan==='biped'){if(r<.3){f.hs*=1.3;f.bw*=.88;legMul*=.7;f.chibi=1;}else if(r<.55){f.bw*=1.35;f.hs*=.85;f.hulk=1;}else if(r<.75){f.bh*=1.2;f.bw*=.82;legMul*=1.3;}}
   else if(plan==='blob'||plan==='floater'){if(r<.35){f.bh*=1.25;f.bw*=.85;}else if(r<.6){f.bw*=1.25;f.bh*=.85;}}}
  if(!CN.f.pat)f.pat=pk2(['none','stripes','spots','tip','mask','back','socks','tiger','diamonds','chevron','star','freckles','bolt','heart','split','none']);
  // signature features: family keeps its base feature, each evolution adds one more
  {const TP={Fire:['flametip','embers','flamecrest'],Water:['finhead','bubbles','fintail'],Grass:['leaftail','flowerear','leafcollar'],Electric:['boltmark','zapears','antennae'],
     Ice:['icicles','frostcollar','crystals'],Rock:['rocks','hornsingle','armor'],Steel:['bolts','armor','hornsingle'],Psychic:['gem','orbs','starmark'],Ghost:['wisptail','orbs','collar'],
     Dark:['collar','scar','shoulderspikes'],Dragon:['crest','wingsmall','shoulderspikes'],Fighting:['headband','scar','chestfluff'],Poison:['spots2','drips','collar'],Bug:['antennae','backfin','wingsmall'],
     Flying:['wingsmall','crest','fluffruff'],Ground:['claws','rocks','hornsingle'],Normal:['collar','chestfluff','cheektufts']};
   const gen=['tailtip','chestfluff','cheektufts','backfin','hornsingle','antennae','collar','crest','legbands','curl','tailtip','cheektufts'];
   const fr3=mulberry32(sp.seed+313);const pool=(TP[T1]||[]).concat(TP[T2]||[],gen);const pickF=()=>pool[Math.floor(fr3()*pool.length)];
   const auto=[];const want=(CN.x.length>=2?0:1)+Math.max(0,st-(CN.x.length>=3?1:0));
   for(let i=0;i<8&&auto.length<want;i++){const k=pickF();if(!CN.x.includes(k)&&!auto.includes(k))auto.push(k);}
   if(nr2()<.5){const k=pk2(gen);if(!CN.x.includes(k)&&!auto.includes(k))auto.push(k);}
   CN.x=CN.x.concat(auto);f.tipShape=pk2(['flame','leaf','heart','star','ball','fork','feather','spade']);}
  let A={};
  // label ids: 1 body 2 belly 3 accent 6 dark 7 inner(pink) 8 ivory/beak 9 white
  const ACC=T2?3:3;
  const addEye=(x,y,r,front)=>eyes.push({x,y,r:Math.max(1.6,r),front});
  const eR=b=>b*(1.2-.3*(st/2))*(f.eye==='big'?1.25:1);
  function earsF(hcx,hcy,hr,front,hp){
    const e=f.ear;if(e==='none')return;const offs=front?[-.55,.55]:[.1,.62];
    offs.forEach((o,k)=>{const ex=hcx+o*hr,ey=hcy-hr*.62;const back=!front&&k===0;
      if(e==='point'){const p=tri(ex-hr*.34,ey+2,ex+hr*.34,ey+2,ex+o*2.5,ey-hr*.8-1,1);tri(ex-hr*.16,ey+1.5,ex+hr*.16,ey+1.5,ex+o*2,ey-hr*.55,7,{m:1});}
      else if(e==='round'){ell(ex,ey-hr*.12,hr*.34,hr*.34,1);ell(ex,ey-hr*.1,hr*.18,hr*.18,7,{m:1});}
      else if(e==='long'){rell(ex+o*2,ey-hr*.6,hr*.24+.5,hr*.78,o*.45,1);rell(ex+o*2,ey-hr*.55,hr*.1+.3,hr*.55,o*.45,7,{m:1});}
      else if(e==='floppy'){rell(ex+o*hr*.5,ey+hr*.2,hr*.22+.6,hr*.6,-o*1.1,1);}
      else if(e==='tuft'){tri(ex-hr*.3,ey+2,ex+hr*.3,ey+2,ex+o*4,ey-hr*.5,1);tri(ex-hr*.1,ey-hr*.2,ex+hr*.25,ey-hr*.2,ex+o*5,ey-hr*.75,1,{p:pid});}
      else if(e==='horn'){cap(ex,ey+1,ex+o*3,ey-hr*.55-st*2,1.4+st*.3,8,{r2:.5});}
      else if(e==='mouse'){ell(ex+o*2,ey-hr*.15,hr*.55,hr*.55,1);ell(ex+o*2,ey-hr*.12,hr*.34,hr*.34,7,{m:1});}
      else if(e==='fox'||e==='lynx'){const p=tri(ex-hr*.42,ey+2,ex+hr*.42,ey+2,ex+o*3,ey-hr*1.05-1,1);tri(ex-hr*.2,ey+1.5,ex+hr*.2,ey+1.5,ex+o*2.5,ey-hr*.7,e==='fox'?2:7,{m:1});if(e==='lynx')cap(ex+o*3,ey-hr*1.05,ex+o*4,ey-hr*1.5-1,.5,6);}
      else if(e==='bear'){ell(ex,ey,hr*.26,hr*.26,1);ell(ex,ey+.3,hr*.13,hr*.13,7,{m:1});}
      else if(e==='pig'){tri(ex-hr*.28,ey+2,ex+hr*.28,ey+2,ex+o*4,ey-hr*.3,1);tri(ex-hr*.12,ey+1.5,ex+hr*.14,ey+1.5,ex+o*3.2,ey-hr*.12,7,{m:1});}
      else if(e==='elephant'){rell(ex+o*hr*.5+(front?0:3),ey+hr*.45,hr*.62,hr*.8,o*.3,1,{m:2});}
      else if(e==='monkey'){ell(ex+o*hr*.45,ey+hr*.45,hr*.3,hr*.34,1,{m:2});ell(ex+o*hr*.45,ey+hr*.45,hr*.17,hr*.2,2,{m:1});}});
  }
  function foot(x,y,r){const p=ell(x,y,r+1,r*.8,1);dots.push([x-r*.5,y+r*.2],[x+r*.1,y+r*.25]);return p;}
  function tailF(tx,ty,len,thick){
    const t=f.tail;let ex=tx+len*.5,ey=ty-len;
    if(t==='none')return[tx,ty];
    if(t==='thin'){cap(tx,ty,tx+len*.55,ty-len*.15,.9,1,{r2:.6});cap(tx+len*.55,ty-len*.15,tx+len*.85,ty-len*.75,.6,1,{p:pid});return[tx+len*.85,ty-len*.75];}
    if(t==='puff'){ell(tx+1.5,ty-1,thick*1.6+1,thick*1.6+1,9);return[tx+1.5,ty-2];}
    if(t==='horse'){const p=cap(tx,ty-1,tx+len*.45,ty+len*.15,thick*1.1,3);cap(tx+len*.4,ty+len*.1,tx+len*.5,ty+len*.75,thick*.9,3,{p,r2:thick*.4});return[tx+len*.4,ty];}
    if(t==='ring'){cap(tx,ty,ex,ey,thick*1.15,1,{r2:thick*.8});for(let i=1;i<4;i++){const u=i/4;ell(tx+(ex-tx)*u,ty+(ey-ty)*u,thick*1.25,thick*.55,6,{m:1});}return[ex,ey];}
    if(t==='fox'){const p=rell(tx+len*.3,ty-len*.5,thick*2.1+1.5,len*.62,.55,1);rell(tx+len*.55,ty-len*.98,thick*1.3+.6,len*.22,.55,9,{m:1});return[tx+len*.5,ty-len*.95];}
    if(t==='bolt'){let x=tx,y=ty;const p=++pid;for(let i=0;i<3;i++){const nx=x+(i%2?-3:5),ny=y-4.5;cap(x,y,nx,ny,thick*1.1,1,{p});x=nx;y=ny;}tri(x-3,y,x+3,y,x+2,y-6,1,{p});return[x,y];}
    if(t==='bushy'){rell(tx+len*.25,ty-len*.5,thick*1.8+1,len*.6,.5,1);ex=tx+len*.45;ey=ty-len*.95;}
    else if(t==='curl'){cap(tx,ty,tx+len*.5,ty-len*.7,thick,1,{r2:thick*.8});ell(tx+len*.3,ty-len*.85,thick*1.6,thick*1.6,1);ell(tx+len*.3,ty-len*.85,thick*.6,thick*.6,1,{p:pid});ex=tx+len*.3;ey=ty-len;}
    else if(t==='club'){cap(tx,ty,ex,ey,thick*.8,1);ell(ex,ey,thick*1.9,thick*1.7,1);}
    else if(t==='tuft'){cap(tx,ty,ex,ey,thick*.7,1,{r2:thick*.5});rell(ex,ey,thick*1.6,thick*2.6,.5,f.pat==='tip'?3:1);}
    else if(t==='short'){cap(tx,ty,tx+len*.35,ty-len*.4,thick*1.2,1,{r2:thick*.7});ex=tx+len*.35;ey=ty-len*.4;}
    else cap(tx,ty,ex,ey,thick,1,{r2:thick*.55});
    if(f.pat==='tip'&&t!=='tuft')ell(ex,ey,thick*1.3,thick*1.3,3,{m:1});
    return[ex,ey];
  }
  // ---- legs & feet that suit the creature ----
  const nmL=sp.name.toLowerCase();
  const LS=CN.legStyle||(
    /mare|steed|foal|stag|hart|buck|fawn|deer|antler|goat|bull|charge|rhino|wool|fleece|ram|barbelle|camel|hump|myst/.test(nmL)?'hoof':
    /tusk|trunk|bear|ursa|grizz|cub$|turtle|shell|terravast|ironfort|sumo|slumbear|tortoise/.test(nmL)||plan==='turtle'||(f.bw>1.3&&plan==='quad')?'stout':
    /geck|lizard|chamel|tyrant|draglet|toad|frog|bogking|croc|drake|wyrm/.test(nmL)||plan==='drake'?'reptile':
    /brawl|grapp|titan|maul|brute|kick|sumo|fist|punch|champ|yeti/.test(nmL)||(plan==='biped'&&(T1==='Fighting'||f.hulk))?'muscle':
    /diva|dancer|queen|belle|psychant|lily|ribbon|nurse|fairy/.test(nmL)||(plan==='biped'&&T1==='Fairy')?'slender':
    /pup|hound|wolf|fang|kit$|cat$|lynx|vix|fox|paw$|coon|mongo|sleek/.test(nmL)?'runner':'paw');
  const legNone=plan==='golem'&&(sp.stage===0||/pebb|rubbl|boulder|stone/.test(nmL))&&!/titan|colossus|frostus|ferrus|granitus|glaciron/.test(nmL);
  legMul*={hoof:1.35,runner:1.2,paw:.9,stout:.72,reptile:.68,muscle:1,slender:1.2}[LS]||1;
  const legs=(CN.legs||sp.legs||1)*legMul;
  // leg(xHip,yHip,xFoot,yFoot,r): one leg + foot in the creature's style
  function leg(x1,y1,x2,y2,r){const L=y2-y1;const kn=(fem&&LS!=='stout')?.85:1;
    if(LS==='hoof'){const r2=r*.62*kn;cap(x1,y1,x1+(x2-x1)*.5,y1+L*.5,r*.85*kn,1);cap(x1+(x2-x1)*.5,y1+L*.5,x2,y2-1.4,r2,1,{p:pid});const hw=r2+.7;tri(x2-hw,y2-1.8,x2+hw,y2-1.8,x2-hw-.4,y2,58);tri(x2+hw,y2-1.8,x2+hw+.4,y2,x2-hw-.4,y2,58);return;}
    if(LS==='runner'){const kx=x1-1.2,ky=y1+L*.42,hx_=x1+1.2,hy_=y1+L*.72;cap(x1,y1,kx,ky,r*.95*kn,1);cap(kx,ky,hx_,hy_,r*.62*kn,1,{p:pid});cap(hx_,hy_,x2-1,y2-1,r*.55*kn,1,{p:pid});ell(x2-1.6,y2-1,r*.8+.6,r*.55,1);dots.push([x2-2.6,y2-.6],[x2-1.4,y2-.4]);return;}
    if(LS==='stout'){const rr=r*1.35;cap(x1,y1,x2,y2-1,rr,1);ell(x2,y2-1,rr*1.15,rr*.55,1);for(let i=-1;i<=1;i++)ell(x2+i*rr*.55-.3,y2-.6,.75,.6,45,{m:1});return;}
    if(LS==='reptile'){const kx=x1-r*1.3,ky=y1+L*.35;cap(x1,y1,kx,ky,r*.95,1);cap(kx,ky,x2-r,y2-1,r*.75,1,{p:pid});ell(x2-r,y2-1,r*.9+.4,r*.45,1);for(let i=0;i<3;i++)tri(x2-r-2.2+i*1.4,y2-.6,x2-r-1.4+i*1.4,y2-.6,x2-r-2.6+i*1.4,y2+.6,45);return;}
    if(LS==='muscle'){ell(x1,y1+L*.25,r*1.35,L*.32,1);cap(x1,y1+L*.45,x2,y2-1.5,r*1.05,1,{p:pid});ell(x1-.4,y1+L*.68,r*.95,L*.16,1,{p:pid});ell(x2-.5,y2-1,r*1.3,r*.7,3);cap(x1-r*.5,y1+L*.2,x1-r*.2,y1+L*.38,.35,6,{m:1});return;}
    if(LS==='slender'){cap(x1,y1,x2,y2-1.5,r*.62,1,{r2:r*.45});tri(x2-r*.6-1.4,y2,x2+r*.5,y2,x2-.2,y2-2.2,fem?44:3);return;}
    cap(x1,y1,x2,y2-1,r,1);foot(x2-.5,y2-1.2,r);}
  function birdLeg(x,y1,y2){cap(x,y1,x,y2-.8,.6,48);cap(x,y2-.8,x-2.6,y2-.2,.45,48);cap(x,y2-.8,x-1,y2,.45,48);cap(x,y2-.8,x+1.4,y2-.3,.4,48);}
  if(plan==='quad'||plan==='mole'){
    const mole=plan==='mole';const legH=(mole?3.5:7)*s*legs,rx=13*s*f.bw*(mole?1.1:1),ry=8*s*f.bh*(mole?1.15:1),bcx=34,bcy=gy-legH-ry*.7;
    const hr=(6+2.5*s)*f.hs;const hcx=bcx-rx*.82,hcy=bcy-ry*(mole?.35:.85)-hr*.25;
    A={back:[bcx+rx*.1,bcy-ry],head:[hcx,hcy-hr*.9],face:[hcx,hcy],body:[bcx,bcy,rx,ry],hr};
    A.tail=tailF(bcx+rx*.85,bcy-ry*.2,(f.tail==='short'?7:13)*s*1.2,(1.7+st*.3)*s+.5);
    const lr=(2.3+st*.5)*s+.6;
    [bcx-rx*.55+3,bcx+rx*.55+3].forEach(x=>{leg(x,bcy,x+1,gy,lr);});
    const bp=ell(bcx,bcy,rx,ry,1);
    if(f.mane||st===2&&f.spikes){for(let i=0;i<4+st;i++)ell(bcx-rx*.55+i*rx*.25,bcy-ry*.85+Math.sin(i)*1,2.4+st*.4,2.4+st*.4,f.mane?3:1,{p:bp});}
    [bcx-rx*.6,bcx+rx*.5].forEach(x=>{leg(x,bcy+ry*.5,x-1,gy,lr);});
    if(f.belly)ell(bcx-2,bcy+ry*.5,rx*.72,ry*.48,2,{m:1});
    if(f.pat==='stripes')for(let i=0;i<3;i++)cap(bcx-rx*.2+i*rx*.3,bcy-ry,bcx-rx*.1+i*rx*.3,bcy-ry*.2,1.1,3,{m:1});
    if(f.pat==='spots')for(let i=0;i<4;i++)ell(bcx-rx*.5+i*rx*.33,bcy-ry*.35+(i%2)*2.5,1.6,1.4,3,{m:1});
    if(f.pat==='back')ell(bcx+1,bcy-ry*.75,rx*.85,ry*.45,3,{m:1});
    if(f.pat==='socks')ell(bcx,gy-2,rx*1.2,2.8,3,{m:1});
    if(f.neck>.6&&!mole)cap(hcx+2,hcy+2,bcx-rx*.6,bcy-ry*.2,hr*.55,1);
    const hp=ell(hcx,hcy,hr,hr*.95,1);
    if(f.mane&&st>=1){for(let i=0;i<5;i++){const a=-.6+i*.55;ell(hcx+Math.cos(a)*hr*.95+2,hcy+Math.sin(a)*hr*.95,hr*.42,hr*.42,3,{p:hp-0||undefined});}ell(hcx,hcy,hr*.92,hr*.88,1,{p:hp});}
    if(f.snout||mole){const sl=mole?.95:.75;ell(hcx-hr*sl,hcy+hr*.3,hr*(mole?.65:.55),hr*.4,f.belly?2:1,{p:hp});ell(hcx-hr*(sl+.48),hcy+hr*.15,1.5,1.2,6,{m:1});mouths.push({x:hcx-hr*.85,y:hcy+hr*.62,w:hr*.5,side:1});}
    else mouths.push({x:hcx-hr*.6,y:hcy+hr*.45,w:hr*.4,side:1});
    if(f.snoutLong&&!mole){ell(hcx-hr*1.15,hcy+hr*.38,hr*.55,hr*.3,f.belly?2:1,{p:hp});ell(hcx-hr*1.62,hcy+hr*.3,1.6,1.3,6,{m:1});}
    if(f.pig){ell(hcx-hr*1.05,hcy+hr*.3,hr*.3,hr*.36,7,{p:hp});dots.push([hcx-hr*1.1,hcy+hr*.18],[hcx-hr*1.1,hcy+hr*.45]);}
    if(f.pat==='mask')ell(hcx-hr*.3,hcy-hr*.1,hr*.55,hr*.3,f.pat==='mask'&&CN.x.includes('whiskers')?6:3,{m:1});
    if(f.cheek)ell(hcx-hr*.15,hcy+hr*.35,hr*.22,hr*.15,7,{m:1});
    earsF(hcx,hcy,hr,false,hp);
    addEye(hcx-hr*.35,hcy-hr*.12,eR(hr*.22+.9),false);
  } else if(plan==='biped'){
    const legH=7*s*legs,rx=8*s*f.bw+1,ry=11*s*f.bh,tcx=33,tcy=gy-legH-ry*.75;
    const hr=(6.5+2.5*s)*f.hs;const hcx=tcx-1,hcy=tcy-ry*.9-hr*.55;
    A={back:[tcx+rx*.6,tcy-ry*.5],head:[hcx,hcy-hr],face:[hcx,hcy],body:[tcx,tcy,rx,ry],hr,front:1};
    if(f.tail!=='short')A.tail=tailF(tcx+rx*.6,tcy+ry*.4,10*s,1.8*s+.5);else A.tail=[tcx+rx,tcy];
    const lr=(2.4+st*.5)*s+.6;
    cap(tcx+rx*.6,tcy-ry*.3,tcx+rx*1.25,tcy+ry*.25,lr*.85,1);
    leg(tcx-rx*.45,tcy+ry*.6,tcx-rx*.55,gy,lr);leg(tcx+rx*.45,tcy+ry*.6,tcx+rx*.55,gy,lr);
    const tp=ell(tcx,tcy,rx,ry,1);
    if(f.belly)ell(tcx,tcy+ry*.15,rx*.62,ry*.7,2,{m:1});
    if(f.pat==='stripes')for(let i=0;i<3;i++)cap(tcx-rx,tcy-ry*.3+i*4,tcx-rx*.5,tcy-ry*.3+i*4,1,3,{m:1});
    if(T1==='Fighting'||T2==='Fighting')cap(tcx-rx,tcy+ry*.2,tcx+rx,tcy+ry*.2,1.3,D1===16?D1:16,{m:1});
    cap(tcx-rx*.6,tcy-ry*.3,tcx-rx*1.3,tcy+ry*.2,lr*.85,1);ell(tcx-rx*1.38,tcy+ry*.28,lr*1.05,lr,1);
    A.arm=[tcx-rx*1.1,tcy];
    const hp=ell(hcx,hcy,hr,hr*.92,1);
    if(f.snout)ell(hcx,hcy+hr*.48,hr*.52,hr*.34,2,{p:hp});
    if(f.pat==='mask')ell(hcx,hcy-hr*.05,hr*.85,hr*.3,3,{m:1});
    if(f.cheek){ell(hcx-hr*.55,hcy+hr*.3,hr*.18,hr*.12,7,{m:1});ell(hcx+hr*.55,hcy+hr*.3,hr*.18,hr*.12,7,{m:1});}
    earsF(hcx,hcy,hr,true,hp);
    const g=hr*.38;addEye(hcx-g,hcy-hr*.08,eR(hr*.2+.8),true);addEye(hcx+g,hcy-hr*.08,eR(hr*.2+.8),true);
    mouths.push({x:hcx,y:hcy+hr*(f.snout?.62:.42),w:hr*.35,front:1});
  } else if(plan==='bird'||plan==='bat'){
    const bat=plan==='bat';const legH=5*s,rx=11*s*f.bw+1,ry=8*s*f.bh+1,bcx=35,bcy=gy-legH-ry-(bat?8:0);
    const hr=(5.5+2*s)*f.hs;const hcx=bcx-rx*.7,hcy=bcy-ry*.9-hr*.3;
    A={tail:[bcx+rx+4,bcy-2],back:[bcx+2,bcy-ry],head:[hcx,hcy-hr],face:[hcx,hcy],body:[bcx,bcy,rx,ry],hr,float:bat};
    if(bat){const wl=(15+st*5)*s+6;batWing(bcx+rx*.4,bcy-2,wl,{arm:-.75,tilt:.15});batWing(bcx-rx*.4,bcy-2,wl,{arm:-.75,tilt:.15,flip:1});}
    else{const tf=(6+st*3)*s+4;const nt=3+Math.min(st,2);for(let i=0;i<nt;i++){const a=-.42+i*(.6/(nt-1));feather(bcx+rx*.55,bcy-1+i*.6,a,tf*(1-Math.abs(i-(nt-1)/2)*.12),1.5+st*.2,i%2?57:56);}
      if(sp.rar==='L'||sp.rar==='M'){feather(bcx+rx*.6,bcy,-.15,tf*1.9,1.1,3);feather(bcx+rx*.6,bcy+1,.12,tf*1.6,1.1,57);}
      var spreadW=(sp.rar==='L'||sp.rar==='M'||st>=2||(st===1&&nr2()<.6)||(sp.stages===1&&nr2()<.5));
      if(spreadW)featherWing(bcx+2,bcy-ry*.6-1,(15+st*4)*s+5,{behind:1,arm:-.95,tilt:.1});
      birdLeg(bcx-2,bcy+ry*.7,gy);birdLeg(bcx+3,bcy+ry*.7,gy);}
    const bp=rell(bcx,bcy,rx,ry,-.2,1);
    if(f.belly)rell(bcx-3,bcy+ry*.35,rx*.65,ry*.55,-.2,2,{m:1});
    if(!bat){if(spreadW)featherWing(bcx-2,bcy-ry*.45,(16+st*4)*s+6,{arm:-.7,tilt:.15});else foldedWing(bcx-rx*.35,bcy-ry*.35,rx*1.6+2);}
    else{tri(bcx-rx*.5,bcy+ry*.6,bcx+rx*.5,bcy+ry*.6,bcx,bcy+ry+3,1);}
    const hp=ell(hcx,hcy,hr,hr,1);
    if(bat){tri(hcx-hr*.6,hcy-hr*.4,hcx-hr*.1,hcy-hr*.6,hcx-hr*.5,hcy-hr-4*s-2,1,{p:hp});tri(hcx+hr*.1,hcy-hr*.6,hcx+hr*.6,hcy-hr*.4,hcx+hr*.5,hcy-hr-4*s-2,1,{p:hp});
      addEye(hcx-hr*.4,hcy,eR(hr*.22+.6),true);addEye(hcx+hr*.35,hcy,eR(hr*.22+.6),true);mouths.push({x:hcx,y:hcy+hr*.5,w:hr*.4,front:1,fang:1});A.front=1;}
    else{const bl=3+3*s;tri(hcx-hr*.6,hcy-1.5,hcx-hr*.6,hcy+2.5,hcx-hr-bl,hcy+1.5,8);cap(hcx-hr*.7,hcy+1,hcx-hr-bl+1,hcy+1.4,.4,6,{m:1});
      if(nr2()<.55||st>=2){const nc=2+Math.min(st,1);for(let i=0;i<nc;i++)feather(hcx+hr*(.15+i*.25),hcy-hr*.75+i*.6,-1.15+i*.38,hr*.7+2+st*1.5-i,1.1,i%2?57:1);}
      if(f.pat==='mask'||f.pat==='back')ell(hcx-hr*.2,hcy-hr*.1,hr*.6,hr*.28,6,{m:1});
      addEye(hcx-hr*.35,hcy-hr*.12,eR(hr*.22+.9),false);}
    A.noEar=1;
  } else if(plan==='serpent'||plan==='drake'){
    const drake=plan==='drake';
    if(drake){const rx=12*s*f.bw+1,ry=7.5*s*f.bh+1,bcx=36,bcy=gy-8*s-ry*.6;
      const wl=(16+st*5)*s+6;if(CN.feathered)featherWing(bcx-1,bcy-ry*.6,wl,{arm:-1.15});else{batWing(bcx+3,bcy-ry*.7,wl,{behind:1,arm:-1.35,tilt:-.1});batWing(bcx-2,bcy-ry*.55,wl,{arm:-1.0,tilt:.2});}
      A.tail=tailF(bcx+rx*.8,bcy,14*s,2.2*s+.5);
      [bcx-rx*.5+3,bcx+rx*.5+3].forEach(x=>leg(x,bcy,x+1,gy,2.4*s+.8));
      const bp=ell(bcx,bcy,rx,ry,1);ell(bcx-2,bcy+ry*.45,rx*.75,ry*.45,2,{m:1});
      for(let i=0;i<4;i++)cap(bcx-rx*.5+i*rx*.3,bcy+ry*.2,bcx-rx*.5+i*rx*.3,bcy+ry*.85,.5,1,{m:1});
      [bcx-rx*.6,bcx+rx*.5].forEach(x=>{leg(x,bcy,x-1,gy,2.6*s+.8);});
      const nx=bcx-rx*.85,ny=bcy-ry*1.4;cap(bcx-rx*.5,bcy-ry*.2,nx,ny,3*s+1,1);
      const hr=(5+2*s)*f.hs,hcx=nx-2,hcy=ny-hr*.6;const hp=ell(hcx,hcy,hr*1.1,hr*.85,1);ell(hcx-hr*.95,hcy+hr*.25,hr*.65,hr*.42,1,{p:hp});ell(hcx-hr*1.45,hcy+hr*.1,1.3,1,6,{m:1});
      A.back=[bcx+2,bcy-ry];A.head=[hcx,hcy-hr*.8];A.face=[hcx,hcy];A.hr=hr;A.body=[bcx,bcy,rx,ry];
      tri(hcx+hr*.2,hcy-hr*.6,hcx+hr*.9,hcy-hr*.4,hcx+hr*1.7+st,hcy-hr-2-st*2,8);
      mouths.push({x:hcx-hr*1.1,y:hcy+hr*.55,w:hr*.7,side:1,fang:f.fang});addEye(hcx-hr*.3,hcy-hr*.15,eR(hr*.2+.9),false);
    } else {
      const n=10,r0=(3+3*s);let pts=[];
      for(let i=0;i<n;i++){const t=i/(n-1);pts.push([46-t*20+Math.sin(t*Math.PI*1.6)*7*s,gy-4-t*30*s-st*2,r0*(.5+.55*t)]);}
      const bp=++pid;pts.forEach(([x,y,r])=>ell(x,y,r,r,1,{p:bp}));
      pts.forEach(([x,y,r],i)=>{ell(x-r*.35,y+r*.3,r*.55,r*.55,2,{m:1});if(f.pat==='stripes'&&i%2)ell(x,y,r*.95,r*.35,3,{m:1});if(f.pat==='spots'&&i%3===1)ell(x+r*.2,y-r*.3,r*.3,r*.3,3,{m:1});});
      const[lx,ly]=pts[n-1];const hr=(5+2.5*s)*f.hs;const hcx=lx-3,hcy=ly-hr*.6;
      const hp=ell(hcx,hcy,hr*1.15,hr*.85,1);ell(hcx-hr*.9,hcy+hr*.25,hr*.6,hr*.4,1,{p:hp});ell(hcx-hr*1.35,hcy+hr*.1,1.2,1,6,{m:1});
      A={tail:[pts[0][0]+2,pts[0][1]],back:[pts[5][0]+3,pts[5][1]-pts[5][2]],head:[hcx,hcy-hr*.8],face:[hcx,hcy],hr,body:[pts[4][0],pts[4][1],r0,r0]};
      tri(hcx+hr*.2,hcy-hr*.6,hcx+hr*.9,hcy-hr*.4,hcx+hr*1.6+st,hcy-hr-2-st*2,3);
      if(st>=1)for(let i=2;i<n-1;i+=2){const[x,y,r]=pts[i];tri(x+r*.3,y-r*.6,x+r*.9,y-r*.3,x+r*1.2,y-r-2,3);}
      mouths.push({x:hcx-hr*.9,y:hcy+hr*.55,w:hr*.7,side:1,fang:f.fang});addEye(hcx-hr*.3,hcy-hr*.15,eR(hr*.2+.9),false);
    }
    A.noEar=1;
  } else if(plan==='fish'){
    const fsh=CN.fish||['norm','norm','round','long','tall'][Math.floor(nr2()*5)];const fw_={round:.8,long:1.35,tall:.85,norm:1}[fsh],fh_={round:1.3,long:.65,tall:1.4,norm:1}[fsh];
    const rx=15*s*f.bw*fw_+1,ry=9.5*s*f.bh*fh_+1,bcx=31,bcy=38;
    A={tail:[bcx+rx+4,bcy],back:[bcx,bcy-ry],head:[bcx-rx*.6,bcy-ry*.6],face:[bcx-rx*.55,bcy-2],hr:ry*.8,body:[bcx,bcy,rx,ry],float:1};
    const tf=7+st*2;const tp=tri(bcx+rx*.75,bcy,bcx+rx+tf*s+3,bcy-tf*s-3,bcx+rx+tf*s+3,bcy+tf*s+3,3);
    for(let i=-1;i<=1;i++)cap(bcx+rx*.85,bcy,bcx+rx+tf*s+2,bcy+i*(tf*s+1),.5,6,{m:1});
    tri(bcx-rx*.2,bcy-ry*.7,bcx+rx*.45,bcy-ry*.6,bcx+rx*.3,bcy-ry-5*s-st*2,3);
    const bp=ell(bcx,bcy,rx,ry,1);
    ell(bcx-2,bcy+ry*.45,rx*.75,ry*.45,2,{m:1});
    if(f.pat==='stripes')for(let i=0;i<3;i++)cap(bcx-rx*.2+i*5,bcy-ry*.9,bcx-rx*.15+i*5,bcy+ry*.3,1.1,3,{m:1});
    if(f.pat==='spots')for(let i=0;i<4;i++)ell(bcx-rx*.3+i*4.5,bcy-ry*.45+(i%2)*3,1.4,1.4,3,{m:1});
    cap(bcx-rx*.4,bcy-ry*.65,bcx-rx*.4,bcy+ry*.55,.5,1,{m:1});
    rell(bcx-2,bcy+3,5*s+1,2.5*s+.8,.6,3);
    if(f.whisk){cap(bcx-rx*.9,bcy+2,bcx-rx-5,bcy+7,.6,6);}
    mouths.push({x:bcx-rx*.9,y:bcy+ry*.2,w:3,side:1,fang:f.fang});
    addEye(bcx-rx*.55,bcy-ry*.2,eR(ry*.22+.8),false);A.noEar=1;
  } else if(plan==='blob'||plan==='star'||plan==='golem'){
    const rx=15*s*f.bw+1,ry=13*s*f.bh+1,bcx=32,bcy=gy-ry-1;
    A={tail:[bcx+rx*.8,bcy+ry*.3],back:[bcx+rx*.3,bcy-ry*.85],head:[bcx,bcy-ry],face:[bcx,bcy-ry*.25],hr:rx*.6,body:[bcx,bcy,rx,ry],front:1,blob:1};
    if(plan==='star'){const R=16*s+2,cy=34;A.float=1;A.face=[32,cy];A.hr=R*.5;A.head=[32,cy-R];A.back=[32,cy-R*.6];A.tail=[32+R*.8,cy+R*.3];A.body=[32,cy,R*.6,R*.6];
      const p=++pid;for(let k=0;k<5;k++){const a=-Math.PI/2+k*Math.PI*2/5;tri(32+Math.cos(a)*R,cy+Math.sin(a)*R,32+Math.cos(a+1.1)*R*.4,cy+Math.sin(a+1.1)*R*.4,32+Math.cos(a-1.1)*R*.4,cy+Math.sin(a-1.1)*R*.4,1,{p});}
      ell(32,cy,R*.45,R*.45,1,{p});ell(32,cy,R*.22,R*.22,3);
      if(st>=1)for(let k=0;k<5;k++){const a=-Math.PI/2+Math.PI/5+k*Math.PI*2/5;tri(32+Math.cos(a)*R*.8,cy+Math.sin(a)*R*.8,32+Math.cos(a+.5)*R*.35,cy+Math.sin(a+.5)*R*.35,32+Math.cos(a-.5)*R*.35,cy+Math.sin(a-.5)*R*.35,3,{p});}
      addEye(32-R*.15,cy-1,eR(R*.09+.9),true);addEye(32+R*.15,cy-1,eR(R*.09+.9),true);
    } else if(plan==='golem'){const w=14*s*f.bw+2,h=12*s*f.bh+2,cx=33,cy=gy-h-5*s;
      if(!legNone){const ls=LS;leg(cx-w*.45,cy+h*.5,cx-w*.5,gy,3.2*s+1);leg(cx+w*.45,cy+h*.5,cx+w*.5,gy,3.2*s+1);}
      cap(cx+w*.8,cy-h*.3,cx+w*1.05,cy+h*.6,3*s+1,1);
      const bp=rell(cx,cy,w,h,0,1);for(let i=0;i<4;i++){const r=mulberry32(sp.seed+i);ell(cx-w*.6+r()*w*1.2,cy-h*.6+r()*h*1.2,2+st,1.6+st*.6,3,{m:1});}
      cap(cx-w*.85,cy-h*.3,cx-w*1.15,cy+h*.6,3*s+1,1);ell(cx-w*1.15,cy+h*.75,3.6*s+1,3.2*s+1,1);
      const hr=6*s*f.hs+2;const hcx=cx-1,hcy=cy-h-hr*.5;const hp=rell(hcx,hcy,hr*1.1,hr*.9,0,1);
      if(st>=1)tri(hcx-hr,hcy-hr*.4,hcx-hr*.3,hcy-hr*.8,hcx-hr*.9,hcy-hr-2-st*2,3);
      A.face=[hcx,hcy];A.hr=hr;A.head=[hcx,hcy-hr];A.back=[cx,cy-h];A.body=[cx,cy,w,h];A.arm=[cx-w,cy];
      addEye(hcx-hr*.38,hcy-hr*.05,eR(hr*.18+.8),true);addEye(hcx+hr*.38,hcy-hr*.05,eR(hr*.18+.8),true);mouths.push({x:hcx,y:hcy+hr*.5,w:hr*.5,front:1});
    } else {
      ell(bcx-rx*.55,gy-2,4*s+1.5,2.6,1);ell(bcx+rx*.55,gy-2,4*s+1.5,2.6,1);dots.push([bcx-rx*.6,gy-1.5],[bcx+rx*.5,gy-1.5]);
      const bp=ell(bcx,bcy,rx,ry,1);
      if(f.belly)ell(bcx,bcy+ry*.35,rx*.65,ry*.5,2,{m:1});
      if(f.pat==='spots')for(let i=0;i<5;i++){const a=i*1.3;ell(bcx+Math.cos(a)*rx*.6,bcy-ry*.2+Math.sin(a)*ry*.5,1.6,1.4,3,{m:1});}
      if(f.pat==='back'||f.pat==='stripes')ell(bcx,bcy-ry*.75,rx*.75,ry*.3,3,{m:1});
      cap(bcx-rx*.85,bcy+ry*.1,bcx-rx-3*s,bcy+ry*.4,2*s+.8,1);cap(bcx+rx*.85,bcy+ry*.1,bcx+rx+3*s,bcy+ry*.4,2*s+.8,1);
      if(!(f.ear==='none'||f.ear==='horn'))earsF(bcx,bcy-ry*.45,rx*.7,true);else A.noEar=1;
      if(f.cheek){ell(bcx-rx*.5,bcy-ry*.05,rx*.12,ry*.08,7,{m:1});ell(bcx+rx*.5,bcy-ry*.05,rx*.12,ry*.08,7,{m:1});}
      const g=rx*.3;addEye(bcx-g,bcy-ry*.3,eR(rx*.12+.9),true);addEye(bcx+g,bcy-ry*.3,eR(rx*.12+.9),true);mouths.push({x:bcx,y:bcy-ry*.02,w:rx*.3,front:1,fang:f.fang});
    }
  } else if(plan==='floater'||plan==='jelly'){
    const rx=12*s*f.bw+1,ry=11*s*f.bh+1,bcx=32,bcy=30;
    A={tail:[bcx+6,bcy+ry+14*s],back:[bcx,bcy-ry],head:[bcx,bcy-ry],face:[bcx,bcy],hr:rx,body:[bcx,bcy,rx,ry],front:1,float:1,blob:1};
    if(plan==='jelly'){for(let i=0;i<5;i++){const x=bcx-rx*.7+i*rx*.35;cap(x,bcy+ry*.3,x+Math.sin(i*1.7)*3,bcy+ry+12*s+(i%2)*4,1.2*s+.6,3,{r2:.6});}
      const bp=ell(bcx,bcy,rx,ry*.85,1);ell(bcx,bcy+ry*.55,rx*1.05,ry*.25,1,{p:bp});ell(bcx-rx*.3,bcy-ry*.35,rx*.25,ry*.18,9,{m:1});
      ell(bcx,bcy-ry*.2,rx*.3,rx*.3,3,{m:1});
    } else {
      tri(bcx-rx*.7,bcy+ry*.3,bcx+rx*.7,bcy+ry*.3,bcx+rx*.4+st*2,bcy+ry+14*s,1);
      cap(bcx-rx*.8,bcy+ry*.2,bcx-rx-5*s,bcy+ry*.55,1.8*s+.6,1);cap(bcx+rx*.8,bcy+ry*.2,bcx+rx+5*s,bcy+ry*.55,1.8*s+.6,1);
      const bp=ell(bcx,bcy,rx,ry,1);
      if(f.belly)ell(bcx,bcy+ry*.35,rx*.6,ry*.45,2,{m:1});
      if(f.pat==='spots'||f.pat==='stripes')for(let i=0;i<3;i++)ell(bcx-rx*.6+i*rx*.6,bcy-ry*.6,1.6,1.4,3,{m:1});
      if(!(f.ear==='round'||f.ear==='none'))earsF(bcx,bcy-ry*.3,rx*.75,true);else A.noEar=1;
    }
    const g=rx*.35;addEye(bcx-g,bcy-ry*.12,eR(rx*.13+1),true);addEye(bcx+g,bcy-ry*.12,eR(rx*.13+1),true);mouths.push({x:bcx,y:bcy+ry*.3,w:rx*.35,front:1,fang:f.fang});
  } else if(plan==='bug'||plan==='crab'){
    const crab=plan==='crab';const sz=s*(.9+st*.08),ax=crab?34:41,ay=gy-(crab?8:9)*sz-2;
    A={tail:[ax+11*sz,ay],back:[ax-4,ay-7*sz],head:[20,ay-6*sz],face:[20,ay-3*sz],hr:5*sz+2,body:[31,ay,10*sz,7*sz]};
    if(crab){for(let i=0;i<3;i++){const lx=ax-6+i*6*sz;cap(lx,ay+2,lx-4,gy-1,1.1,6);cap(lx+3,ay+2,lx+7,gy-1,1.1,6);}
      if(f.crayfish){const p=++pid;for(let i=0;i<4;i++)ell(ax+12*sz+i*4*sz,ay+1-i*1.2,(4-i*.5)*sz+1,(3.4-i*.4)*sz+1,1,{p});tri(ax+26*sz,ay-4,ax+26*sz,ay+4,ax+31*sz,ay,3);}
      const bw_=f.bw,bh_=f.bh;const bp=ell(ax,ay,(f.trilo?12:14)*sz*bw_+2,(f.trilo?9:8)*sz*bh_+1.5,1);ell(ax,ay+3*sz,11*sz*bw_,3*sz,2,{m:1});
      if(f.trilo){for(let i=-2;i<=2;i++)cap(ax+i*4*sz,ay-8*sz*bh_,ax+i*4*sz,ay+6*sz,.5,6,{m:1});cap(ax-12*sz,ay-2,ax+12*sz,ay-2,.5,6,{m:1});}
      if(f.pat!=='none')for(let i=0;i<3;i++)ell(ax-6*sz+i*6*sz,ay-3*sz,1.6,1.3,3,{m:1});
      const cl=(cx,cy,big)=>{cap(ax-8*sz,ay,cx,cy+4,1.8*sz+.5,1);const p=ell(cx,cy,(4+big)*sz+1,(3+big*.6)*sz+1,3);tri(cx-(4+big)*sz-2,cy-1,cx-2,cy-1,cx-(5+big)*sz-1,cy-(4+big)*sz,3,{p:0});tri(cx-(5+big)*sz-1,cy-(4+big)*sz,cx-2,cy-2,cx-3,cy-(3+big)*sz,3,{p:pid});};
      if(!f.trilo){if(f.bigClaw){cl(ax-19*sz,ay-8*sz,st*1.5+4);cl(ax+15*sz,ay-5*sz,-1.5);}else{cl(ax-18*sz,ay-6*sz,st*1.5);cl(ax+16*sz,ay-7*sz,st*1.2);}}
      const stalk=f.stalk||1;cap(ax-4,ay-6*sz,ax-6,ay-(6+5*stalk)*sz,.7,6);cap(ax+3,ay-6*sz,ax+5,ay-(6+5*stalk)*sz,.7,6);
      A.face=[ax,ay-3*sz];A.hr=6*sz;A.front=1;A.noEar=1;A.head=[ax,ay-8*sz];A.back=[ax,ay-8*sz];
      addEye(ax-6,ay-(6+5*stalk)*sz,eR(1.6+sz),true);addEye(ax+5,ay-(6+5*stalk)*sz,eR(1.6+sz),true);mouths.push({x:ax,y:ay+1,w:3,front:1});A.head=[ax,ay-(8+5*(stalk-1))*sz];
    } else {
      if(sp.types.includes('Flying')||st>=2){rell(ax-2,ay-10*sz,7*sz+2,3.2*sz+1,-1.0,41);rell(ax+5,ay-8*sz,6*sz+2,2.8*sz+1,-.5,41);for(let i=0;i<2;i++)cap(ax-2+i*6,ay-4,ax-6+i*6+8*sz,ay-14*sz,.4,6,{m:1});}
      for(let i=0;i<3;i++){const lx=26+i*6*sz;cap(lx,ay+2,lx-3,gy-1,1,6);}
      const bp=ell(ax,ay,11*sz+1,8*sz+1,1);
      for(let i=1;i<4;i++)cap(ax+i*2.6*sz,ay-7*sz+i,ax+i*2.6*sz,ay+7*sz-i,.5,f.pat==='stripes'?3:2,{m:1});
      ell(30-2*sz,ay-1,6.5*sz+1,6*sz+1,1);
      const hcx=21-1*sz,hcy=ay-4*sz;const hp=ell(hcx,hcy,5.5*sz+1.5,5*sz+1.5,1);
      cap(hcx-1,hcy-4*sz,hcx-4-3*sz,hcy-10*sz-3,.8,6);cap(hcx+2,hcy-4*sz,hcx+3+2*sz,hcy-10*sz-4,.8,6);
      ell(hcx-4-3*sz,hcy-10*sz-3,1.4,1.4,D1);
      if(/Hornbeetle|Hornpincer/.test(sp.name))cap(hcx-2,hcy-2,hcx-8,hcy-12,1.6,8,{r2:.6});
      if(/Bladewing|Steelmantis/.test(sp.name)){cap(hcx+2,hcy+4,hcx-8,hcy+2,1.5,9);}
      A.face=[hcx,hcy];A.hr=5.5*sz+1.5;A.noEar=1;
      addEye(hcx-2.2,hcy-.5,eR(1.7+sz),false);mouths.push({x:hcx-5*sz,y:hcy+3*sz,w:2,side:1});
    }
  } else if(plan==='plant'){
    const sz=s;const pr=9*sz*f.bw+2,cx=32,cy=gy-pr-4*sz;
    cap(cx-pr*.4,cy+pr*.6,cx-pr*.5,gy-1,2*sz+.6,8);cap(cx+pr*.4,cy+pr*.6,cx+pr*.5,gy-1,2*sz+.6,8);
    const nl=3+st;for(let i=0;i<nl;i++){const a=-Math.PI/2+(i-(nl-1)/2)*.55;const lx=cx+Math.cos(a)*(pr+5*sz),ly=cy-pr*.6+Math.sin(a)*(pr+6*sz);const lp=rell((cx+lx)/2,(cy-pr*.5+ly)/2,3*sz+1,(pr+5*sz)*.55,a+Math.PI/2,D1===13?13:13);cap(cx,cy-pr*.5,lx,ly,.4,6,{m:1});}
    const bp=ell(cx,cy,pr*1.05,pr,1);ell(cx,cy+pr*.4,pr*.7,pr*.45,2,{m:1});
    if(st>=1){const fy=cy-pr-4*sz;for(let k=0;k<6;k++){const a=k*Math.PI/3;ell(cx+Math.cos(a)*4*sz,fy+Math.sin(a)*3*sz,3*sz+1,2.4*sz+1,T2==='Poison'?40:3);}ell(cx,fy,2.4*sz+.8,2*sz+.8,8);}
    A={tail:[cx+pr,cy],back:[cx,cy-pr],head:[cx,cy-pr],face:[cx,cy],hr:pr,body:[cx,cy,pr,pr],front:1,blob:1,noEar:1,plant:1};
    const g=pr*.35;addEye(cx-g,cy-pr*.1,eR(pr*.14+.9),true);addEye(cx+g,cy-pr*.1,eR(pr*.14+.9),true);mouths.push({x:cx,y:cy+pr*.3,w:pr*.35,front:1,fang:f.fang});
  } else if(plan==='turtle'){
    const legH=4*s,rx=14*s*f.bw+1,ry=9*s*f.bh+1,bcx=35,bcy=gy-legH-ry*.6;
    [bcx-rx*.6,bcx+rx*.55].forEach(x=>{cap(x+2,bcy,x+3,gy-1,2.6*s+.8,1);});
    cap(bcx+rx*.9,bcy+2,bcx+rx+5*s,bcy+5,1.6*s+.5,1,{r2:.6});
    const sp_=ell(bcx,bcy,rx,ry,3);ell(bcx,bcy+ry*.6,rx*1.02,ry*.28,8,{m:1});
    for(let i=-1;i<=1;i++)ell(bcx+i*rx*.45,bcy-ry*.25,rx*.2,ry*.3,1,{m:1});
    if(st>=1)for(let i=0;i<3+st;i++){const x=bcx-rx*.6+i*rx*.4;tri(x-2,bcy-ry*.8,x+2,bcy-ry*.8,x,bcy-ry-3-st*1.5,D1);}
    [bcx-rx*.65,bcx+rx*.5].forEach(x=>{leg(x,bcy+ry*.4,x-1,gy,2.8*s+.8);});
    const hr=(5+2*s)*f.hs,hcx=bcx-rx-hr*.4,hcy=bcy-ry*.2;cap(bcx-rx*.7,bcy+1,hcx+2,hcy+1,hr*.55,1);
    const hp=ell(hcx,hcy,hr,hr*.9,1);ell(hcx-hr*.6,hcy+hr*.3,hr*.5,hr*.38,2,{p:hp});
    A={tail:[bcx+rx,bcy],back:[bcx,bcy-ry],head:[hcx,hcy-hr],face:[hcx,hcy],hr,body:[bcx,bcy,rx,ry],noEar:1};
    mouths.push({x:hcx-hr*.6,y:hcy+hr*.55,w:hr*.5,side:1});addEye(hcx-hr*.3,hcy-hr*.15,eR(hr*.22+.9),false);
  } else if(plan==='larva'){
    const r=4.5,y=gy-r-1;const bp=++pid;for(let i=4;i>=0;i--){ell(24+i*6,y-(i%2?1:0),r+(i===0?1.5:0)-i*.2,r+(i===0?1.5:0)-i*.2,1,{p:bp+i});ell(24+i*6,y+r*.4,r*.7,r*.4,2,{m:1});}pid+=5;
    for(let i=1;i<5;i++)ell(24+i*6,y-r*.4,1.2,1.2,3,{m:1});
    A={tail:[50,y],back:[36,y-r],head:[24,y-r-2],face:[23,y-1],hr:5,body:[34,y,14,5],noEar:1,larva:1};
    cap(22,y-5,19,y-10,.8,6);cap(25,y-5,27,y-10,.8,6);addEye(21.5,y-1,2.2,false);mouths.push({x:19.5,y:y+2,w:2,side:1});
  } else if(plan==='pupa'){
    const rx=9,ry=14,cx=32,cy=gy-ry-1;ell(cx,cy,rx,ry,1);for(let i=-2;i<=2;i++)ell(cx,cy+i*5,rx*.95,.9,3,{m:1});
    A={tail:[cx,cy+ry],back:[cx+rx,cy],head:[cx,cy-ry],face:[cx-2,cy-ry*.45],hr:6,body:[cx,cy,rx,ry],noEar:1,front:1,pupa:1};
    eyes.push({x:cx-3,y:cy-ry*.45,r:1.6,front:1,slit:1},{x:cx+3,y:cy-ry*.45,r:1.6,front:1,slit:1});
  }

  // ---- extra body plans for name concepts ----
  if(plan==='cube'){const R=11*s*f.bw+2,cx=32,cy=gy-R-6;A={tail:[cx+R,cy],back:[cx,cy-R],head:[cx,cy-R],face:[cx,cy],hr:R*.8,body:[cx,cy,R,R],front:1,blob:1,float:1,noEar:1};
    const p=++pid;for(let y=Math.floor(cy-R);y<=cy+R;y++)for(let x=Math.floor(cx-R);x<=cx+R;x++){const cut=(Math.abs(x+.5-cx)>R-2&&Math.abs(y+.5-cy)>R-2);if(!cut)put(x*K,y*K,1,0,p),put(x*K+1,y*K,1,0,p),put(x*K,y*K+1,1,0,p),put(x*K+1,y*K+1,1,0,p);}
    for(let y=Math.floor(cy+R*.4);y<=cy+R;y++)for(let x=Math.floor(cx-R+2);x<=cx+R-2;x++){if(((x+y)>>1)%2===0){put(x*K,y*K,3,1,0);put(x*K+1,y*K,3,1,0);put(x*K,y*K+1,3,1,0);put(x*K+1,y*K+1,3,1,0);}}
    for(let i=0;i<3;i++){const x=Math.round(cx-R+2+i*R*.8),y=Math.round(cy+R+2+(i%2)*2);for(let a=0;a<2*K;a++)for(let b=0;b<2*K;b++)put(x*K+a,y*K+b,3,0,pid+1);}pid++;
    const g=R*.38;addEye(cx-g,cy-R*.2,eR(R*.16+1),true);addEye(cx+g,cy-R*.2,eR(R*.16+1),true);mouths.push({x:cx,y:cy+R*.2,w:R*.25,front:1});}
  if(plan==='dragonfly'){const sz=s,cy=34;const p=++pid;for(let i=0;i<7;i++)ell(30+i*3.6*sz,cy+i*.5,(2.4-i*.15)*sz+.8,(2.2-i*.14)*sz+.8,1,{p});
    rell(26,cy-7,12*sz+2,2.6*sz+1,-.25,41,{m:2});rell(24,cy-3,11*sz+2,2.4*sz+1,.15,41,{m:2});cap(18,cy-7,36,cy-10,.35,6,{m:1});
    for(let i=0;i<3;i++){const lx=22+i*3;cap(lx,cy+3,lx-3,cy+9,.5,6);}
    const hcx=19,hcy=cy-1;ell(hcx+4,cy,4*sz+1,3.6*sz+1,1);const hp=ell(hcx,hcy,4*sz+1.2,3.8*sz+1.2,1);
    A={tail:[54,cy+3],back:[30,cy-4],head:[hcx,hcy-4],face:[hcx,hcy],hr:4*sz+1.2,body:[36,cy,14,3],float:1,noEar:1};
    addEye(hcx-1.5,hcy-1.2,eR(2.4+sz*.6),false);mouths.push({x:hcx-3.2,y:hcy+2,w:1.4,side:1});}
  if(plan==='cluster'){const n=3,R=6*s+2.5;const pos=[[24,gy-R-2],[40,gy-R-2],[32,gy-R*2-4]];const p0=pid+1;
    pos.forEach(([x,y],k)=>{const p=ell(x,y,R,R*.95,1);ell(x,y+R*.35,R*.6,R*.4,2,{m:1});eyes.push({x:x-R*.35,y:y-R*.1,r:eR(R*.18+.7),front:1},{x:x+R*.35,y:y-R*.1,r:eR(R*.18+.7),front:1});if(k===0||k===1)mouths.push({x,y:y+R*.35,w:R*.25,front:1});});
    const[tx_,ty_]=pos[2];A={tail:[46,gy-6],back:[32,gy-R*2],head:[tx_,ty_-R],face:[tx_,ty_],hr:R,body:[32,gy-R*1.5,R*2,R*1.5],front:1,blob:1,noEar:1,plant:1};}
  if(plan==='cactus'){const w=6*s*f.bw+2,h=13*s*f.bh+3,cx=32,cy=gy-h-1;cap(cx,cy,cx,gy-2,w,1);
    cap(cx-w,cy+h*.2,cx-w-4*s,cy+h*.2,2*s+.8,1);cap(cx-w-4*s,cy+h*.2,cx-w-4*s,cy-h*.25,2*s+.8,1);cap(cx+w,cy+h*.45,cx+w+4*s,cy+h*.45,2*s+.8,1);cap(cx+w+4*s,cy+h*.45,cx+w+4*s,cy+h*.05,2*s+.8,1);
    for(let i=-1;i<=1;i++)cap(cx+i*w*.5,cy-h*.6,cx+i*w*.5,gy-3,.35,6,{m:1});
    A={tail:[cx+w,gy-4],back:[cx,cy-w],head:[cx,cy-w-1],face:[cx,cy+1],hr:w,body:[cx,cy+h*.4,w,h],front:1,blob:1,noEar:1,plant:1};
    const g=w*.45;addEye(cx-g,cy,eR(w*.22+.7),true);addEye(cx+g,cy,eR(w*.22+.7),true);mouths.push({x:cx,y:cy+w*.55,w:w*.3,front:1});}
  if(plan==='bell'){const R=7*s+2.5,cx=32,cy=gy-14*s-R-2;cap(cx,cy+R*.6,cx+1,gy-3,1.6*s+.6,49);rell(cx-4,gy-8,1.6,3.6,-.9,49);rell(cx+5,gy-10,1.6,3.6,.9,49);cap(cx-3,gy-1,cx+4,gy-1,1,49);
    const p=tri(cx-R*1.1,cy+R*.6,cx+R*1.1,cy+R*.6,cx,cy-R*1.1,1);ell(cx,cy+R*.1,R*.85,R*.72,1,{p});ell(cx,cy+R*.62,R*1.1,R*.28,3,{p});
    A={tail:[cx+4,gy-6],back:[cx,cy-R],head:[cx,cy-R*1.1],face:[cx,cy],hr:R*.8,body:[cx,cy,R,R],front:1,blob:1,noEar:1,plant:1};
    const g=R*.38;addEye(cx-g,cy-R*.05,eR(R*.15+.8),true);addEye(cx+g,cy-R*.05,eR(R*.15+.8),true);mouths.push({x:cx,y:cy+R*.35,w:R*.3,front:1});}
  if(plan==='crystal'){const R=9*s+2,cx=32,cy=34;const p=++pid;for(let k=0;k<5+st;k++){const a=-Math.PI/2+(k-(4+st)/2)*.42;tri(cx+Math.cos(a+1.4)*3,cy+Math.sin(a+1.4)*3,cx+Math.cos(a-1.4)*3,cy+Math.sin(a-1.4)*3,cx+Math.cos(a)*(R+6+(k%2)*4),cy+Math.sin(a)*(R+6+(k%2)*4),3,{p});}
    const bp=ell(cx,cy,R*.75,R*.75,1);tri(cx-R*.6,cy+R*.5,cx+R*.6,cy+R*.5,cx,cy+R+5,1,{p:bp});
    A={tail:[cx+R,cy],back:[cx,cy-R],head:[cx,cy-R],face:[cx,cy],hr:R*.7,body:[cx,cy,R*.75,R*.75],front:1,float:1,blob:1,noEar:1};
    const g=R*.3;addEye(cx-g,cy-1,eR(R*.13+.8),true);addEye(cx+g,cy-1,eR(R*.13+.8),true);mouths.push({x:cx,y:cy+R*.35,w:R*.2,front:1});}

  if(plan==='sitq'){const rx=8.5*s*f.bw+1.5,ry=10.5*s*f.bh+1.5,cx=32,cy=gy-ry;const lr=(2.3+st*.5)*s+.7;
    A.tail=tailF(cx+rx*.7,gy-4,(f.tail==='short'?6:11)*s*1.2,(1.6+st*.3)*s+.5);
    ell(cx-rx*.8,gy-ry*.35,rx*.55,ry*.45,1);ell(cx+rx*.8,gy-ry*.35,rx*.55,ry*.45,1);
    const bp=ell(cx,cy,rx,ry,1);if(f.belly)ell(cx,cy+ry*.2,rx*.6,ry*.62,2,{m:1});
    leg(cx-rx*.38,cy+ry*.1,cx-rx*.44,gy,lr);leg(cx+rx*.38,cy+ry*.1,cx+rx*.44,gy,lr);
    const hr=(6.5+2.4*s)*f.hs;const hcx=cx,hcy=cy-ry*.82-hr*.45;const hp=ell(hcx,hcy,hr,hr*.9,1);
    if(f.snout||f.snoutLong)ell(hcx,hcy+hr*.45,hr*(f.snoutLong?.5:.42),hr*.32,2,{p:hp});if(f.pig)ell(hcx,hcy+hr*.42,hr*.3,hr*.24,7,{p:hp});
    if(f.pat==='mask')ell(hcx,hcy-hr*.05,hr*.85,hr*.3,CN.x.includes('whiskers')?6:3,{m:1});
    earsF(hcx,hcy,hr,true,hp);
    A={...A,back:[cx+rx*.5,cy-ry*.6],head:[hcx,hcy-hr*.9],face:[hcx,hcy],body:[cx,cy,rx,ry],hr,front:1};
    const g=hr*.4;addEye(hcx-g,hcy-hr*.1,eR(hr*.21+.8),true);addEye(hcx+g,hcy-hr*.1,eR(hr*.21+.8),true);
    mouths.push({x:hcx,y:hcy+hr*(f.snout?.62:.42),w:hr*.33,front:1});
  }
  if(plan==='owl'){const rx=10.5*s*f.bw+2,ry=12*s*f.bh+2,cx=32,cy=gy-ry-2;
    cap(cx-3,cy+ry-1,cx-4,gy-1,1.2,48);cap(cx+3,cy+ry-1,cx+4,gy-1,1.2,48);dots.push([cx-5,gy-1],[cx+4,gy-1]);
    [-1,1].forEach(d=>{const wx_=cx+d*rx*.86,wy_=cy+ry*.05;for(let i=0;i<3;i++)feather(wx_-d*(i-1)*1.4,wy_+ry*.35,Math.PI/2+d*(.12-i*.1),ry*.55,1.2,57);rell(wx_,wy_,rx*.36,ry*.62,d*.2,56);
      for(let r_=0;r_<2;r_++)for(let i=0;i<2;i++){const px=wx_+d*(i-.5)*2.4,py=wy_-ry*.2+r_*ry*.3;cap(px-1,py,px+1,py+.5,.35,6,{m:1});}});
    const bp=ell(cx,cy,rx,ry,1);ell(cx,cy+ry*.35,rx*.6,ry*.5,2,{m:1});
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)tri(cx-3+j*5-i*1,cy+ry*.1+i*3,cx-1+j*5-i*1,cy+ry*.1+i*3,cx-2+j*5-i,cy+ry*.1+i*3+1.6,3,{m:1});
    const fy=cy-ry*.35,g=rx*.42;ell(cx-g,fy,rx*.4,rx*.4,2,{m:1});ell(cx+g,fy,rx*.4,rx*.4,2,{m:1});
    tri(cx-1.6,fy+1,cx+1.6,fy+1,cx,fy+4+st*.5,48);
    A={tail:[cx+rx*.6,cy+ry*.6],back:[cx,cy-ry],head:[cx,cy-ry],face:[cx,fy],hr:rx*.8,body:[cx,cy,rx,ry],front:1,noEar:1,owl:1};
    addEye(cx-g,fy,eR(rx*.2+1.2),true);addEye(cx+g,fy,eR(rx*.2+1.2),true);
  }
  if(plan==='puff'){const R=11*s*f.bw+2,cx=32,cy=gy-R-3;A={tail:[cx+R,cy+2],back:[cx,cy-R],head:[cx,cy-R],face:[cx,cy],hr:R*.8,body:[cx,cy,R,R],front:1,blob:1,noEar:1};
    ell(cx-R*.5,gy-2,2.6,2,1);ell(cx+R*.5,gy-2,2.6,2,1);
    const bp=ell(cx,cy,R,R*.92,1);for(let k=0;k<9;k++){const a=k*Math.PI*2/9;ell(cx+Math.cos(a)*R*.92,cy+Math.sin(a)*R*.85,R*.36,R*.34,1,{p:bp});}
    ell(cx,cy+R*.3,R*.55,R*.38,2,{m:1});
    const g=R*.36;addEye(cx-g,cy-R*.12,eR(R*.13+1),true);addEye(cx+g,cy-R*.12,eR(R*.13+1),true);mouths.push({x:cx,y:cy+R*.22,w:R*.28,front:1});
  }
  if(plan==='seal'){const rx=15*s*f.bw+1,ry=7.5*s*f.bh+1,bcx=35,bcy=gy-ry;
    tri(bcx+rx*.7,bcy+ry*.2,bcx+rx+6*s,bcy-ry*.3,bcx+rx+7*s,bcy+ry*.7,1);tri(bcx+rx*.7,bcy+ry*.3,bcx+rx+6*s,bcy+ry*.9,bcx+rx+3*s,bcy+ry,1);
    const bp=rell(bcx,bcy,rx,ry,-.08,1);rell(bcx-2,bcy+ry*.45,rx*.75,ry*.45,-.08,2,{m:1});
    const hr=(6+2.2*s)*f.hs,hcx=bcx-rx*.85,hcy=bcy-ry*.9;const hp=ell(hcx,hcy,hr,hr*.9,1);ell(hcx-hr*.65,hcy+hr*.3,hr*.5,hr*.38,2,{p:hp});ell(hcx-hr*1.08,hcy+hr*.2,1.4,1.1,6,{m:1});
    rell(bcx-rx*.45,bcy+ry*.55,4*s+1,2*s+1,.7,1);
    A={tail:[bcx+rx+5,bcy],back:[bcx,bcy-ry],head:[hcx,hcy-hr],face:[hcx,hcy],hr,body:[bcx,bcy,rx,ry],noEar:1};
    mouths.push({x:hcx-hr*.75,y:hcy+hr*.55,w:hr*.45,side:1});addEye(hcx-hr*.25,hcy-hr*.2,eR(hr*.24+.9),false);
  }
  if(plan==='snail'){const sh=10*s*f.bw+2,bcx=32,bl=17*s+4,by=gy-3*s-1;
    const bp=rell(bcx-2,by,bl,3.2*s+1.2,0,1);ell(bcx-bl+2,by-3*s-1,4*s+1.6,4.2*s+1.6,1,{p:bp});
    const hx=bcx-bl+2,hy=by-3*s-1;cap(hx-1,hy-2,hx-3,hy-9*s-3,.8,1);cap(hx+2,hy-2,hx+2,hy-9*s-3,.8,1);
    const sx=bcx+4,sy=by-sh*.85;const spp=ell(sx,sy,sh,sh,3);let a=0,r=sh*.85;const pts=[];while(r>1){pts.push([sx+Math.cos(a)*r*.75,sy+Math.sin(a)*r*.75]);a+=.5;r-=.42;}
    for(let i=1;i<pts.length;i++)cap(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],.55,6,{m:1});
    A={tail:[bcx+bl,by],back:[sx,sy-sh],head:[hx,hy-4],face:[hx,hy],hr:4*s+1.6,body:[sx,sy,sh,sh],noEar:1,front:1};
    eyes.push({x:hx-3,y:hy-9*s-3,r:1.4,front:1},{x:hx+2,y:hy-9*s-3,r:1.4,front:1});mouths.push({x:hx,y:hy+2,w:1.5,front:1});
  }
  if(plan==='spider'){const sz=s*(.9+st*.1),ax=38,ay=gy-9*sz-2;
    for(let i=0;i<4;i++){const lx=ax-12*sz+i*5*sz;cap(lx,ay+1,lx-6,ay-4-i%2*2,1,6);cap(lx-6,ay-4-i%2*2,lx-8,gy-1,.9,6);}
    const ab=ell(ax+5*sz,ay-2*sz,10*sz+1,8*sz+1,1);ell(ax+5*sz,ay-4*sz,4*sz,5*sz,3,{m:1});ell(ax+5*sz,ay-.5*sz,2*sz,2*sz,44,{m:1});
    const hcx=ax-9*sz,hcy=ay;ell(hcx,hcy,6*sz+1,5*sz+1,1);cap(hcx-4*sz,hcy+3*sz,hcx-6*sz,hcy+6*sz,.9,8);cap(hcx-1*sz,hcy+3*sz,hcx-2*sz,hcy+6*sz,.9,8);
    A={tail:[ax+14*sz,ay],back:[ax+5*sz,ay-10*sz],head:[hcx,hcy-5*sz],face:[hcx,hcy],hr:6*sz,body:[ax+5*sz,ay,10*sz,8*sz],noEar:1};
    addEye(hcx-2.5,hcy-1.5,eR(1.7+sz*.6),false);dots.push([hcx+1,hcy-2.5],[hcx+2.5,hcy-1.5],[hcx-.5,hcy-3]);
  }
  if(plan==='orb'){const R=12*s*f.bw+2,cx=32,cy=gy-R-5;A={tail:[cx+R,cy],back:[cx,cy-R],head:[cx,cy-R],face:[cx,cy],hr:R*.8,body:[cx,cy,R,R],front:1,blob:1,float:1,noEar:1};
    const bp=ell(cx,cy,R,R,1);ell(cx,cy+R*.55,R*.95,R*.38,3,{m:1});cap(cx-R,cy+R*.15,cx+R,cy+R*.15,.6,6,{m:1});
    const g=R*.34;addEye(cx-g,cy-R*.2,eR(R*.15+1),true);addEye(cx+g,cy-R*.2,eR(R*.15+1),true);mouths.push({x:cx,y:cy+R*.3,w:R*.25,front:1});
  }



  // ---- heads: each kind of Wyldkin gets its own head shape (a boulder's head is not a bug's head) ----
  (function(){if(!A.face||A.larva||A.pupa)return;const[fx,fy]=A.face,hr=A.hr||5,fw=!!A.front;const nm=sp.name.toLowerCase();
    const hrng=mulberry32(hashStr(sp.name)+404),hp_=a=>a[Math.floor(hrng()*a.length)];
    const poly=(pts,l,o)=>{const[cx_,cy_]=pts.reduce((a,b)=>[a[0]+b[0]/pts.length,a[1]+b[1]/pts.length],[0,0]);const p=++pid;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];tri(cx_,cy_,a[0],a[1],b[0],b[1],l,Object.assign({p},o||{}));}return p;};
    let kind=null;
    if(plan==='golem'||(plan==='biped'&&(T1==='Rock'||T1==='Steel'))||CN.head==='block')kind='block';
    else if(plan==='drake'||(plan==='serpent'&&T1==='Dragon')||/wyrm|drake|dragon|draco/.test(nm))kind=fw?null:'dragon';
    else if(plan==='serpent')kind='viper';
    else if(plan==='bird')kind='bird';
    else if(plan==='bug'||plan==='dragonfly'||plan==='spider')kind='insect';
    else if(plan==='fish')kind='fish';
    else if(plan==='floater')kind='hood';
    else if(['quad','sitq','biped','mole','seal'].includes(plan))kind='mammal';
    if(!kind)return;
    const nose=(x,y,r,pink)=>{ell(x,y,r*1.15,r*.85,pink?7:58);};
    if(kind==='block'){const w=hr*1.15,h=hr*1.0,c=hr*.35;const x0=fx-w,x1=fx+w,y0=fy-h,y1=fy+h*.95;
      poly([[x0+c,y0],[x1-c,y0],[x1,y0+c],[x1,y1-c],[x1-c,y1],[x0+c,y1],[x0,y1-c],[x0,y0+c]],1);
      poly([[x0-1,y0+h*.35],[x1+1,y0+h*.35],[x1+.5,y0+h*.75],[x0-.5,y0+h*.75]],3);
      cap(fx-w*.55,y1-h*.35,fx+w*.55,y1-h*.35,.4,6,{m:1});const r=mulberry32(sp.seed+9);for(let i=0;i<2;i++){const x=x0+w*.3+r()*w*1.4,y=y0+1;cap(x,y,x+(r()-.5)*3,y+h*.4,.35,6,{m:1});}
      if(T1==='Steel'){ell(x0+1.5,fy,1,1,9,{m:1});ell(x1-1.5,fy,1,1,9,{m:1});}}
    if(kind==='dragon'){const sl=hr*(1.7+hrng()*.5);const tipx=fx-hr*.6-sl,tipy=fy+hr*.35;
      poly([[fx+hr*.5,fy-hr*.7],[fx-hr*.4,fy-hr*.75],[tipx,tipy-hr*.25],[tipx+1,tipy+hr*.25],[fx-hr*.2,fy+hr*.85],[fx+hr*.7,fy+hr*.5]],1);
      cap(tipx+2,tipy+hr*.12,fx+hr*.1,fy+hr*.45,.4,6,{m:1});ell(tipx+1.6,tipy-hr*.12,.8,.6,58,{m:1});
      poly([[fx-hr*.85,fy-hr*.45],[fx+hr*.2,fy-hr*.6],[fx+hr*.1,fy-hr*.9],[fx-hr*.5,fy-hr*.75]],3);
      for(let i=0;i<2;i++)cap(fx+hr*.3,fy-hr*(.5-i*.4),fx+hr*(1.4+st*.3),fy-hr*(.9+i*.1)-st,.9+st*.2-i*.2,8,{r2:.35});
      for(let i=0;i<3;i++)tri(fx+hr*.4,fy+hr*(.1+i*.25),fx+hr*.4,fy+hr*(.35+i*.25),fx+hr*(1.1+i*.1),fy+hr*(.3+i*.35),3);
      mouths.forEach(m=>{if(Math.abs(m.x-fx)<hr*2&&Math.abs(m.y-fy)<hr*2){m.x=tipx+3;m.y=tipy+hr*.15;m.w=sl*.45;m.side=1;m.front=0;}});
      eyes.forEach(e=>{if(Math.abs(e.x-fx)<hr*1.5&&Math.abs(e.y-fy)<hr*1.5){e.y=fy-hr*.25;}});}
    if(kind==='viper'){rell(fx+hr*.15,fy+hr*.15,hr*1.15,hr*.75,.1,1);tri(fx-hr*.9,fy-hr*.3,fx-hr*.9,fy+hr*.45,fx-hr*1.7,fy+hr*.1,1);ell(fx-hr*1.45,fy,.7,.55,58,{m:1});
      cap(fx-hr*1.5,fy+hr*.3,fx+hr*.5,fy+hr*.55,.4,6,{m:1});poly([[fx-hr*.8,fy-hr*.45],[fx+hr*.1,fy-hr*.7],[fx-hr*.2,fy-hr*.25]],3);}
    if(kind==='bird'){const bk=/hawk|raptor|crow|eagle|talon|fossilwing/.test(nm)?'hook':/skewer|peck|heron|spear|lance/.test(nm)?'long':/gull/.test(nm)?'gull':/caw|squawk/.test(nm)?'parrot':/chirp|pip|swift|finch|gust|sparrow/.test(nm)?'cone':hp_(['cone','hook','long','cone','gull']);
      const bx_=fx-hr*.75,by_=fy+hr*.15,L8=hr*(bk==='long'?1.6:bk==='gull'?1.1:.8)+2;
      if(bk==='hook'){poly([[bx_+1,by_-hr*.35],[bx_-L8,by_-hr*.15],[bx_-L8-.5,by_+hr*.45],[bx_-L8+1.5,by_+hr*.2],[bx_+1,by_+hr*.35]],48);brow:poly([[fx-hr*.85,fy-hr*.42],[fx+hr*.05,fy-hr*.62],[fx,fy-hr*.32]],6);}
      else if(bk==='long'){tri(bx_+1,by_-hr*.3,bx_+1,by_+hr*.3,bx_-L8,by_+hr*.05,48);cap(bx_,by_+.3,bx_-L8+2,by_+.4,.3,6,{m:1});}
      else if(bk==='gull'){tri(bx_+1,by_-hr*.25,bx_+1,by_+hr*.35,bx_-L8,by_+hr*.1,42);ell(bx_-L8*.6,by_+hr*.2,.8,.7,44,{m:1});}
      else if(bk==='parrot'){const p=ell(bx_-1,by_,hr*.5,hr*.55,8);tri(bx_-hr*.4,by_,bx_-hr*.1,by_+hr*.5,bx_-hr*.55,by_+hr*.8,8,{p});cap(bx_-hr*.5,by_+hr*.1,bx_,by_+hr*.15,.3,6,{m:1});}
      else {tri(bx_+1,by_-hr*.32,bx_+1,by_+hr*.32,bx_-L8,by_+hr*.02,48);cap(bx_+.5,by_+.2,bx_-L8+1,by_+.2,.3,6,{m:1});}
      if(hrng()<.5)cap(fx-hr*.85,fy-hr*.1,fx+hr*.6,fy-hr*.05,.55,hp_([2,6,9]),{m:1});
      mouths.length=mouths.filter(m=>!(Math.abs(m.x-fx)<hr*2&&Math.abs(m.y-fy)<hr*2)).length?mouths.length:mouths.length;}
    if(kind==='insect'){const plate=hp_(['mandible','proboscis','mandible','horned']);rell(fx-hr*.2,fy+hr*.1,hr*.85,hr*.75,0,3,{m:1});
      cap(fx-hr*.05,fy-hr*.8,fx-hr*.05,fy+hr*.85,.35,6,{m:1});
      if(plate==='mandible'||plate==='horned'){cap(fx-hr*.7,fy+hr*.5,fx-hr*1.5,fy+hr*.35,.7,8);cap(fx-hr*1.5,fy+hr*.35,fx-hr*1.3,fy+hr*.75,.5,8);}
      if(plate==='proboscis'){let px=fx-hr*.8,py=fy+hr*.5;for(let i=0;i<5;i++){const a=Math.PI*.6+i*.7;const nx=px+Math.cos(a)*1.4,ny=py+Math.sin(a)*1.4;cap(px,py,nx,ny,.45,6);px=nx;py=ny;}}
      if(plate==='horned')cap(fx-hr*.4,fy-hr*.6,fx-hr*.9,fy-hr*1.4,.8,8,{r2:.35});}
    if(kind==='fish'){cap(fx+hr*.55,fy-hr*.55,fx+hr*.7,fy+hr*.6,.45,6,{m:1});cap(fx+hr*.85,fy-hr*.4,fx+hr*.95,fy+hr*.45,.35,6,{m:1});
      const lp=hp_(['lips','plain','jaw','lips']);const mo=mouths[0];if(lp==='lips'&&mo)ell(mo.x+.5,mo.y,hr*.2,hr*.15,7,{m:1});if(lp==='jaw'&&mo)cap(mo.x,mo.y+1.5,mo.x+hr*1.1,mo.y+2,.8,2,{m:1});}
    if(kind==='hood'){const hk=hp_(['peak','horns','curl','flat','peak']);const hy_=fy-hr*.95;
      if(hk==='peak')tri(fx-hr*.5,hy_+2,fx+hr*.5,hy_+2,fx+hr*.3,hy_-4-st*1.5,1);
      if(hk==='horns'){tri(fx-hr*.7,hy_+2,fx-hr*.25,hy_+1.5,fx-hr*.85,hy_-3-st,1);tri(fx+hr*.7,hy_+2,fx+hr*.25,hy_+1.5,fx+hr*.85,hy_-3-st,1);}
      if(hk==='curl'){cap(fx,hy_+2,fx+2,hy_-3,.9,1);ell(fx+2.5,hy_-3.5,1.6,1.6,1);ell(fx+2.5,hy_-3.5,.6,.6,6,{m:1});}}
    if(kind==='mammal'){
      let sub=CN.head||(f.ear==='mouse'?'rodent':f.ear==='bear'?'bear':f.tail==='horse'||/mare|steed|foal|stag|hart|buck|fawn|deer/.test(nm)?'equine':/bull|charge|rhino|tusk|trunk|goat|ram|wool/.test(nm)?'bovine':
        /monk|ape|yeti|zen|brawl|grapp|sumo|kick|mime|mind|psy/.test(nm)?'primate':/toad|frog|hop/.test(nm)?'amphib':/geck|lizard|chamel|tyrant|draglet/.test(nm)?'reptile':
        (CN.x.includes('whiskers')&&!f.snout)?'feline':f.snout||f.snoutLong?'canine':hp_(['feline','canine','bear','rodent','primate','plain']));
      if(fw){const ny_=fy+hr*.35;
        if(sub==='canine'){ell(fx,ny_+hr*.05,hr*.42,hr*.3,2);nose(fx,ny_-hr*.08,hr*.16);cap(fx,ny_+hr*.02,fx,ny_+hr*.22,.35,6,{m:1});}
        else if(sub==='feline'){ell(fx-hr*.2,ny_+hr*.12,hr*.24,hr*.18,2);ell(fx+hr*.2,ny_+hr*.12,hr*.24,hr*.18,2);tri(fx-hr*.12,ny_-hr*.05,fx+hr*.12,ny_-hr*.05,fx,ny_+hr*.08,7);}
        else if(sub==='rodent'){nose(fx,ny_-hr*.02,hr*.12,1);ell(fx-hr*.18,ny_+hr*.15,hr*.14,hr*.1,2,{m:1});ell(fx+hr*.18,ny_+hr*.15,hr*.14,hr*.1,2,{m:1});}
        else if(sub==='bear'){ell(fx,ny_+hr*.1,hr*.38,hr*.3,2);nose(fx,ny_-hr*.02,hr*.18);}
        else if(sub==='primate'){ell(fx,fy+hr*.05,hr*.72,hr*.62,2,{m:1});nose(fx,ny_-hr*.05,hr*.09);}
        else if(sub==='bovine'){ell(fx,ny_+hr*.2,hr*.5,hr*.3,7);ell(fx-hr*.18,ny_+hr*.18,hr*.07,hr*.06,58,{m:1});ell(fx+hr*.18,ny_+hr*.18,hr*.07,hr*.06,58,{m:1});}
        else if(sub==='equine'){rell(fx,ny_+hr*.25,hr*.36,hr*.42,0,1);ell(fx,ny_+hr*.45,hr*.3,hr*.2,2);ell(fx-hr*.12,ny_+hr*.45,hr*.05,hr*.05,58,{m:1});ell(fx+hr*.12,ny_+hr*.45,hr*.05,hr*.05,58,{m:1});}
        else if(sub==='amphib'){rell(fx,fy+hr*.15,hr*1.25,hr*.7,0,1,{m:2});}
        else if(sub==='reptile'){ell(fx,ny_+hr*.1,hr*.45,hr*.24,1);ell(fx-hr*.15,ny_,hr*.04,hr*.04,58,{m:1});ell(fx+hr*.15,ny_,hr*.04,hr*.04,58,{m:1});}
      } else {const tipx=fx-hr*(f.snoutLong?1.62:f.snout?1.2:.9);
        if(sub==='canine'){nose(tipx+.5,fy+hr*.2,hr*.17);cap(tipx+1,fy+hr*.45,fx-hr*.3,fy+hr*.55,.35,6,{m:1});}
        else if(sub==='feline'){ell(fx-hr*.75,fy+hr*.35,hr*.3,hr*.22,2);tri(fx-hr*.95,fy+hr*.12,fx-hr*.95,fy+hr*.3,fx-hr*1.12,fy+hr*.2,7);}
        else if(sub==='rodent'){tri(fx-hr*.6,fy,fx-hr*.6,fy+hr*.55,fx-hr*1.35,fy+hr*.3,1);nose(fx-hr*1.3,fy+hr*.25,hr*.11,1);}
        else if(sub==='bear'){ell(fx-hr*.9,fy+hr*.35,hr*.42,hr*.32,2);nose(fx-hr*1.25,fy+hr*.22,hr*.16);}
        else if(sub==='equine'){rell(fx-hr*.9,fy+hr*.45,hr*.75,hr*.42,.35,1);ell(fx-hr*1.45,fy+hr*.75,hr*.32,hr*.28,2);ell(fx-hr*1.6,fy+hr*.62,hr*.06,hr*.06,58,{m:1});
          mouths.forEach(m=>{if(Math.abs(m.x-fx)<hr*2){m.x=fx-hr*1.6;m.y=fy+hr*.92;}});}
        else if(sub==='bovine'){ell(fx-hr*1.0,fy+hr*.45,hr*.45,hr*.35,7);ell(fx-hr*1.25,fy+hr*.35,hr*.07,hr*.07,58,{m:1});}
        else if(sub==='primate'){ell(fx-hr*.35,fy+hr*.05,hr*.6,hr*.62,2,{m:1});nose(fx-hr*.8,fy+hr*.15,hr*.08);}
        else if(sub==='amphib'){rell(fx-hr*.2,fy+hr*.2,hr*1.2,hr*.62,-.05,1,{m:2});cap(fx-hr*1.2,fy+hr*.45,fx+hr*.5,fy+hr*.55,.4,6,{m:1});}
        else if(sub==='reptile'){tri(fx-hr*.4,fy-hr*.5,fx-hr*.4,fy+hr*.6,fx-hr*1.8,fy+hr*.25,1);ell(fx-hr*1.55,fy+hr*.1,.6,.5,58,{m:1});cap(fx-hr*1.6,fy+hr*.4,fx-hr*.2,fy+hr*.55,.35,6,{m:1});}
      }}
  })();
  // ---- spikes that actually sit on the body: rooted on the real outline and pointing outward ----
  const topAt=(x)=>{const X=Math.round(x*K);if(X<0||X>=N)return null;for(let y=0;y<N;y++)if(Lb[y*N+X])return y/K;return null;};
  const sideAt=(y,dir)=>{const Y=Math.round(y*K);if(Y<0||Y>=N)return null;if(dir<0){for(let x=0;x<N;x++)if(Lb[Y*N+x])return x/K;}else{for(let x=N-1;x>=0;x--)if(Lb[Y*N+x])return x/K;}return null;};
  function spikeAt(x,y,nx,ny,len,w,l,round){const p=++pid;const bx_=x-nx*.9,by_=y-ny*.9;const px=-ny,py=nx;
    if(round){ell(x+nx*len*.25,y+ny*len*.25,w*.6,w*.55,l,{p});return;}
    tri(bx_+px*w/2,by_+py*w/2,bx_-px*w/2,by_-py*w/2,x+nx*len,y+ny*len,l,{p});}
  function ridge(B,front,opt={}){if(!B)return;const n0=opt.n||3+st,l=opt.l||55;const L0=opt.len||Math.max(4.5,Math.min(9,B[3]*.55+st*1.5)),w0=opt.w||Math.max(2.8,L0*.62);
    if(front){const n=Math.max(3,Math.min(9,n0+2));for(let i=0;i<n;i++){const a=Math.PI*(1.12+.76*i/(n-1));const cs=Math.cos(a),sn=Math.sin(a);
        const x=B[0]+cs*B[2]*.8,y=B[1]+sn*B[3]*.8;const p=++pid;const L=(L0+2)*(1-Math.abs(i/(n-1)-.5)*.5);
        if(opt.round){ell(x+cs*B[2]*.25,y+sn*B[3]*.25,w0*.6,w0*.55,l,{p,m:2});continue;}
        tri(x-sn*w0*.6,y+cs*w0*.6,x+sn*w0*.6,y-cs*w0*.6,x+cs*(B[2]*.25+L),y+sn*(B[3]*.25+L),l,{p,m:2});}return;}
    const cx0=B[0]+(opt.shift||0)*B[2],x0=cx0-B[2]*(opt.span||.62),x1=cx0+B[2]*(opt.span||.62);const n=Math.max(2,Math.min(7,n0));
    for(let i=0;i<n;i++){const u=n===1?.5:i/(n-1);const x=x0+(x1-x0)*u;const y=topAt(x);if(y==null)continue;const yl=topAt(x-1.5),yr=topAt(x+1.5);
      let nx=0,ny=-1;if(yl!=null&&yr!=null){const sx=3,sy=yr-yl;const L=Math.hypot(sx,sy);nx=sy/L;ny=-sx/L;if(ny>-.4){ny=-.4;nx=Math.sign(nx)*.9;}}
      const mid=1-Math.abs(u-.5)*.6;spikeAt(x,y+.6,nx,ny,L0*mid*(opt.alt&&i%2?.7:1),w0*mid,l,opt.round);}}
  // ---- named extras (from the Wyldkin's name) ----
  (function(){const X=CN.x;if(!X.length||!A.face)return;const has=k=>X.includes(k);
    const[fx,fy]=A.face,hr=A.hr||5,[hx,hy]=A.head,[bx,by]=A.back,[tx,ty]=A.tail||A.back,B=A.body||[fx,fy+hr,hr,hr];const fw=A.front;const dir=fw?0:-1;
    const snoutX=fw?fx:fx-hr*(f.snoutLong?1.55:f.snout?1.15:.85),snoutY=fy+hr*(fw?.45:.3);
    if(has('whiskers')){const W=(sx,sy,sgn)=>{cap(sx,sy,sx+sgn*5,sy-1.5,.35,6);cap(sx,sy+1,sx+sgn*5,sy+2,.35,6);};if(fw){W(fx-hr*.45,fy+hr*.35,-1);W(fx+hr*.45,fy+hr*.35,1);}else W(snoutX+1,snoutY,-1);}
    if(has('blush')){if(fw){ell(fx-hr*.55,fy+hr*.28,hr*.17,hr*.11,7,{m:1});ell(fx+hr*.55,fy+hr*.28,hr*.17,hr*.11,7,{m:1});}else ell(fx-hr*.15,fy+hr*.35,hr*.2,hr*.12,7,{m:1});}
    if(has('spines'))ridge(fw?[B[0],(B[1]+hy)/2+1,Math.max(B[2],hr)*1.1,(B[1]-hy)/2+B[3]*.6]:B,fw,{n:5+st,len:Math.max(4,B[3]*.5+st),w:2.8});
    if(has('spikes')&&!has('spines'))ridge(B,fw,{n:3+st});
    if(has('antlers')){const L=5+st*3.5;[fw?-1:0,1].forEach((o,k)=>{if(fw&&o===0)return;const ox=hx+(fw?o*hr*.45:(k?hr*.35:-hr*.15)),oy=hy+2;const ex=ox+(o||1)*L*.45,ey=oy-L;cap(ox,oy,ex,ey,1+st*.15,8);cap(ox+(ex-ox)*.45,oy+(ey-oy)*.45,ox+(ex-ox)*.45-(o||1)*3,oy+(ey-oy)*.45-3-st,.8,8);if(st>=1)cap(ox+(ex-ox)*.75,oy+(ey-oy)*.75,ox+(ex-ox)*.75+(o||1)*3.5,oy+(ey-oy)*.75-2.5,.8,8);});}
    if(has('bullhorns')){[-1,1].forEach(o=>{const ox=hx+o*hr*.55+(fw?0:2),oy=hy+hr*.3;cap(ox,oy,ox+o*(4+st*1.5),oy-1,1.5+st*.3,8);cap(ox+o*(4+st*1.5),oy-1,ox+o*(5+st*1.5),oy-4-st,1+st*.2,8,{r2:.4});});}
    if(has('rhinohorn')){tri(snoutX+2,snoutY-hr*.25,snoutX+5,snoutY-hr*.3,snoutX+1-dir*0,snoutY-hr*.9-3-st*2,8);}
    if(has('ramhorns')||has('goathorns')){[-1,1].forEach(o=>{if(!fw&&o<0)return;const ox=hx+(fw?o*hr*.5:hr*.25),oy=hy+hr*.35;if(has('ramhorns')){const R=2.6+st*.8;ell(ox+o*R*.6,oy+R*.4,R+1,R+1,8);ell(ox+o*R*.6,oy+R*.4,R*.45,R*.45,6,{m:1});}else{cap(ox,oy,ox+o*2+2,oy-5-st*1.5,1.1+st*.2,8,{r2:.5});cap(ox+o*2+2,oy-5-st*1.5,ox+o*2+5,oy-3-st,.8,8);}});}
    if(has('beard')){tri(snoutX-1,snoutY+1,snoutX+3,snoutY+1,snoutX+.5,snoutY+5+st,9);}
    if(has('mane')){const n=6+st;for(let i=0;i<n;i++){const a=(fw?-Math.PI:-.3*Math.PI)+i*(fw?Math.PI*2:Math.PI*1.3)/n;ell(fx+Math.cos(a)*hr*1.05+(fw?0:2),fy+Math.sin(a)*hr*1.0,hr*.42,hr*.42,3,{m:2});}if(!fw)for(let i=0;i<3+st;i++)ell(fx+hr*.9+i*2.5,fy-hr*.5+i*2.2,2.4,2.4,3,{m:2});}
    if(has('ruff')){for(let i=0;i<4;i++)tri(fx-hr*.4+i*1.5,fy+hr*.6,fx-hr*.4+i*1.5+2,fy+hr*.6,fx-hr*.9+i*1.2,fy+hr*1.3,9,{m:2});}
    if(has('wool')){const r=mulberry32(sp.seed+21);const n=10+st*3;for(let i=0;i<n;i++){const a=r()*Math.PI*2,d=r()*.75;ell(B[0]+Math.cos(a)*B[2]*d,B[1]+Math.sin(a)*B[3]*d-B[3]*.2,2.6+st*.5,2.4+st*.5,9);}
      for(let i=0;i<4;i++){const a=-Math.PI*.9+i*.5;ell(fx+hr*.3+Math.cos(a)*hr*.75,fy+Math.sin(a)*hr*.75,hr*.32,hr*.3,9);}}
    if(has('hump')){ell(B[0]+1,B[1]-B[3]*.95,B[2]*.38,B[3]*.55,1,{m:2});if(st>=1)ell(B[0]+B[2]*.45,B[1]-B[3]*.85,B[2]*.3,B[3]*.45,1,{m:2});}
    if(has('volcano')){tri(B[0]-3,B[1]-B[3]*1.2,B[0]+5,B[1]-B[3]*1.2,B[0]+1,B[1]-B[3]*1.2-5-st*2,46);ell(B[0]+1,B[1]-B[3]*1.2-5-st*2,2,1.4,11);}
    if(has('trunk')){cap(snoutX+1,snoutY-1,snoutX-3,snoutY+4,hr*.22+.6,1);cap(snoutX-3,snoutY+4,snoutX-3,snoutY+9+st,hr*.18+.5,1,{p:pid,r2:hr*.14+.4});}
    if(has('tusks')){const tx0=fw?fx:snoutX+3,ty0=snoutY+1;[fw?-2:0,fw?2:3].forEach(o=>{cap(tx0+o,ty0,tx0+o-2,ty0+3+st,.9,9);cap(tx0+o-2,ty0+3+st,tx0+o,ty0+5+st,.7,9);});}
    if(has('crown')||has('icecrown')){const cx_=hx+(fw?0:1),cy_=hy+.5,w=hr*.75;const L=has('icecrown')?13:42;tri(cx_-w,cy_+1,cx_+w,cy_+1,cx_,cy_+1,L);for(let i=-1;i<=1;i++)tri(cx_+i*w*.7-1.6,cy_+1.5,cx_+i*w*.7+1.6,cy_+1.5,cx_+i*w*.7,cy_-3-(i?0:1.5),L);cap(cx_-w*.8,cy_+1,cx_+w*.8,cy_+1,.8,L);}
    if(has('bow')){const cx_=hx+(fw?hr*.45:hr*.2),cy_=hy+1;tri(cx_,cy_,cx_-3.5,cy_-2.5,cx_-3.5,cy_+2.5,44);tri(cx_,cy_,cx_+3.5,cy_-2.5,cx_+3.5,cy_+2.5,44);ell(cx_,cy_,1.2,1.2,44);}
    if(has('coin')){ell(fx-(fw?0:hr*.15),fy-hr*.6,1.8+st*.3,1.8+st*.3,42);}
    if(has('gem')){const gx=fx-(fw?0:hr*.15),gy_=fy-hr*.62;tri(gx-1.6,gy_,gx+1.6,gy_,gx,gy_-2.4,44);tri(gx-1.6,gy_,gx+1.6,gy_,gx,gy_+2,44);}
    if(has('nursecap')){const cy_=hy+.5;rell(hx,cy_,hr*.55,1.8,0,9);ell(hx,cy_-.2,1.2,1.2,44,{m:1});}
    if(has('eartufts')){tri(fx-hr*.85,fy-hr*.5,fx-hr*.4,fy-hr*.85,fx-hr*1.0,fy-hr*1.35-st,1);tri(fx+hr*.85,fy-hr*.5,fx+hr*.4,fy-hr*.85,fx+hr*1.0,fy-hr*1.35-st,1);}
    if(has('crest')&&plan!=='bird'){const n=2+st;for(let k=0;k<n;k++){const x=hx+(fw?(k-(n-1)/2)*2.4:1+k*2.2);const y=topAt(x);if(y==null)continue;spikeAt(x,y+.6,fw?(k-(n-1)/2)*.25:.45,-1,3.5+st+(k===Math.floor(n/2)?1.5:0),2.4,3);}}
    if(has('longtail')&&plan!=='bird'){for(let i=0;i<3;i++)feather(tx,ty,.25+i*.35,9+st*2-i,1.1,i%2?57:3);}
    if(has('forktail')){tri(tx-1,ty-1,tx+6,ty-4,tx+4,ty,1);tri(tx-1,ty+1,tx+6,ty+4,tx+4,ty,1);}
    if(has('hookbeak')){cap(fx-hr-2.5,fy+1.5,fx-hr-2,fy+3.5,.6,8);}
    if(has('parrotbeak')){const p=ell(fx-hr*.95,fy+1,2.6,2.8,8);tri(fx-hr*1.3,fy+1,fx-hr*.8,fy+3.5,fx-hr*1.25,fy+5,8,{p});}
    if(has('yellowbeak')){tri(fx-hr*.6,fy-1,fx-hr*.6,fy+2.5,fx-hr-4,fy+1.2,48);}
    if(has('fluffruff')){for(let i=0;i<5;i++)ell(fx+hr*.3+i*1.5,fy+hr*.7+((i%2)*1.2),2,2,9,{m:2});}
    if(has('totemstripes')){for(let i=0;i<3;i++)cap(B[0]-B[2]*.8,B[1]-B[3]*.3+i*4,B[0]+B[2]*.8,B[1]-B[3]*.3+i*4,.7,i%2?44:42,{m:1});}
    if(has('duckbill')){const bx_=fw?fx:fx-hr*.85,by_=fw?fy+hr*.35:fy+hr*.25;rell(bx_-(fw?0:2),by_,fw?hr*.55:hr*.6,hr*.26,0,48);cap(bx_-(fw?hr*.45:hr*.8),by_+.3,bx_+(fw?hr*.45:0),by_+.3,.35,6,{m:1});}
    if(has('wingarms')&&A.arm){rell(A.arm[0]+2,A.arm[1],2.6,5,.4,3);}
    if(has('hood')&&plan==='serpent'){rell(fx+2,fy+hr*.6,hr*1.05,hr*1.25,0,3,{m:2});}
    if(has('seahorse')){cap(fx-hr*.6,fy+hr*.2,fx-hr*1.7,fy+hr*.35,hr*.22+.3,1);}
    if(has('sharkfin')){tri(B[0]-3,B[1]-B[3]*.8,B[0]+5,B[1]-B[3]*.8,B[0]+3,B[1]-B[3]-7-st*2,1);}
    if(has('barbels')){cap(snoutX+1,snoutY+1,snoutX-2,snoutY+6,.45,6);cap(snoutX+2,snoutY+1,snoutX+1,snoutY+6,.45,6);}
    if(has('spout')){for(let i=-1;i<=1;i++)cap(hx+2,hy,hx+2+i*3,hy-5-st,.7,12);ell(hx+2,hy-1,1.5,1,12);}
    if(has('lure')){cap(hx,hy+1,hx-3,hy-4,.45,6);cap(hx-3,hy-4,hx-7,hy-2,.45,6);ell(hx-7,hy-1.5,1.8,1.8,47);}
    if(has('mantawings')){tri(B[0]-B[2]*.5,B[1]-2,B[0]+B[2]*.4,B[1]-2,B[0],B[1]-B[3]-9-st*2,3);tri(B[0]-B[2]*.5,B[1]+2,B[0]+B[2]*.4,B[1]+2,B[0],B[1]+B[3]+8+st*2,3);}
    if(has('coralbranches')){for(let i=0;i<3;i++){const x=B[0]-4+i*4;cap(x,B[1]-B[3]*.6,x+(i-1)*2,B[1]-B[3]-4-st*2,.9,40);}}
    if(has('clamshell')){const R=B[2]*1.12;const p=rell(B[0],B[1]-B[3]*.8,R,B[3]*.5,0,3);for(let i=-2;i<=2;i++)cap(B[0],B[1]-B[3]*.4,B[0]+i*R*.4,B[1]-B[3]*1.2,.5,6,{m:1});rell(B[0],B[1]+B[3]*.85,R,B[3]*.3,0,3,{m:2});}
    if(has('urchin')){for(let k=0;k<12;k++){const a=k*Math.PI/6;tri(B[0]+Math.cos(a)*B[2]*.75-1.4,B[1]+Math.sin(a)*B[3]*.75,B[0]+Math.cos(a)*B[2]*.75+1.4,B[1]+Math.sin(a)*B[3]*.75,B[0]+Math.cos(a)*(B[2]+6+st*2),B[1]+Math.sin(a)*(B[3]+6+st*2),3);}}
    if(has('scorptail')){let x=tx,y=ty;for(let i=0;i<4;i++){const nx=x+2,ny=y-4;ell(nx,ny,2,2,1);x=nx;y=ny;}tri(x-2,y-1,x+2,y-1,x-3,y+3,8);}
    if(has('mandibles')){cap(fx-hr*.6,fy+hr*.4,fx-hr*1.5,fy+hr*.1,.8,8);cap(fx-hr*.6,fy+hr*.6,fx-hr*1.5,fy+hr*.9,.8,8);}
    if(has('armor')){for(let i=0;i<3+st;i++)rell(B[0]-B[2]*.55+i*B[2]*.4,B[1]-B[3]*.55,B[2]*.24,B[3]*.4,0,3,{m:1});}
    if(has('mothwings')){rell(bx-2,by-6,9*s+3,6*s+2,-.9,3,{m:2});rell(bx+7,by-2,7*s+2,4.5*s+2,-.4,3,{m:2});ell(bx-5,by-10,2.2,2.2,9,{m:1});ell(bx+7,by-4,1.6,1.6,9,{m:1});}
    if(has('fuzz')){for(let i=0;i<3;i++)ell(fx+hr*.6+i*2,fy+hr*.8,1.6,1.6,9,{m:2});}
    if(has('featherantennae')){cap(hx-1,hy+1,hx-4,hy-6,.6,6);cap(hx+1,hy+1,hx+3,hy-6,.6,6);for(let i=0;i<3;i++){cap(hx-2-i,hy-1-i*1.6,hx-4-i,hy-2-i*1.6,.4,6);cap(hx+1.5+i*.6,hy-1-i*1.6,hx+3.5+i*.6,hy-2-i*1.6,.4,6);}}
    if(has('stinger')){tri(tx-1,ty-2,tx-1,ty+2,tx+6,ty+1,6);}
    if(has('bugstripes')){for(let i=0;i<3;i++)cap(B[0]+i*3,B[1]-B[3]*.9,B[0]+i*3,B[1]+B[3]*.9,.8,43,{m:1});}
    if(has('beetlehorn')){cap(fx-2,fy-1,fx-8,fy-11-st*2,1.9+st*.2,8,{r2:.6});cap(fx-6,fy-8-st*2,fx-9,fy-8-st*2,.7,8);}
    if(has('scythes')){cap(fx+1,fy+3,fx-6,fy+5,1.1,9);tri(fx-6,fy+3,fx-6,fy+7,fx-10,fy+2,9);}
    if(has('ladybug')){const R=B[2];ell(B[0],B[1]-B[3]*.2,R*1.02,B[3]*.92,44,{m:1});cap(B[0],B[1]-B[3],B[0],B[1]+B[3]*.6,.6,43,{m:1});for(let i=0;i<5;i++){const a=i*1.25+.5;ell(B[0]+Math.cos(a)*R*.55,B[1]-B[3]*.2+Math.sin(a)*B[3]*.5,1.5+st*.3,1.5+st*.3,43,{m:1});}}
    if(has('glowtail')){ell(tx,ty,3+st,2.6+st,47);ell(tx,ty,1.4,1.2,9,{m:1});}
    if(has('eyespots')){ell(bx-3,by-6,2.2,2.2,42,{m:1});ell(bx-3,by-6,1,1,43,{m:1});ell(bx+5,by-3,1.8,1.8,42,{m:1});}
    if(has('longlegs')){for(let i=0;i<3;i++){const lx=fx+4+i*5;cap(lx,fy+4,lx-6+i*3,gy-3,.6,6);}}
    if(has('ninjamask')){cap(fx-hr,fy-.5,fx+hr*.9,fy-.5,1.3,43,{m:1});cap(fx+hr*.8,fy-.5,fx+hr*1.6,fy+3,.6,44);}
    if(has('pinecone')){const n=4+st;for(let i=0;i<n;i++)for(let j=0;j<3;j++){const x=B[0]-B[2]*.6+i*B[2]*.35+(j%2)*1.5,y=B[1]-B[3]*.6+j*B[3]*.45;tri(x-1.6,y,x+1.6,y,x,y+2.4,46,{m:1});}}
    if(has('honeypot')){ell(B[0]+B[2]*.4,gy-4,3.2,3,46);ell(B[0]+B[2]*.4,gy-6.5,2.6,.9,42);}
    if(has('shellback')){ell(B[0],B[1]-B[3]*.55,B[2]*.95,B[3]*.75,3,{m:2});for(let i=-1;i<=1;i++)ell(B[0]+i*B[2]*.45,B[1]-B[3]*.7,B[2]*.18,B[3]*.22,46,{m:1});}
    if(has('rocks')){for(let i=0;i<3;i++)ell(B[0]-B[2]*.5+i*B[2]*.5,B[1]-B[3]*.85,2.4+st*.4,2+st*.4,53,{m:2});}
    if(has('dirt')){for(let i=0;i<4;i++)ell(B[0]-B[2]+i*B[2]*.6,gy-1,2.5,1.4,46,{m:2});}
    if(has('claws')){const cxl=fw&&A.arm?A.arm[0]:fx+hr*.4,cyl=fw&&A.arm?A.arm[1]+3:gy-1.5;for(let i=0;i<3;i++)tri(cxl-2+i*1.6,cyl,cxl-1+i*1.6,cyl,cxl-2.6+i*1.6,cyl+2.2,9);}
    if(has('drillnose')){tri(snoutX+2,snoutY-2,snoutX+2,snoutY+2,snoutX-6-st,snoutY,53);}
    if(has('crest')&&plan==='quad'){}
    if(has('furtufts')){for(let i=0;i<5;i++)tri(fx-hr+i*hr*.5,fy-hr*.75,fx-hr+i*hr*.5+2.4,fy-hr*.75,fx-hr+i*hr*.5+1,fy-hr*1.15-1,1);if(A.arm)ell(A.arm[0],A.arm[1]+2,2.6,2.2,9);}
    if(has('leafcrown')){for(let i=-1;i<=1;i++)rell(hx+i*3,hy-1,1.6,3.6+st*.5,i*.6,49);}
    if(has('vines')){cap(B[0]-B[2],B[1]-B[3]*.6,B[0]+B[2],B[1]+B[3]*.4,.7,49,{m:1});cap(B[0]-B[2],B[1]+B[3]*.2,B[0]+B[2]*.8,B[1]-B[3]*.7,.7,49,{m:1});}
    if(has('lilypad')){ell(hx,hy+1,hr*.95,hr*.3,49);tri(hx,hy+1,hx+hr*.5,hy-.5,hx+hr*.6,hy+1.5,1,{m:1});}
    if(has('wingsmall')){const mem=['Dragon','Ghost','Dark','Poison','Bug'].includes(T1);const Lw=8+st*3;if(fw){[-1,1].forEach(d=>{if(mem)batWing(B[0]+d*B[2]*.6,B[1]-B[3]*.4,Lw,{arm:-.8,flip:d<0,behind:1});else featherWing(B[0]+d*B[2]*.6,B[1]-B[3]*.4,Lw,{arm:-.8,flip:d<0,behind:1,n:4});});}else{if(mem)batWing(bx,by+1,Lw,{arm:-1.0,behind:1});else featherWing(bx,by+1,Lw,{arm:-.9,behind:1,n:4});}}
    if(has('mushroomcap')){const w=hr*1.35+st,cy_=hy+hr*.2;const p=rell(hx+(fw?0:1),cy_,w,hr*.7,0,3);ell(hx+(fw?0:1),cy_+hr*.55,w*.95,hr*.25,3,{p});for(let i=0;i<4;i++)ell(hx-w*.55+i*w*.38,cy_-hr*.2+(i%2)*2,1.4,1.2,9,{m:1});}
    if(has('cactusspines')){const r=mulberry32(sp.seed+5);for(let i=0;i<9;i++){const x=Math.round(B[0]+(r()-.5)*B[2]*1.6),y=Math.round(B[1]+(r()-.5)*B[3]*1.6);dots.push([x,y]);}}
    if(has('flowertop')){for(let k=0;k<5;k++){const a=k*Math.PI*2/5;ell(hx+Math.cos(a)*2,hy-1+Math.sin(a)*1.6,1.6,1.4,40);}ell(hx,hy-1,1,1,42);}
    if(has('acorncap')){const p=rell(hx,hy+hr*.25,hr*1.05,hr*.55,0,46);for(let i=-2;i<=2;i++)cap(hx+i*hr*.35,hy-hr*.15,hx+i*hr*.35,hy+hr*.55,.35,6,{m:1});cap(hx,hy-hr*.2,hx+1,hy-hr*.2-2.5,.7,46);}
    if(has('leafblade')&&A.arm){rell(A.arm[0]-2,A.arm[1]-5,1.8,6,-.4,49);}
    if(has('bellhead')){tri(hx-hr*.9,hy+hr*.4,hx+hr*.9,hy+hr*.4,hx,hy-hr*.9,3,{m:2});}
    if(has('trapjaw')){for(let i=0;i<4;i++){tri(fx-hr*.7+i*hr*.45,fy+hr*.2,fx-hr*.5+i*hr*.45,fy+hr*.2,fx-hr*.6+i*hr*.45,fy+hr*.55,9);}}
    if(has('pitcher')){ell(hx,hy+1,hr*.85,hr*.35,3,{m:2});}
    if(has('flowerhead')&&!A.plant){for(let k=0;k<6;k++){const a=k*Math.PI/3;ell(hx+Math.cos(a)*3.2,hy-1.5+Math.sin(a)*2.6,2.2,1.8,40);}ell(hx,hy-1.5,1.4,1.4,42);}
    if(has('sunpetals')){for(let k=0;k<10;k++){const a=k*Math.PI/5;tri(B[0]+Math.cos(a)*B[2]*.9,B[1]+Math.sin(a)*B[3]*.9,B[0]+Math.cos(a+.3)*B[2]*.9,B[1]+Math.sin(a+.3)*B[3]*.9,B[0]+Math.cos(a+.15)*(B[2]+4+st*2),B[1]+Math.sin(a+.15)*(B[3]+4+st*2),42,{m:2});}}
    if(has('palmfronds')){for(let i=-2;i<=2;i++)rell(hx+i*3,hy-2-Math.abs(i)*-.5,1.8,5+st,i*.45,49,{m:2});}
    if(has('dandelion')){for(let k=0;k<8;k++){const a=k*Math.PI/4;cap(hx,hy,hx+Math.cos(a)*5,hy-3+Math.sin(a)*4,.45,9);ell(hx+Math.cos(a)*5,hy-3+Math.sin(a)*4,1.4,1.4,9);}}
    if(has('sprout')){cap(hx,hy+1,hx,hy-3,.6,49);rell(hx-2,hy-3.5,2.2,1.2,.4,49);rell(hx+2,hy-4,2.2,1.2,-.4,49);}
    if(has('clockface')){ell(B[0],B[1],3,3,9,{m:1});cap(B[0],B[1],B[0],B[1]-2,.4,6,{m:1});cap(B[0],B[1],B[0]+1.6,B[1],.4,6,{m:1});}
    if(has('brain')){for(let i=-1;i<=1;i++)ell(hx+i*hr*.45,hy+1.5,hr*.32,hr*.28,40);cap(hx,hy+.5,hx,hy+3,.4,6,{m:1});}
    if(has('wisptail')){for(let i=0;i<3;i++)tri(B[0]-B[2]*.6+i*B[2]*.6,B[1]+B[3]*.6,B[0]-B[2]*.3+i*B[2]*.6,B[1]+B[3]*.6,B[0]-B[2]*.5+i*B[2]*.6+2,B[1]+B[3]+5+st,1,{m:2});}
    if(has('lantern')){cap(hx,hy+1,hx,hy-3,.5,6);ell(hx,hy-5,2.4+st*.4,3+st*.4,47);cap(hx-2.4,hy-7.5,hx+2.4,hy-7.5,.6,6);}
    if(has('skullmask')){ell(fx,fy,hr*.95,hr*.85,45,{m:1});if(!fw)ell(fx-hr*.6,fy+hr*.35,hr*.4,hr*.3,45,{m:1});}
    if(has('stitches')){for(let i=0;i<3;i++){const x=B[0]-B[2]*.4+i*B[2]*.4,y=B[1]+B[3]*.2;cap(x-1.2,y-1.2,x+1.2,y+1.2,.35,6,{m:1});cap(x-1.2,y+1.2,x+1.2,y-1.2,.35,6,{m:1});}}
    if(has('button')){ell(B[0]+B[2]*.35,B[1]-B[3]*.1,1.6,1.6,44,{m:1});}
    if(has('sheet')){for(let i=0;i<4;i++)tri(B[0]-B[2]+i*B[2]*.55,B[1]+B[3]*.6,B[0]-B[2]+i*B[2]*.55+B[2]*.55,B[1]+B[3]*.6,B[0]-B[2]+i*B[2]*.55+B[2]*.27,B[1]+B[3]+4+st,1,{m:2});}
    if(has('tombstone')){rell(B[0]+B[2]+3,gy-6,3,6,0,53,{m:2});ell(B[0]+B[2]+3,gy-11,3,3,53,{m:2});cap(B[0]+B[2]+3,gy-10,B[0]+B[2]+3,gy-5,.4,6,{m:1});}
    if(has('hood')&&plan==='biped'){ell(hx,hy+hr*.6,hr*1.15,hr*1.05,43,{m:2});}
    if(has('gems')){ell(B[0],B[1],2.2,2.2,44,{m:1});ell(B[0]-3,B[1]+3,1.6,1.6,49,{m:1});ell(B[0]+3,B[1]+3,1.6,1.6,42,{m:1});}
    if(has('gas')){for(let i=0;i<5;i++){const a=i*1.3;ell(B[0]+Math.cos(a)*(B[2]+3),B[1]+Math.sin(a)*(B[3]+3),3,2.6,3,{m:2});}}
    if(has('skullmark')){ell(B[0],B[1]+B[3]*.25,2.4,2.2,9,{m:1});dots.push([B[0]-1,B[1]+B[3]*.22],[B[0]+1,B[1]+B[3]*.22]);}
    if(has('drips')){for(let i=0;i<4;i++){const x=B[0]-B[2]*.7+i*B[2]*.45;cap(x,B[1]+B[3]*.6,x,B[1]+B[3]+2+(i%2)*2,1.2,1,{r2:.6,m:2});}}
    if(has('starmarks')){[[-.45,-.4],[.5,-.2],[.1,.45]].forEach(([u,v])=>{const x=B[0]+u*B[2],y=B[1]+v*B[3];cap(x-1.6,y,x+1.6,y,.4,42,{m:1});cap(x,y-1.6,x,y+1.6,.4,42,{m:1});});}
    if(has('eggshell')){const yy=B[1]+B[3]*.05;for(let i=0;i<6;i++)tri(B[0]-B[2]+i*B[2]*.36,yy,B[0]-B[2]+i*B[2]*.36+B[2]*.36,yy,B[0]-B[2]+i*B[2]*.36+B[2]*.18,yy-3,9,{m:1});ell(B[0],B[1]+B[3]*.5,B[2]*1.02,B[3]*.55,9,{m:1});}
    if(has('clownface')){ell(fx,fy+hr*.45,hr*.35,hr*.22,44,{m:1});}
    if(has('speakerears')){[-1,1].forEach(o=>{ell(hx+o*hr*.95,hy+hr*.8,hr*.42,hr*.42,3,{m:2});ell(hx+o*hr*.95,hy+hr*.8,hr*.2,hr*.2,43,{m:1});});}
    if(has('fuse')){cap(hx,hy+1,hx+2,hy-4,.7,6);ell(hx+2.5,hy-5,1.6,1.6,47);}
    if(has('coils')){for(let i=-1;i<=1;i+=2){ell(fx+i*hr*1.25,fy,hr*.35,hr*.35,54);ell(fx+i*hr*1.25,fy,hr*.15,hr*.15,6,{m:1});}}
    if(has('antenna')){cap(hx,hy+1,hx,hy-4-st,.5,6);ell(hx,hy-5-st,1.4,1.4,44);}
    if(has('pixelblocks')){for(let i=0;i<4;i++){const x=Math.round(B[0]-B[2]+i*B[2]*.6),y=Math.round(B[1]+B[3]*.75+(i%2)*2);for(let a=0;a<3*K;a++)for(let b=0;b<3*K;b++)put(x*K+a,y*K+b,3,0,pid+1);}pid++;}
    if(has('bolts')){[[-.6,-.4],[.6,-.4],[-.6,.4],[.6,.4]].forEach(([u,v])=>{ell(B[0]+u*B[2],B[1]+v*B[3],1.2,1.2,9,{m:1});});}
    if(has('gear')){const gx=B[0]+B[2]*.15,gy2=B[1];for(let k=0;k<8;k++){const a=k*Math.PI/4;ell(gx+Math.cos(a)*4,gy2+Math.sin(a)*4,1.2,1.2,6,{m:1});}ell(gx,gy2,3,3,6,{m:1});ell(gx,gy2,1.4,1.4,9,{m:1});}
    if(has('bigjaw')){rell(fx,fy+hr*.85,hr*.9,hr*.5,0,3);}
    if(has('gloves')&&A.arm){ell(A.arm[0]-1,A.arm[1]+2,3+st*.4,2.8+st*.4,44);ell(B[0]+B[2]*1.25,B[1]+2,2.8+st*.4,2.6+st*.4,44,{m:2});}
    if(has('headband')){cap(hx-hr*.95,hy+hr*.55,hx+hr*.95,hy+hr*.55,1,44,{m:1});cap(hx+hr*.9,hy+hr*.55,hx+hr*1.5,hy+hr*1.1,.6,44);}
    if(has('belt')){cap(B[0]-B[2],B[1]+B[3]*.3,B[0]+B[2],B[1]+B[3]*.3,1.3,43,{m:1});ell(B[0],B[1]+B[3]*.3,2,1.6,42,{m:1});}
    if(has('topknot')){ell(hx,hy+.5,1.8,1.6,43);}
    if(has('beads')){for(let i=0;i<5;i++)ell(B[0]-B[2]*.6+i*B[2]*.3,B[1]-B[3]*.55+Math.abs(i-2)*1.2,1,1,42,{m:1});}
    if(has('boneclub')&&A.arm){cap(A.arm[0],A.arm[1]+2,A.arm[0]-3,A.arm[1]-6,1,45);ell(A.arm[0]-3,A.arm[1]-7,1.8,1.6,45);}
    if(has('dress')){tri(B[0]-B[2]*1.3,B[1]+B[3]*1.05,B[0]+B[2]*1.3,B[1]+B[3]*1.05,B[0],B[1]-B[3]*.2,3,{m:2});}
    if(has('compass')){cap(B[0],B[1]-2,B[0],B[1]-6,.7,44,{m:1});cap(B[0],B[1]+2,B[0],B[1]+5,.7,9,{m:1});}
    if(has('claybands')){for(let i=0;i<2;i++)cap(B[0]-B[2],B[1]-B[3]*.2+i*B[3]*.5,B[0]+B[2],B[1]-B[3]*.2+i*B[3]*.5,.7,44,{m:1});}
    if(has('crystals')){for(let i=0;i<3+st;i++){const x=B[0]-B[2]*.5+i*B[2]*.35,y=B[1]-B[3]*.7;tri(x-1.6,y+1,x+1.6,y+1,x,y-5-((i%2)?1:3)-st,50,{m:2});}}
    if(has('moonmark')){ell(fx,fy-hr*.45,2.4,2.4,42,{m:1});ell(fx+1,fy-hr*.5,2,2,1,{m:1});}
    if(has('sunrays')){for(let k=0;k<8;k++){const a=k*Math.PI/4;tri(B[0]+Math.cos(a-.2)*B[2],B[1]+Math.sin(a-.2)*B[3],B[0]+Math.cos(a+.2)*B[2],B[1]+Math.sin(a+.2)*B[3],B[0]+Math.cos(a)*(B[2]+4+st),B[1]+Math.sin(a)*(B[3]+4+st),42,{m:2});}}
    if(has('auroraribbon')){cap(tx,ty,tx+4,ty-6,1,49);cap(tx+4,ty-6,tx+1,ty-11,1,40);}
    if(has('branches')){cap(hx,hy+1,hx-5,hy-5,1,46);cap(hx,hy+1,hx+5,hy-6,1,46);ell(hx-5,hy-6,2.6,2.2,49);ell(hx+5,hy-7,2.8,2.4,49);}
    if(has('glider')){tri(B[0]-B[2]*.9,B[1],B[0]+B[2]*.9,B[1],B[0],B[1]+B[3]+6,3,{m:2});tri(B[0]-B[2]*.9,B[1]-1,B[0]-B[2]*1.6,B[1]+B[3]*.8,B[0],B[1]+B[3],3,{m:2});}
    if(has('bunnyears')){rell(hx-2,hy-6,1.6,5,-.25,1);rell(hx+3,hy-6,1.6,5,.25,1);rell(hx-2,hy-6,.7,3.6,-.25,7,{m:1});rell(hx+3,hy-6,.7,3.6,.25,7,{m:1});}
    if(has('mushroomback')){const p=rell(B[0]+1,B[1]-B[3]-2,B[2]*.75,B[3]*.6,0,44);for(let i=0;i<3;i++)ell(B[0]-B[2]*.35+i*B[2]*.35,B[1]-B[3]-3+(i%2),1.3,1.1,9,{m:1});cap(B[0]+1,B[1]-B[3]*.9,B[0]+1,B[1]-B[3]*.3,1.4,45);}
    if(has('butterflywings')){rell(bx-3,by-8,8*s+3,7*s+2,-.6,3,{m:2});rell(bx+6,by-3,6*s+2,5*s+2,-.2,40,{m:2});ell(bx-5,by-11,2.4,2.4,9,{m:1});ell(bx-5,by-11,1.1,1.1,43,{m:1});}
    // signature features
    if(has('tailtip')&&A.tail){const[x,y]=A.tail,T=f.tipShape,L=3;if(T==='flame'){tri(x-2.5,y+1,x+2.5,y+1,x,y-6-st,L);ell(x,y,2.2,2,L);}else if(T==='leaf'){rell(x+1,y-2,2,4.5+st,.6,49);}else if(T==='heart'){ell(x-1.2,y-1,1.8,1.8,44);ell(x+1.2,y-1,1.8,1.8,44);tri(x-3,y-.5,x+3,y-.5,x,y+3,44);}
      else if(T==='star'){for(let k=0;k<5;k++){const a=-Math.PI/2+k*Math.PI*2/5;tri(x,y,x+Math.cos(a-.4)*1.5,y+Math.sin(a-.4)*1.5,x+Math.cos(a)*4,y+Math.sin(a)*4,42);}}else if(T==='ball'){ell(x,y,2.6+st*.3,2.6+st*.3,3);}else if(T==='fork'){tri(x,y,x-3,y-5,x-1,y-1,L);tri(x,y,x+3,y-5,x+1,y-1,L);}
      else if(T==='feather'){for(let i=0;i<3;i++)rell(x+i-1,y-3,1.2,4,(i-1)*.5,9);}else{tri(x-3,y,x+3,y,x,y-5,6);ell(x,y,2,2,6);}}
    if(has('chestfluff')){const cx_=fw?fx:fx+hr*.4,cy_=fw?fy+hr*1.0:fy+hr*.9;for(let i=0;i<3;i++)tri(cx_-3+i*2,cy_,cx_-1+i*2,cy_,cx_-2+i*2,cy_+3+(i===1?1.5:0),9);ell(cx_,cy_,3.2,1.8,9);}
    if(has('cheektufts')){if(fw){tri(fx-hr*.9,fy+hr*.1,fx-hr*.9,fy+hr*.5,fx-hr*1.45,fy+hr*.45,1);tri(fx+hr*.9,fy+hr*.1,fx+hr*.9,fy+hr*.5,fx+hr*1.45,fy+hr*.45,1);}else tri(fx+hr*.4,fy+hr*.4,fx+hr*.9,fy+hr*.5,fx+hr*.7,fy+hr*1.1,1);}
    if(has('backfin')){tri(B[0]-B[2]*.4,B[1]-B[3]*.8,B[0]+B[2]*.3,B[1]-B[3]*.8,B[0]-B[2]*.1,B[1]-B[3]-5-st*2,3);}
    if(has('shoulderspikes'))ridge(B,fw,{n:2+Math.min(st,1),len:4+st,l:8,span:.22,shift:fw?0:-.45});
    if(has('hornsingle')&&!has('rhinohorn')){cap(hx+(fw?0:-1),hy+1.5,hx+(fw?0:-3),hy-4-st*2,1.2+st*.2,8,{r2:.4});}
    if(has('antennae')&&!has('featherantennae')){cap(hx-1.5,hy+1,hx-3.5,hy-5-st,.45,6);cap(hx+1.5,hy+1,hx+3.5,hy-5-st,.45,6);ell(hx-3.5,hy-5-st,1.3,1.3,f.iris?44:3);ell(hx+3.5,hy-5-st,1.3,1.3,f.iris?44:3);}
    if(has('collar')){const cy_=fw?fy+hr*.85:fy+hr*.75,cx_=fw?fx:fx+hr*.3;rell(cx_,cy_,hr*.75,1.3,fw?0:.5,44);ell(cx_,cy_+1.6,1.3,1.3,42);}
    if(has('legbands')){cap(B[0]-B[2]*.9,gy-5,B[0]+B[2]*.9,gy-5,.6,3,{m:1});}
    if(has('curl')){const cx_=hx+(fw?0:1);cap(cx_,hy+1,cx_+2,hy-3,.7,1);ell(cx_+1,hy-3.5,1.6,1.6,1);ell(cx_+1,hy-3.5,.6,.6,6,{m:1});}
    if(has('flametip')&&A.tail&&!has('tailtip')){const[x,y]=A.tail;tri(x-2.5,y+1,x+2.5,y+1,x,y-7-st,11);ell(x,y-1,1.4,2,47,{m:1});}
    if(has('embers')){for(let i=0;i<3;i++)ell(B[0]-B[2]*.5+i*B[2]*.5,B[1]-B[3]-3-(i%2)*2,1,1,47);}
    if(has('flamecrest')){for(let i=0;i<3;i++)tri(hx-3+i*2.5,hy+2,hx-1+i*2.5,hy+2,hx-2+i*2.5,hy-3-st-(i===1?2:0),11);}
    if(has('finhead')){tri(hx-1,hy+2,hx+4,hy+2,hx+3,hy-4-st,12);}
    if(has('bubbles')){ell(fx-hr*1.3,fy-hr*.8,1.4,1.4,50);ell(fx-hr*1.6,fy-hr*1.4,1,1,50);}
    if(has('fintail')&&A.tail){const[x,y]=A.tail;tri(x,y,x+4,y-4,x+4,y+3,12);}
    if(has('leaftail')&&A.tail){const[x,y]=A.tail;rell(x+1,y-2,2.2,5+st,.5,49);cap(x,y,x+2,y-5,.35,6,{m:1});}
    if(has('flowerear')){const ex=hx+(fw?hr*.5:hr*.2),ey=hy+1;for(let k=0;k<5;k++){const a=k*Math.PI*2/5;ell(ex+Math.cos(a)*1.6,ey+Math.sin(a)*1.6,1.3,1.3,40);}ell(ex,ey,.9,.9,42);}
    if(has('leafcollar')){for(let i=0;i<4;i++)rell(fx-hr*.6+i*hr*.4+(fw?0:hr*.4),fy+hr*.85,1.4,2.8,(i-1.5)*.4,49);}
    if(has('boltmark')){const x=B[0],y=B[1]-B[3]*.2;cap(x-2,y-3,x+1,y,.6,47,{m:1});cap(x+1,y,x-1,y+1,.6,47,{m:1});cap(x-1,y+1,x+2,y+4,.6,47,{m:1});}
    if(has('zapears')){tri(hx-hr*.6,hy+2,hx-hr*.2,hy+2,hx-hr*.9,hy-4-st,47);tri(hx+hr*.6,hy+2,hx+hr*.2,hy+2,hx+hr*.9,hy-4-st,47);}
    if(has('icicles')){for(let i=0;i<3+st;i++){const x=B[0]-B[2]*.6+i*B[2]*.4;tri(x-1.2,B[1]+B[3]*.7,x+1.2,B[1]+B[3]*.7,x,B[1]+B[3]+3+(i%2)*2,50);}}
    if(has('frostcollar')){for(let i=0;i<4;i++)tri(fx-hr*.6+i*hr*.4,fy+hr*.7,fx-hr*.4+i*hr*.4,fy+hr*.7,fx-hr*.5+i*hr*.4,fy+hr*1.3,50);}
    if(has('orbs')){for(let i=0;i<2+st;i++){const a=i*2.2+.4;ell(B[0]+Math.cos(a)*(B[2]+5),B[1]-B[3]*.4+Math.sin(a)*(B[3]*.6),1.6,1.6,20);}}
    if(has('starmark')&&!has('starmarks')){const x=fx-(fw?0:hr*.1),y=fy-hr*.55;cap(x-1.6,y,x+1.6,y,.45,42,{m:1});cap(x,y-1.6,x,y+1.6,.45,42,{m:1});}
    if(has('scar')){cap(fx-hr*.5,fy-hr*.6,fx+(fw?hr*.1:-hr*.2),fy+hr*.1,.45,45,{m:1});}
    if(has('spots2')){const r=mulberry32(sp.seed+77);for(let i=0;i<5;i++)ell(B[0]+(r()-.5)*B[2]*1.4,B[1]+(r()-.6)*B[3]*1.2,1.4,1.2,20,{m:1});}
    // markings
    if(f.pat==='tiger'&&['quad','sitq','biped','golem','blob','fish','seal','mole','puff'].includes(plan)){
      // tapered stripes that start at the top of the body and stay inside it (no lines crossing legs, head or background)
      const n=3+(st>1?1:0),top=B[1]-B[3],len=B[3]*(fw?.8:.9);
      for(let i=0;i<n;i++){const xc=B[0]-B[2]*.55+i*(B[2]*1.1/(n-1));const w0=Math.max(1.1,B[2]*.11);
        for(let y=Math.floor(top*K);y<=(top+len)*K;y++){const t=(y/K-top)/len;if(t<0||t>1)continue;const xm=(xc+(fw?0:t*2.2))*K,hw=w0*(1-t*.85)*K;
          for(let x=Math.floor(xm-hw);x<=xm+hw;x++){const dx=(x/K-B[0])/(B[2]*.97),dy=(y/K-B[1])/(B[3]*.97);if(dx*dx+dy*dy>1)continue;if(x<0||y<0||x>=N||y>=N||!Lb[y*N+x])continue;if(Lb[y*N+x]!==1&&Lb[y*N+x]!==2)continue;Lb[y*N+x]=59;}}}}
    if(f.pat==='diamonds'){for(let i=0;i<3;i++){const x=B[0]-B[2]*.45+i*B[2]*.45,y=B[1]-B[3]*.55;tri(x-1.8,y,x+1.8,y,x,y-2.2,3,{m:1});tri(x-1.8,y,x+1.8,y,x,y+2.2,3,{m:1});}}
    if(f.pat==='chevron'){const x=fw?B[0]:B[0]-B[2]*.3,y=B[1]-B[3]*.1;for(let i=0;i<2;i++){cap(x-3,y+i*2.5,x,y+2+i*2.5,.6,3,{m:1});cap(x,y+2+i*2.5,x+3,y+i*2.5,.6,3,{m:1});}}
    if(f.pat==='star'){const x=fw?B[0]:B[0]-B[2]*.2,y=B[1];for(let k=0;k<5;k++){const a=-Math.PI/2+k*Math.PI*2/5;tri(x,y,x+Math.cos(a-.5)*1.4,y+Math.sin(a-.5)*1.4,x+Math.cos(a)*3.2,y+Math.sin(a)*3.2,9,{m:1});}}
    if(f.pat==='freckles'){[[-.5,.2],[-.3,.35],[.3,.35],[.5,.2]].forEach(([u,v])=>{if(!fw&&u>0)return;dots.push([fx+u*hr,fy+v*hr]);});}
    if(f.pat==='bolt'){const x=B[0]+B[2]*.2,y=B[1]-B[3]*.5;cap(x,y,x-2,y+2.5,.55,3,{m:1});cap(x-2,y+2.5,x+1,y+3,.55,3,{m:1});cap(x+1,y+3,x-1,y+6,.55,3,{m:1});}
    if(f.pat==='heart'){const x=fw?B[0]:B[0]-B[2]*.2,y=B[1]+B[3]*.1;ell(x-1,y-1,1.3,1.3,44,{m:1});ell(x+1,y-1,1.3,1.3,44,{m:1});tri(x-2.3,y-.6,x+2.3,y-.6,x,y+2,44,{m:1});}
    if(f.pat==='split'){rell(B[0],B[1]+B[3]*.45,B[2]*1.05,B[3]*.6,0,3,{m:1});}
    if(has('flippers')){rell(B[0]-B[2]-1,B[1]+B[3]*.3,2,4,.6,1,{m:2});rell(B[0]+B[2]+1,B[1]+B[3]*.3,2,4,-.6,1,{m:2});}
  })();
  if(f.eye==='top')eyes.forEach(e=>{ell(e.x,e.y-1.5,e.r+1.4,e.r+1.2,1);e.y-=2;});
  if(f.eye==='cyclops'&&eyes.length>=2&&eyes[0].front){const a=eyes[0],b=eyes[1];eyes.splice(0,eyes.length,{x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:a.r*1.5,front:true});}
  if(f.eye==='cyclops')f.eye='round';
  // ---- type decorations ----
  function decor(T,L,major){
    const[bx,by]=A.back,[tx,ty]=A.tail||A.back,[hx,hy]=A.head;const n=2+st;
    switch(T){
      case 'Fire':if(A.pupa)break;{const p=tri(tx-2.5-st,ty+1,tx+2.5+st,ty+1,tx+(st?1:0),ty-6-st*2.5,L);ell(tx,ty,2.2+st*.6,2.2+st*.6,L,{p});ell(tx,ty-1,1.2+st*.3,1.4+st*.4,40+1,{m:1});}
        if(st>=2&&major)for(let i=0;i<3;i++)tri(hx-4+i*4,hy+2,hx-2+i*4,hy+2,hx-3+i*4,hy-4-(i%2)*2,L);break;
      case 'Grass':if(A.plant)break;{const lp=rell(hx+2,hy-2,2+st*.6,4.5+st,.6,L);cap(hx+.5,hy+1,hx+3.5,hy-5-st,.35,6,{m:1});}
        if(st>=1&&!A.larva){const p=ell(bx,by,4+st*1.5,3+st,L);ell(bx-1,by-1,2+st*.6,1.5+st*.5,13,{m:1});if(st>=2){ell(bx-4,by-2,2.5,2.5,40);ell(bx+3,by-3,2.2,2.2,40);ell(bx-4,by-2,.9,.9,8,{m:1});}}break;
      case 'Water':if(A.float&&!A.blob)break;tri(bx-3-st,by+2,bx+3+st,by+2,bx+2,by-4-st*2,L);if(!A.front)ell(A.face[0]-A.hr*.4,A.face[1]-A.hr*.75,1.5+st*.5,1.2,L,{m:1});break;
      case 'Electric':{let x=tx,y=ty;const p=++pid;for(let i=0;i<2+st;i++){const nx=x+(i%2?-3:4),ny=y-4;cap(x,y,nx,ny,1.2+st*.25,L,{p});x=nx;y=ny;}if(A.front)tri(hx-6,hy+3,hx-3,hy+3,hx-8,hy-3,L);if(major&&A.body)ell(A.face[0]-(A.front?A.hr*.55:A.hr*.1),A.face[1]+A.hr*.35,A.hr*.2,A.hr*.15,40,{m:1});break;}
      case 'Ice':if(A.body)ridge(A.body,!!A.front,{n,l:L,alt:1,len:4+st*1.5,w:2.6});break;
      case 'Rock':if(A.body)ridge(A.body,!!A.front,{n,l:L,round:1,len:4,w:4.4+st*.8});break;
      case 'Steel':ell(hx,hy+2,3+st,1.6+st*.3,L);if(st>=1&&A.body)ell(A.body[0],A.body[1]-A.body[3]*.3,A.body[2]*.55,A.body[3]*.25,L,{m:1});break;
      case 'Dragon':{const o=A.front?[-3,3]:[1,5];o.forEach(dx=>cap(hx+dx,hy+2,hx+dx+3,hy-4-st*2,1.4,8,{r2:.4}));if(st>=1&&A.body)ridge(A.body,!!A.front,{n,l:L,len:3+st,w:2.4});break;}
      case 'Ghost':if(!A.float)tri(tx-3,ty+2,tx+3,ty+2,tx+1,ty-6-st,L);break;
      case 'Psychic':ell(A.face[0]+(A.front?0:A.hr*.1),A.face[1]-A.hr*.58,1.7+st*.4,1.7+st*.4,L,{m:1});if(st>=2)ell(tx,ty,2.2,2.2,L);break;
      case 'Poison':if(A.body){const r=mulberry32(sp.seed+3);for(let i=0;i<3+st;i++)ell(A.body[0]+(r()-.5)*A.body[2]*1.4,A.body[1]+(r()-.6)*A.body[3]*1.2,1.5,1.3,L,{m:1});}break;
      case 'Bug':if(!A.noEar||A.blob){cap(hx-2,hy+1,hx-5,hy-6,.8,6);cap(hx+2,hy+1,hx+5,hy-6,.8,6);ell(hx-5,hy-6,1.3,1.3,L);ell(hx+5,hy-6,1.3,1.3,L);}break;
      case 'Fighting':if(A.arm)ell(A.arm[0],A.arm[1],2.5,1.4,L,{m:1});break;
      case 'Dark':if(!A.pupa&&!A.larva&&A.face)ell(A.face[0]-(A.front?0:A.hr*.3),A.face[1]-A.hr*.08,A.hr*(A.front?.85:.55),A.hr*.3,L,{m:1});if(st>=1&&!A.noEar)tri(hx-3,hy+3,hx+3,hy+3,hx+5,hy-4-st,L);break;
      case 'Ground':if(A.body)for(let i=0;i<2+st;i++)ell(A.body[0]-A.body[2]*.4+i*4,A.body[1]-A.body[3]*.7,1,A.body[3]*.25,L,{m:1});break;
      case 'Flying':if(!['bird','bug','bat','drake','owl','puff','orb','plant','star','spider','seal'].includes(plan)&&!CN.x.includes('wingsmall')&&!CN.x.includes('mantawings')&&A.body){const B_=A.body,Lw=9+st*3;if(A.front)[-1,1].forEach(d=>featherWing(B_[0]+d*B_[2]*.6,B_[1]-B_[3]*.4,Lw,{arm:-.8,flip:d<0,behind:1,n:4}));else featherWing(A.back[0],A.back[1]+1,Lw,{arm:-.9,behind:1,n:4});}break;
      case 'Normal':break;
    }
  }
  decor(T1,D1,true);if(T2)decor(T2,D2,false);
  // ---- palette ----
  const pr=mulberry32(sp.seed+11);
  let main=adj(hex2rgb(TYPE_COLOR[T1]),(pr()-.5)*.14,(pr()-.5)*.18,(pr()-.5)*.07);
  const NATURAL=['#b08858','#8a6a50','#a0a0a8','#d8c8a0','#c07a48','#707888','#c8a070','#9a7a68'];
  if(T1==='Normal')main=adj(hex2rgb(NATURAL[Math.floor(pr()*NATURAL.length)]),(pr()-.5)*.08,(pr()-.5)*.1);
  if(CN.col)main=adj(hex2rgb(CN.col),(pr()-.5)*.06,(pr()-.5)*.08,(pr()-.5)*.02);
  if(sp.rar==='L'||sp.rar==='M')main=adj(main,.03,.12);
  if(femShift){main=adj(main,.09,.08,.07);f.bw*=.95;}
  const bellyC=T2&&!CN.col?mix(hex2rgb(TYPE_COLOR[T2]),[248,240,216],.5):mix(main,[250,242,220],.62);
  let accent=T2?adj(hex2rgb(TYPE_COLOR[T2]),-.04):adj(main,-.16,.05,.06);
  if(CN.col2)accent=hex2rgb(CN.col2);
  if(femShift)accent=mix(accent,[245,120,170],.35);else if(CN.col&&TYPE_COLOR[T1]){const tc=hex2rgb(TYPE_COLOR[T1]);const d=Math.abs(rgb2hsl(tc)[0]-rgb2hsl(main)[0]);if(d>.06&&!T2)accent=tc;}
  const spikeC=(()=>{const a=rgb2hsl(accent),m=rgb2hsl(main);return(Math.abs(a[0]-m[0])>.06||Math.abs(a[2]-m[2])>.18)?accent:adj(main,-.42,-.05);})();
  const wingC=adj(main,-.1,-.02),tipC=CN.col2?hex2rgb(CN.col2):(sp.rar==='L'||sp.rar==='M')?accent:adj(main,-.3,-.04);
  const pal={59:adj(main,-.26,-.04),58:[44,32,38],56:wingC,57:tipC,55:spikeC,1:main,2:bellyC,3:accent,6:adj(main,-.35,-.25),7:[240,150,170],8:[240,220,160],9:[250,250,250],40:[255,140,180],41:[230,240,255],42:[240,200,60],43:[44,40,52],44:[220,60,70],45:[236,228,206],46:[150,100,60],47:[255,236,120],48:[240,160,50],49:[80,170,70],50:[200,236,255],51:[70,140,230],53:[150,150,160],54:[250,220,70]};
  TYPES.forEach((t,i)=>{pal[10+i]=hex2rgb(DECOR_COL[t]);});
  const ramps={};const rampOf=l=>ramps[l]||(ramps[l]=makeRamp(pal[l]||main));
  // ---- distance field per part ----
  const Dd=new Float32Array(N*N);const INF=1e6;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(!Lb[i]){Dd[i]=0;continue;}const p=Pt[i];let b=false;
    for(let dy=-1;dy<=1&&!b;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;if(gp(x+dx,y+dy)!==p||!get(x+dx,y+dy)){b=true;break;}}Dd[i]=b?1:INF;}
  const relax=(x,y,dx,dy,w)=>{const i=y*N+x,j=(y+dy)*N+(x+dx);if(!inb(x+dx,y+dy)||!Lb[j]||Pt[j]!==Pt[i])return;if(Dd[j]+w<Dd[i])Dd[i]=Dd[j]+w;};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(Lb[y*N+x]){relax(x,y,-1,-1,1.41);relax(x,y,0,-1,1);relax(x,y,1,-1,1.41);relax(x,y,-1,0,1);}
  for(let y=N-1;y>=0;y--)for(let x=N-1;x>=0;x--)if(Lb[y*N+x]){relax(x,y,1,1,1.41);relax(x,y,0,1,1);relax(x,y,-1,1,1.41);relax(x,y,1,0,1);}
  const maxD={};for(let i=0;i<N*N;i++)if(Lb[i]){const p=Pt[i];if(!(maxD[p]>=Dd[i]))maxD[p]=Dd[i];}
  const Hh=new Float32Array(N*N);for(let i=0;i<N*N;i++)if(Lb[i]){const m=Math.max(1.5,maxD[Pt[i]]);Hh[i]=Math.sqrt(Math.min(1,Dd[i]/m));}
  const hAt=(x,y,p)=>(!inb(x,y)||!Lb[y*N+x]||Pt[y*N+x]!==p)?0:Hh[y*N+x];
  const Lx=-.5,Ly=-.62,Lz=.6,ln=Math.hypot(Lx,Ly,Lz);
  const shiny=SHINY.has(T1);
  const c=mkCanvas(N,N),cx=c.getContext('2d'),img=cx.createImageData(N,N);
  const setPx=(x,y,col)=>{if(!inb(x,y))return;const i=(y*N+x)*4;img.data[i]=col[0];img.data[i+1]=col[1];img.data[i+2]=col[2];img.data[i+3]=255;};
  const tex=T1==='Rock'||T1==='Ground'||T2==='Rock';
  const blk=(x,y,col)=>{const X=Math.round(x)*K,Y=Math.round(y)*K;for(let a=0;a<K;a++)for(let b=0;b<K;b++)setPx(X+a,Y+b,col);};
  const hl=(x,y,col)=>{for(let a=0;a<K;a++)for(let b=0;b<K;b++)if(get(Math.round(x)+a,Math.round(y)+b))setPx(Math.round(x)+a,Math.round(y)+b,col);};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=y*N+x,l=Lb[i];if(!l)continue;const p=Pt[i];const R=rampOf(l);
    const gx=hAt(x+1,y,p)-hAt(x-1,y,p),gyv=hAt(x,y+1,p)-hAt(x,y-1,p);
    let nx=-gx*1.6,ny=-gyv*1.6,nz=1;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
    let I=(nx*Lx+ny*Ly+nz*Lz)/ln;I=I*.85+.15*Hh[i];
    let t=I<.42?0:I<.62?1:I<.8?2:I<.93?3:4;
    if(tex&&(((x/K|0)*7+(y/K|0)*13+sp.seed)%11===0))t=Math.max(0,t-1);
    let col=R[t];
    if(shiny&&I>.96&&l===1)col=mix(R[4],[255,255,255],.5);
    // outlines
    let ext=false,front=false,behind=false;
    for(const[dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(!inb(xx,yy)||!Lb[yy*N+xx]){ext=true;continue;}const q=Pt[yy*N+xx];if(q<p)front=true;else if(q>p)behind=true;}
    if(!ext)for(const[dx,dy] of [[K,0],[-K,0],[0,K],[0,-K]]){const xx=x+dx,yy=y+dy;if(!inb(xx,yy)||!Lb[yy*N+xx]){ext=true;break;}}
    if(ext){const lit=(x>0&&!Lb[i-1])||(y>0&&!Lb[i-N]);col=lit&&I>.55?R[0]:adj(R[0],-.14,.05);}
    else if(front)col=adj(R[0],-.06);
    else if(behind)col=R[Math.max(0,t-1)];
    setPx(x,y,col);
  }
  // toe dots
  dots.forEach(([x,y])=>{if(get64(Math.round(x),Math.round(y)))blk(x,y,adj(main,-.4,-.2));});
  // mouths (style comes from the name / species)
  const MS=f.mouth||'smile';
  mouths.forEach(m=>{const dk=adj(main,-.45,-.2);const X=Math.round(m.x),Y=Math.round(m.y);const W_=[255,255,255],PK=[230,110,140];
    const on=(x,y)=>get64(x,y);const P=(x,y,c)=>{if(on(x,y))blk(x,y,c);};
    if(m.front){const w=Math.max(1,Math.round(m.w));
      if(MS==='o'){P(X,Y,dk);P(X-1,Y,dk);P(X,Y+1,dk);P(X-1,Y+1,dk);return;}
      if(MS==='big'){const ww=w+1;for(let k=-ww;k<=ww;k++)for(let d=0;d<=2;d++){if(d===2&&Math.abs(k)>=ww-1)continue;P(X+k,Y+d,d===2?PK:dk);}for(let k=-ww+1;k<ww;k+=2)P(X+k,Y,W_);return;}
      if(MS==='w'){for(let k=-w;k<=w;k++)P(X+k,Y+((Math.abs(k)%2)?0:-1)*(k===0?0:1)+(k===0?0:0),dk);P(X,Y-1,dk);return;}
      if(MS==='zig'){const ww=w+1;for(let k=-ww;k<=ww;k++){P(X+k,Y,dk);P(X+k,Y+1,dk);if(k%2===0)P(X+k,Y,W_);else P(X+k,Y+1,W_);}return;}
      if(MS==='stitch'){for(let k=-w;k<=w;k++){P(X+k,Y,dk);if(k%2===0){P(X+k,Y-1,dk);P(X+k,Y+1,dk);}}return;}
      const curve=MS==='frown'?1:MS==='line'?0:-1;const ww=MS==='grin'?Math.round(w*1.7)+1:w;
      for(let k=-ww;k<=ww;k++)P(X+k,Y+(Math.abs(k)===ww?curve:0),dk);
      if(MS==='buck'){P(X,Y+1,W_);P(X-1,Y+1,W_);}
      if(MS==='tongue'){P(X,Y+1,PK);P(X+1,Y+1,PK);}
      if(m.fang||MS==='fangs'){P(X-ww+1,Y+1,W_);P(X+ww-1,Y+1,W_);}
    } else {const w=Math.max(1,Math.round(m.w));
      if(MS==='o'){P(X,Y,dk);P(X+1,Y,dk);P(X,Y-1,dk);return;}
      const ww=MS==='grin'||MS==='big'?w+2:w;for(let k=0;k<=ww;k++)P(X+k,Y,dk);
      if(MS==='smile'||MS==='grin'||MS==='tongue')P(X+ww,Y-1,dk);if(MS==='frown')P(X+ww,Y+1,dk);
      if(MS==='big'){for(let k=0;k<ww;k++)P(X+k,Y+1,PK);}
      if(MS==='w'){P(X+1,Y+1,dk);}
      if(MS==='zig'){for(let k=0;k<=ww;k+=2)P(X+k,Y+1,W_);}
      if(MS==='buck'){P(X,Y+1,W_);P(X+1,Y+1,W_);}
      if(MS==='tongue')P(X+1,Y+1,PK);
      if(m.fang||MS==='fangs')P(X+1,Y+1,W_);}});
  // eyes
  const irisC=hex2rgb(f.iris);const E=f.eye;const dark=[28,22,32];
  const glowC=T1==='Ghost'?[190,255,235]:T1==='Psychic'?[255,170,230]:T1==='Fire'?[255,220,120]:T1==='Poison'?[230,160,255]:T1==='Dark'?[255,90,90]:[200,245,255];
  const lid=adj(main,-.5,-.1);
  const fillE=(cxx,cyy,rx,ry,fn)=>{for(let y=Math.floor(cyy-ry-1);y<=cyy+ry+1;y++)for(let x=Math.floor(cxx-rx-1);x<=cxx+rx+1;x++){const dx=(x+.5-cxx)/rx,dy=(y+.5-cyy)/ry;if(dx*dx+dy*dy<=1){const c=fn(x,y,dx,dy);if(c)setPx(x,y,c);}}};
  const ring=(cxx,cyy,rx,ry,c,topOnly)=>{const inE=(x,y)=>{const dx=(x+.5-cxx)/rx,dy=(y+.5-cyy)/ry;return dx*dx+dy*dy<=1;};for(let y=Math.floor(cyy-ry-K-1);y<=cyy+ry+K+1;y++)for(let x=Math.floor(cxx-rx-K-1);x<=cxx+rx+K+1;x++){if(inE(x,y))continue;let nb=false;for(let d=1;d<=K&&!nb;d++)nb=inE(x+d,y)||inE(x-d,y)||inE(x,y+d)||inE(x,y-d);if(nb){if(!topOnly||y<=cyy)setPx(x,y,c);}}};
  if(E!=='visor')eyes.forEach(e=>{const r=e.r*K,cxx=e.x*K,cyy=e.y*K;
    if(e.slit){for(let k=-K;k<=K;k++)for(let t=0;t<K;t++)setPx(Math.round(cxx+k),Math.round(cyy)+t,[40,30,40]);return;}
    if(E==='beady'){const rr=Math.max(1.1,r*.6);fillE(cxx,cyy,rr*.85,rr,()=>dark);hl(Math.round(cxx-rr*.3),Math.round(cyy-rr*.4),[255,255,255]);return;}
    if(E==='happy'){const w=Math.max(1,Math.round(r*.9));for(let k=-w;k<=w;k++){const y=Math.round(cyy-(1-(k/w)*(k/w))*r*.7);for(let t=0;t<K;t++)setPx(Math.round(cxx+k),y+t,dark);}return;}
    if(E==='button'){fillE(cxx,cyy,r*.85,r*.85,()=>[30,24,34]);setPx(Math.round(cxx-.5),Math.round(cyy-.5),[110,100,120]);setPx(Math.round(cxx+.5),Math.round(cyy+.5),[110,100,120]);return;}
    if(E==='hollow'){fillE(cxx,cyy,r*1.05,r*1.1,()=>[18,14,22]);setPx(Math.round(cxx),Math.round(cyy),glowC);return;}
    if(E==='glow'){fillE(cxx,cyy,r*.9,r,(x,y,dx,dy)=>dy>.45?adj(glowC,-.12):glowC);ring(cxx,cyy,r*.9,r,lid);hl(Math.round(cxx-r*.3),Math.round(cyy-r*.4),[255,255,255]);return;}
    if(E==='compound'){fillE(cxx,cyy,r*1.15,r*1.25,(x,y)=>((x+y)%3===0)?[70,58,100]:[36,28,56]);hl(Math.round(cxx-r*.4),Math.round(cyy-r*.5),[255,255,255]);setPx(Math.round(cxx-r*.4)+1,Math.round(cyy-r*.5),[200,210,255]);return;}
    if(E==='pixel'){const h=Math.max(1,Math.round(r*.8));for(let y=-h;y<=h;y++)for(let x=-h;x<=h;x++)setPx(Math.round(cxx)+x,Math.round(cyy)+y,(Math.abs(x)===h||Math.abs(y)===h)?[20,40,50]:[120,255,210]);return;}
    if(E==='gem'){const h=Math.max(1.5,r);for(let y=Math.floor(cyy-h);y<=cyy+h;y++)for(let x=Math.floor(cxx-h);x<=cxx+h;x++){if(Math.abs(x+.5-cxx)+Math.abs(y+.5-cyy)<=h)setPx(x,y,(y<cyy?[255,140,200]:[200,60,140]));}hl(Math.round(cxx-.5),Math.round(cyy-h*.4),[255,255,255]);return;}
    const rx=r*.85,ry=r;const ox=e.front?0:-r*.28;const owl=E==='owl',slit=E==='slit';const ic=owl?[245,170,40]:irisC;
    const inE=(x,y)=>{const dx=(x+.5-cxx)/rx,dy=(y+.5-cyy)/ry;return dx*dx+dy*dy<=1;};
    for(let y=Math.floor(cyy-ry-1);y<=cyy+ry+1;y++)for(let x=Math.floor(cxx-rx-1);x<=cxx+rx+1;x++){
      if(!inE(x,y))continue;const top=(y+.5-cyy)/ry;
      if(E==='sleepy'&&top<-.1){setPx(x,y,lid);continue;}
      if(E==='angry'&&(y+.5)<cyy-ry*.35+((x+.5-cxx)*(e.front?(cxx<A.face[0]*K?-.5:.5):-.5))){continue;}
      if(E==='almond'&&Math.abs(top)>.7)continue;
      let col=[252,252,252];
      const ir=owl?.85:.62;const ix=(x+.5-cxx-ox)/(rx*ir),iy=(y+.5-cyy-r*.1)/(ry*(owl?.85:.75));
      if(ix*ix+iy*iy<=1){col=ic;if(iy>.2)col=adj(ic,-.15);const px_=(x+.5-cxx-ox)/(rx*(slit?.12:.32)),py_=(y+.5-cyy-r*.1)/(ry*(slit?.7:.42));if(px_*px_+py_*py_<=1)col=[28,22,32];}
      setPx(x,y,col);}
    ring(cxx,cyy,rx,ry,lid,true);
    hl(Math.round(cxx+ox-r*.3),Math.round(cyy-r*.35),[255,255,255]);if(r>2.2)hl(Math.round(cxx+ox+r*.2),Math.round(cyy+r*.35),[230,240,255]);
  });
  if(femLook&&!['visor','pixel','compound','hollow','glow','button','happy','beady'].includes(E))eyes.forEach(e=>{const r=e.r*K,cxx=e.x*K,cyy=e.y*K;const out=e.front?(e.x<A.face[0]?-1:1):1;
    for(let k=0;k<2;k++){const x=Math.round(cxx+out*(r*.55+k*K*.9)),y=Math.round(cyy-r*.85-k*K*.6);for(let a=0;a<K;a++)for(let b=0;b<K;b++)setPx(x+a,y+b,[30,22,30]);}});
  if(E==='visor'&&eyes.length){const xs=eyes.map(e=>e.x),y0=Math.round(eyes[0].y),r=eyes[0].r;const x0=Math.round(Math.min(...xs)-r-.5),x1=Math.round(Math.max(...xs)+r+.5);
    for(let x=x0;x<=x1;x++){for(let d=-1;d<=1;d++)if(get64(x,y0+d))blk(x,y0+d,d===0?[150,255,250]:[60,200,230]);if(get64(x,y0-2))blk(x,y0-2,[30,30,40]);if(get64(x,y0+2))blk(x,y0+2,[30,30,40]);}}
  if(f.brow&&!['visor','hollow','glow','happy','pixel','button'].includes(E))eyes.forEach(e=>{const r=e.r,y=Math.round(e.y-r-1.2);const inner=e.front?(e.x<A.face[0]?1:-1):-1;
    for(let k=-1;k<=1;k++){const x=Math.round(e.x+k*r*.6);const dy=f.brow==='angry'?(k*inner>0?1:k===0?0:-1):(k*inner>0?-1:k===0?0:1);blk(x,y+dy,[30,24,30]);if(r>2)blk(x+inner,y+dy,[30,24,30]);}});
  cx.putImageData(img,0,0);
  const b=mkCanvas(N,N),bx=b.getContext('2d');bx.translate(N,0);bx.scale(-1,1);bx.drawImage(c,0,0);
  return{front:c,back:b,float:!!A.float};
}
function spriteOf(sid,fem){const k=fem?sid+'f':sid;return SPRITES[k]||(SPRITES[k]=genSprite(SPECIES[sid],!!fem));}
// Pink versions of a Wyldkin's sprites (BunnyRX easter egg)
const PINKSPR={};
function pinkCanvas(src){const c=mkCanvas(src.width,src.height),x=c.getContext('2d');x.drawImage(src,0,0);const im=x.getImageData(0,0,c.width,c.height),d=im.data;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<20)continue;const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);let l=(mx+mn)/2,s=mx===mn?0:l>.5?(mx-mn)/(2-mx-mn):(mx-mn)/(mx+mn);
    if(l<.13||(s<.1&&l>.86))continue;let h=0;if(mx!==mn){h=mx===r?((g-b)/(mx-mn))%6:mx===g?(b-r)/(mx-mn)+2:(r-g)/(mx-mn)+4;h*=60;}
    const nh=(322+((h%360)+360)%360*0.06)/360,ns=Math.min(.85,Math.max(.4,s*.55+.38)),nl=Math.min(.93,l*.9+.1);
    const q=nl<.5?nl*(1+ns):nl+ns-nl*ns,p=2*nl-q,f=t=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};
    d[i]=f(nh+1/3)*255;d[i+1]=f(nh)*255;d[i+2]=f(nh-1/3)*255;}
  x.putImageData(im,0,0);return c;}
function pinkSpriteOf(sid,fem){const k=fem?sid+'f':sid;if(PINKSPR[k])return PINKSPR[k];const s=spriteOf(sid,fem);return PINKSPR[k]={front:pinkCanvas(s.front),back:pinkCanvas(s.back),float:s.float};}
function monSpr(m){const fm=!!m&&monGender(m)==='f';return m&&typeof monIsPink==='function'&&monIsPink(m)?pinkSpriteOf(m.sid,fm):spriteOf(m.sid,fm);}
// little male / female symbol drawn next to a Wyldkin's level
function drawGender(c,x,y,g){if(!g)return;c.fillStyle=g==='m'?'#3070e0':'#e04888';const P=(px,py,w=1,h=1)=>c.fillRect(x+px,y+py,w,h);
  if(g==='m'){P(1,3,3,1);P(0,4,1,3);P(4,4,1,3);P(1,7,3,1);P(4,1,3,1);P(6,1,1,3);P(5,2,1,1);P(4,3,1,1);}
  else{P(1,0,3,1);P(0,1,1,3);P(4,1,1,3);P(1,4,3,1);P(2,5,1,3);P(1,6,3,1);}}

// ===================== TILES (shaded, neighbor-aware) =====================
const TS=16;const TCACHE={};
function px(x,c,X,Y,w=1,h=1){x.fillStyle=typeof c==='string'?c:css(c);x.fillRect(X,Y,w,h);}
function tileCanvas(fn){const c=mkCanvas(TS,TS),x=c.getContext('2d');fn(x);return c;}
const RP=h=>makeRamp(hex2rgb(h));
const PAL={snow:RP('#e8f0f8'),sand:RP('#ecd8a0'),cave:RP('#9a8470'),cwall:RP('#6a5848'),pine:RP('#2f7a5a'),palm:RP('#4aa848'),gold:RP('#e0b040'),grass:RP('#80c860'),path:RP('#e0c690'),tree:RP('#3c9a44'),trunk:RP('#8a5a34'),water:RP('#4c94e4'),rock:RP('#9a94a4'),wood:RP('#c08a58'),wall:RP('#efe0c0'),
  floor:RP('#d6a46a'),gym:RP('#c4bcae'),metal:RP('#8a9ab0'),steel:RP('#5a6c88'),glass:RP('#80c0f0'),reed:RP('#a8c860'),mud:RP('#7ab49c')};
const ROOFC={U:'#8890a8',u:'#4a3c38',y:'#8a7058',N:'#f08cc8',G:'#d8a838',R:'#d05040',B:'#4878d0',Q:'#8890a8',L:'#3ca08c',M:'#e09030',Z:'#405878'};
function hsh(x,y,s){let h=(x*374761393+y*668265263+s*1442695041)|0;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)/4294967296;}
function grassBase(x,seed=0){const g=PAL.grass;px(x,g[2],0,0,16,16);
  for(let i=0;i<22;i++){const X=Math.floor(hsh(i,1,seed)*16),Y=Math.floor(hsh(i,2,seed)*16);px(x,hsh(i,3,seed)<.5?g[3]:g[1],X,Y);}
  for(let i=0;i<3;i++){const X=1+Math.floor(hsh(i,4,seed)*12),Y=3+Math.floor(hsh(i,5,seed)*11);px(x,g[1],X,Y);px(x,g[1],X+2,Y);px(x,g[0],X+1,Y+1);px(x,g[3],X,Y-1);px(x,g[3],X+2,Y-1);}}
let GROUND='.';
function groundBase(x,seed,g){g=g||GROUND;if(g===':')snowBase(x,seed);else if(g===';')sandBase(x,seed);else if(g==='q')caveBase(x,seed);else grassBase(x,seed);}
function snowBase(x,seed=0){const s=PAL.snow;px(x,s[2],0,0,16,16);for(let i=0;i<14;i++){const X=Math.floor(hsh(i,1,seed)*16),Y=Math.floor(hsh(i,2,seed)*16);px(x,hsh(i,3,seed)<.6?s[1]:s[4],X,Y);}for(let i=0;i<2;i++){const X=2+Math.floor(hsh(i,4,seed)*11),Y=3+Math.floor(hsh(i,5,seed)*10);px(x,s[1],X,Y,3,1);px(x,s[4],X,Y-1,3,1);}}
function sandBase(x,seed=0){const s=PAL.sand;px(x,s[2],0,0,16,16);for(let i=0;i<20;i++){const X=Math.floor(hsh(i,1,seed+9)*16),Y=Math.floor(hsh(i,2,seed+9)*16);px(x,hsh(i,3,seed)<.5?s[1]:s[3],X,Y);}px(x,s[1],3+seed%7,9,3,1);px(x,s[3],3+seed%7,8,3,1);}
function caveBase(x,seed=0){const s=PAL.cave;px(x,s[2],0,0,16,16);for(let i=0;i<16;i++){const X=Math.floor(hsh(i,1,seed+3)*16),Y=Math.floor(hsh(i,2,seed+3)*16);px(x,hsh(i,3,seed)<.6?s[1]:s[3],X,Y);}px(x,s[0],2+seed%9,6,2,1);px(x,s[4],2+seed%9,5,2,1);}
function pathBase(x,seed=0){const p=PAL.path;px(x,p[2],0,0,16,16);for(let i=0;i<18;i++){const X=Math.floor(hsh(i,7,seed)*16),Y=Math.floor(hsh(i,8,seed)*16);px(x,hsh(i,9,seed)<.6?p[1]:p[3],X,Y);}
  for(let i=0;i<2;i++){const X=2+Math.floor(hsh(i,10,seed)*11),Y=2+Math.floor(hsh(i,11,seed)*11);px(x,p[4],X,Y,2,1);px(x,p[0],X,Y+1,2,1);}}
function floorBase(x,X0=0,Y0=0){const f=PAL.floor;px(x,f[2],0,0,16,16);for(let r=0;r<4;r++){px(x,f[1],0,r*4+3,16,1);px(x,f[3],0,r*4,16,1);const o=Math.floor(hsh(X0,Y0+r,3)*14)+1;px(x,f[1],o,r*4,1,3);}for(let i=0;i<5;i++)px(x,f[1],Math.floor(hsh(i,X0,Y0)*16),Math.floor(hsh(i,Y0,X0)*16),2,1);}
function gymBase(x){const g=PAL.gym;px(x,g[2],0,0,16,16);px(x,g[1],0,15,16,1);px(x,g[1],15,0,1,16);px(x,g[3],0,0,15,1);px(x,g[3],0,0,1,15);px(x,g[4],2,2,4,1);px(x,g[4],2,3,1,2);px(x,g[1],8,8,8,1);px(x,g[1],8,8,1,8);}
function metalBase(x){const m=PAL.metal;px(x,m[2],0,0,16,16);px(x,m[1],0,7,16,1);px(x,m[1],7,0,1,16);px(x,m[3],0,8,16,1);px(x,m[3],8,0,1,16);[[2,2],[13,2],[2,13],[13,13]].forEach(([a,b])=>{px(x,m[4],a,b);px(x,m[0],a+1,b+1);});}
function drawRock(x){const r=PAL.rock;px(x,'rgba(0,0,0,.18)',2,13,13,2);x.fillStyle=css(r[0]);x.beginPath();x.ellipse(8,9,7,6,0,0,7);x.fill();x.fillStyle=css(r[1]);x.beginPath();x.ellipse(8,8.6,6.2,5.2,0,0,7);x.fill();x.fillStyle=css(r[2]);x.beginPath();x.ellipse(7.5,8,5,4.3,0,0,7);x.fill();x.fillStyle=css(r[3]);x.beginPath();x.ellipse(6.5,6.8,3,2.2,0,0,7);x.fill();px(x,r[4],5,5,2,1);px(x,r[0],9,9,1,2);px(x,r[0],10,11,2,1);}
function drawTree(x,seed,gk){groundBase(x,seed,gk);const t=PAL.tree,k=PAL.trunk;px(x,'rgba(0,0,0,.2)',3,13,11,3);px(x,k[1],6,10,4,5);px(x,k[2],6,10,2,5);px(x,k[0],9,10,1,5);px(x,k[3],6,10,1,3);
  const blob=(cx,cy,r,c)=>{x.fillStyle=css(c);x.beginPath();x.arc(cx,cy,r,0,7);x.fill();};
  blob(8,7.5,7.6,t[0]);blob(8,7,7,t[1]);blob(7,6.2,5.8,t[2]);blob(5.8,4.8,3.4,t[3]);blob(5,4,1.6,t[4]);
  for(let i=0;i<7;i++){const a=hsh(i,seed,5)*6.28,r=2+hsh(i,seed,6)*4;const X=Math.round(8+Math.cos(a)*r),Y=Math.round(7+Math.sin(a)*r);px(x,Y>7?t[0]:t[3],X,Y);}
  px(x,t[1],11,10,2,1);px(x,t[0],3,10,2,1);}
function drawTall(x,seed,pal){groundBase(x,seed,pal===PAL.snow?':':'.');const g=pal||PAL.grass;
  for(let row=0;row<2;row++)for(let col=0;col<2;col++){const ox=col*8,oy=row*8+1;
    px(x,g[0],ox+1,oy+5,7,2);
    [[1,2,4],[3,0,6],[5,1,5],[7,2,4]].forEach(([bx,top,h])=>{px(x,g[1],ox+bx-(bx>4?0:0),oy+top+1,1,h);px(x,g[3],ox+bx,oy+top,1,2);});
    [[2,1,5],[4,0,6],[6,1,5]].forEach(([bx,top,h])=>{px(x,g[2],ox+bx,oy+top+1,1,h);px(x,g[4],ox+bx,oy+top,1,1);});}}
function drawWater(x,f,m){const w=PAL.water;px(x,w[2],0,0,16,16);
  for(let i=0;i<3;i++){const y=2+i*5,o=(f+i)%2?2:0;px(x,w[3],1+o,y,4,1);px(x,w[4],2+o,y,2,1);px(x,w[3],9-o,y+2,4,1);px(x,w[1],5+o,y+3,3,1);}
  if(m&1){px(x,'#e8f4ff',0,0,16,1);px(x,w[4],0,1,16,1);px(x,w[3],0,2,16,1);}
  if(m&2){px(x,w[4],15,0,1,16);}if(m&8){px(x,'#e8f4ff',0,0,1,16);px(x,w[3],1,0,1,16);}if(m&4){px(x,w[1],0,15,16,1);}}
function drawPathVariant(x,m,X,Y,gk){pathBase(x,X*7+Y*3);const g=gk===':'?PAL.snow:gk===';'?PAL.sand:gk==='q'?PAL.cave:PAL.grass;
  const edge=(fn)=>{for(let i=0;i<16;i++){const d=1+Math.floor(hsh(i,X*5+Y,m)*2.6);fn(i,d);}};
  if(m&1)edge((i,d)=>{px(x,g[2],i,0,1,d);px(x,g[1],i,d,1,1);});
  if(m&4)edge((i,d)=>{px(x,g[2],i,16-d,1,d);px(x,g[3],i,16-d,1,1);px(x,PAL.path[1],i,15-d,1,1);});
  if(m&8)edge((i,d)=>{px(x,g[2],0,i,d,1);px(x,g[1],d,i,1,1);});
  if(m&2)edge((i,d)=>{px(x,g[2],16-d,i,d,1);px(x,PAL.path[1],15-d,i,1,1);});}
function drawRoof(x,ch,up,dn,l,r){
  const base=ROOFC[ch],R=RP(base);px(x,R[2],0,0,16,16);
  for(let row=0;row<4;row++){const y=row*4;px(x,R[1],0,y+3,16,1);px(x,R[3],0,y,16,1);const off=(row%2)*4;for(let i=off;i<16;i+=8){px(x,R[1],i,y,1,3);px(x,R[3],i+1,y,1,2);}}
  if(ch==='Z'){px(x,R[1],0,0,16,16);for(let i=0;i<16;i+=4){px(x,R[0],i,0,1,16);px(x,R[3],i+1,0,1,16);}px(x,'#58e0e0',0,8,16,1);px(x,'#a0fff8',0,8,16,1);}
  if(!up){px(x,R[4],0,0,16,1);px(x,R[3],0,1,16,2);px(x,R[0],0,3,16,1);if(ch==='Z'&&!l&&r)0;}
  if(!dn){px(x,R[0],0,12,16,1);px(x,'#3a2a28',0,13,16,1);px(x,'rgba(0,0,0,.35)',0,14,16,2);px(x,PAL.wall[1],0,14,16,2);}
  if(!l){px(x,R[0],0,0,1,16);px(x,R[4],1,0,1,dn?16:12);}
  if(!r){px(x,R[0],15,0,1,16);}
}
function wallBase(x,l,r,steel){const W_=steel?PAL.steel:PAL.wall;px(x,W_[2],0,0,16,16);
  if(steel){for(let i=0;i<16;i+=8){px(x,W_[1],i,0,1,16);px(x,W_[3],i+1,0,1,16);}px(x,'#48d8d0',0,5,16,1);}
  else for(let y=1;y<16;y+=3){px(x,W_[1],0,y+2,16,1);px(x,W_[3],0,y,16,1);}
  px(x,'rgba(40,20,10,.25)',0,0,16,2);px(x,steel?W_[0]:PAL.rock[1],0,14,16,2);px(x,steel?W_[1]:PAL.rock[3],0,14,16,1);
  if(!l){px(x,W_[0],0,0,1,16);px(x,W_[3],1,0,1,14);}if(!r){px(x,W_[0],15,0,1,16);px(x,W_[1],14,0,1,14);}}
function drawWindow(x,steel){const g=PAL.glass;const F=steel?PAL.metal:PAL.wood;px(x,F[0],2,3,12,10);px(x,F[3],3,4,10,8);px(x,steel?'#283850':g[1],4,5,8,6);
  if(!steel){px(x,g[2],4,5,8,3);px(x,g[3],4,5,3,1);px(x,g[4],5,6,1,1);px(x,'#fff',9,6,1,2);px(x,F[1],7,5,1,6);px(x,F[1],4,8,8,1);}
  else{px(x,'#40e0d8',5,6,2,1);px(x,'#58a0ff',8,8,3,1);}
  px(x,F[0],2,12,12,1);px(x,F[4],2,13,12,1);}
function drawDoor(x,steel){if(steel){const m=PAL.metal;px(x,m[0],3,2,10,14);px(x,m[2],4,3,4,13);px(x,m[3],8,3,4,13);px(x,m[0],8,3,1,13);px(x,'#40e0d8',6,7,4,1);px(x,'#a0fff8',7,7,2,1);return;}
  const w=PAL.wood;px(x,w[0],3,2,10,14);px(x,w[1],4,3,8,13);px(x,w[2],5,4,6,5);px(x,w[2],5,10,6,5);px(x,w[3],5,4,1,5);px(x,w[3],5,10,1,5);px(x,'#f0d060',10,9,1,2);px(x,'#9a9090',2,15,12,1);px(x,'#c8c0b8',3,15,10,1);}
function variant(key,fn){return TCACHE[key]||(TCACHE[key]=tileCanvas(fn));}
function getPC(){return variant('P',x=>{floorBase(x,3,1);const m=PAL.metal;px(x,m[0],2,1,12,14);px(x,m[2],3,2,10,8);px(x,'#183048',4,3,8,6);px(x,'#40c8f0',5,4,6,4);px(x,'#c0f8ff',5,4,3,1);px(x,m[1],4,11,8,3);px(x,m[3],4,11,8,1);});}
function getTile(ch,nb,X,Y,frame,indoor){
  const f=frame%2;
  switch(ch){
    case '.':{const v=(X*3+Y*5)%4;return variant('.'+v,x=>grassBase(x,v));}
    case ':':{const v=(X*3+Y*5)%4;return variant(':'+v,x=>snowBase(x,v));}
    case ';':{const v=(X*3+Y*5)%4;return variant(';'+v,x=>sandBase(x,v));}
    case 'q':{const v=(X*3+Y*5)%4;return variant('q'+v,x=>caveBase(x,v));}
    case 'v':return variant('v'+((X+Y)%2),x=>{snowBase(x,(X+Y)%2);const g=RP('#7ab890');for(let row=0;row<2;row++)for(let col=0;col<2;col++){const ox=col*8,oy=row*8+1;px(x,g[0],ox+1,oy+5,7,2);[[1,2,4],[3,0,6],[5,1,5],[7,2,4]].forEach(([bx,t,h])=>{px(x,g[1],ox+bx,oy+t+1,1,h);px(x,'#ffffff',ox+bx,oy+t,1,1);});[[2,1,5],[4,0,6],[6,1,5]].forEach(([bx,t,h])=>{px(x,g[2],ox+bx,oy+t+1,1,h);px(x,g[4],ox+bx,oy+t,1,1);});}});
    case 'P':if(indoor)return getPC();return variant('P'+((X*7+Y*3)%3),x=>{const sd=(X*7+Y*3)%3;groundBase(x,sd,GROUND===':'?':':'.');const t=PAL.pine,k=PAL.trunk;px(x,'rgba(0,0,0,.2)',3,14,11,2);px(x,k[1],7,12,2,3);
      for(let i=0;i<4;i++){const y=1+i*3,w=3+i*2;px(x,t[0],8-w-1,y+3,w*2+2,1);px(x,t[1],8-w,y+1,w*2,3);px(x,t[2],8-w,y+1,w,2);px(x,t[3],8-w+1,y+1,2,1);if(GROUND===':'){px(x,'#f4f8ff',8-w,y,w+1,1);px(x,'#d8e4f0',8,y,w-1,1);}}});
    case 'p':return variant('p'+((X*7+Y*3)%3),x=>{const sd=(X*7+Y*3)%3;groundBase(x,sd,GROUND===';'?';':'.');const t=PAL.palm,k=PAL.trunk;px(x,'rgba(0,0,0,.2)',4,14,10,2);
      for(let i=0;i<10;i++){px(x,i%2?k[1]:k[2],7+Math.round(Math.sin(i/3)*1),5+i,2,1);}
      const leaf=(dx,dy)=>{for(let i=0;i<6;i++){px(x,i<3?t[2]:t[1],8+Math.round(dx*i),4+Math.round(dy*i+i*i*.12),2,1);}};leaf(1.1,-.3);leaf(-1.1,-.3);leaf(.8,.4);leaf(-.8,.4);leaf(.2,-.8);px(x,'#7a5030',7,5,2,2);px(x,t[4],9,3,2,1);});
    case 'W':{const up=nb(0,-1)==='W',dn=nb(0,1)==='W';return variant('W'+(+up)+(+dn)+((X+Y)%2),x=>{const w=PAL.cwall;px(x,w[2],0,0,16,16);for(let i=0;i<6;i++){const a=Math.floor(hsh(i,X,Y)*14),b=Math.floor(hsh(Y,i,X)*14);px(x,w[1],a,b,3,2);px(x,w[3],a,b,2,1);}
      if(!up){px(x,w[4],0,0,16,2);px(x,w[3],0,2,16,1);}if(!dn){px(x,w[0],0,13,16,3);px(x,'rgba(0,0,0,.3)',0,15,16,1);}});}
    case 'E':return variant('E',x=>{const w=PAL.cwall;px(x,w[2],0,0,16,16);px(x,w[3],0,0,16,2);x.fillStyle='#181010';x.beginPath();x.ellipse(8,11,6,8,0,Math.PI,0);x.fill();px(x,'#181010',2,11,12,5);px(x,w[0],1,9,1,7);px(x,w[0],14,9,1,7);});
    case 'h':return variant('h',x=>{caveBase(x,2);px(x,'#fff8d0',3,3,10,10);px(x,'#ffe890',4,4,8,8);px(x,'#ffffff',6,5,4,4);px(x,'rgba(0,0,0,.25)',3,12,10,1);});
    case ',':{const pw=c=>c===','||c==='D'||c==='{'||c==='='||c==='E';const m=(pw(nb(0,-1))?0:1)|(pw(nb(1,0))?0:2)|(pw(nb(0,1))?0:4)|(pw(nb(-1,0))?0:8);const v=(X+Y)%3;return variant(','+GROUND+m+'_'+v,x=>drawPathVariant(x,m,v,m,GROUND));}
    case '"':return variant('"'+((X+Y)%2),x=>drawTall(x,(X+Y)%2));
    case 'r':return variant('r'+((X+Y)%2),x=>{const m=PAL.mud;px(x,m[2],0,0,16,16);for(let i=0;i<10;i++)px(x,m[1],Math.floor(hsh(i,X,Y)*16),Math.floor(hsh(Y,i,X)*16),2,1);
      for(let i=0;i<5;i++){const ox=1+i*3,h=9+(i%2)*2;px(x,PAL.reed[1],ox,15-h,1,h);px(x,PAL.reed[3],ox,15-h,1,3);px(x,'#c08848',ox,13-h,1,2);px(x,PAL.reed[2],ox+1,16-h+2,1,h-3);}});
    case 'T':return variant('T'+GROUND+((X*7+Y*3)%3),x=>drawTree(x,(X*7+Y*3)%3,GROUND));
    case '~':{const w=c=>c==='~'||c==='='||c===null;const m=(w(nb(0,-1))?0:1)|(w(nb(1,0))?0:2)|(w(nb(0,1))?0:4)|(w(nb(-1,0))?0:8);return variant('~'+m+'_'+f,x=>drawWater(x,f,m));}
    case '*':return variant('*'+GROUND+f+((X+Y)%2),x=>{groundBase(x,1);[[3,4,'#f05858'],[11,3,'#f8e058'],[6,11,'#f8a0d0'],[12,11,'#f05858']].forEach(([a,b,c],i)=>{const o=(f+i)%2;const P=RP(c);px(x,PAL.grass[0],a,b+2,1,2);px(x,P[3],a-1+o,b,1,1);px(x,P[3],a+1-o,b,1,1);px(x,P[2],a,b-1,1,1);px(x,P[1],a,b+1,1,1);px(x,'#fff8c0',a,b,1,1);});});
    case 'f':return variant('f'+GROUND,x=>{groundBase(x,2);const w=PAL.wood;px(x,w[1],0,5,16,2);px(x,w[3],0,5,16,1);px(x,w[1],0,10,16,2);px(x,w[3],0,10,16,1);[2,11].forEach(a=>{px(x,w[0],a,3,3,11);px(x,w[2],a,3,2,10);px(x,w[4],a,3,1,1);px(x,'rgba(0,0,0,.2)',a,14,4,1);});});
    case 'S':return variant('S'+GROUND,x=>{groundBase(x,3);const w=PAL.wood;px(x,'rgba(0,0,0,.2)',4,14,9,2);px(x,w[0],7,9,2,6);px(x,w[0],2,2,12,8);px(x,w[2],3,3,10,6);px(x,w[3],3,3,10,1);px(x,w[1],4,5,8,1);px(x,w[1],4,7,6,1);});
    case '=':return variant('=',x=>{px(x,PAL.water[2],0,0,16,16);const w=PAL.wood;px(x,w[2],0,1,16,14);for(let i=0;i<16;i+=4){px(x,w[1],i+3,1,1,14);px(x,w[3],i,1,1,14);}px(x,w[0],0,1,16,1);px(x,w[0],0,14,16,1);});
    case 'o':return indoor?variant('gO',x=>{gymBase(x);drawRock(x);}):variant('o'+GROUND,x=>{groundBase(x,2);drawRock(x);});
    case 'R':case 'B':case 'N':case 'Q':case 'L':case 'M':case 'Z':case 'G':{const up=nb(0,-1)===ch,dn=nb(0,1)===ch,l=nb(-1,0)===ch,r=nb(1,0)===ch;return variant(ch+(+up)+(+dn)+(+l)+(+r),x=>drawRoof(x,ch,up,dn,l,r));}
    case '#':case 'w':case 'D':case '[':case ']':case '{':{const st='[]{'.includes(ch);const set=st?'[]{':'#wD';const l=set.includes(nb(-1,0)||'-'),r=set.includes(nb(1,0)||'-');
      return variant(ch+(+l)+(+r),x=>{wallBase(x,l,r,st);if(ch==='w'||ch===']')drawWindow(x,st);if(ch==='D'||ch==='{')drawDoor(x,st);});}
    case '_':return variant('_'+((X*3+Y)%5),x=>floorBase(x,(X*3+Y)%5,Y%3));
    case 'g':return variant('g',gymBase);
    case 'n':return variant('n',metalBase);
    case 'X':return variant('X'+(nb(0,1)==='X'?1:0),x=>{const up=PAL.wall;px(x,hex2rgb('#e8d4b0'),0,0,16,16);for(let i=0;i<16;i+=4){px(x,'#dcc49c',i,0,2,16);}px(x,'#b89870',0,10,16,1);px(x,'#c8a880',0,11,16,4);px(x,'#8a6a48',0,15,16,1);px(x,'#f4e8d0',0,0,16,1);});
    case 'k':return variant('k',x=>{const w=PAL.wood;px(x,w[0],0,0,16,16);px(x,w[1],1,1,14,14);const cols=['#c84848','#4868c8','#48a858','#d8b040','#a058b0','#e08040'];for(let r=0;r<3;r++)for(let i=0;i<6;i++){const P=RP(cols[(r*2+i)%6]);const h=3+((i+r)%2);px(x,P[2],2+i*2,2+r*5+(4-h),2,h);px(x,P[3],2+i*2,2+r*5+(4-h),1,h);}px(x,w[3],1,6,14,1);px(x,w[3],1,11,14,1);px(x,w[0],1,7,14,1);px(x,w[0],1,12,14,1);});
    case 't':return variant('t'+((X+Y)%5),x=>{floorBase(x,(X+Y)%5,1);const w=PAL.wood;px(x,'rgba(0,0,0,.2)',2,13,13,2);px(x,w[0],1,3,14,10);px(x,w[2],2,3,12,8);px(x,w[3],2,3,12,2);px(x,w[4],3,3,4,1);px(x,w[1],2,10,12,1);px(x,w[0],2,13,2,3);px(x,w[0],12,13,2,3);});
    case 'b':return variant('b',x=>{floorBase(x,1,1);const w=PAL.wood,B=RP('#4870c8');px(x,w[0],1,0,14,16);px(x,'#f8f8f8',2,1,12,4);px(x,'#d8d8e8',2,4,12,1);px(x,B[2],2,5,12,10);px(x,B[3],2,5,12,2);px(x,B[1],2,13,12,2);px(x,B[4],3,5,3,1);});
    case 'c':return variant('c',x=>{floorBase(x,2,2);const w=PAL.wood;px(x,w[0],0,2,16,14);px(x,'#f4ece0',0,2,16,4);px(x,'#ffffff',0,2,16,1);px(x,'#c8c0b0',0,6,16,1);px(x,w[2],0,7,16,8);px(x,w[1],0,11,16,1);px(x,w[3],0,7,16,1);});
    // (PC tiles indoors are handled at the snow-pine case above; both use 'P')
    case 'H':return variant('H',x=>{floorBase(x,1,2);const R=RP('#d04858');px(x,R[0],1,2,14,12);px(x,R[2],2,3,12,10);px(x,'#f4f4f4',2,3,12,5);[[4,5],[8,5],[12,5]].forEach(([a,b])=>{px(x,R[2],a-1,b-1,3,3);px(x,R[4],a-1,b-1,1,1);});px(x,R[1],2,10,12,3);px(x,R[3],2,10,12,1);});
    case 'm':return variant('m',x=>{floorBase(x,4,0);const R=RP('#c84848');px(x,R[0],1,3,14,10);px(x,R[2],2,4,12,8);px(x,R[3],2,4,12,1);px(x,'#f8f0d0',4,7,8,2);});
    case 'V':return variant('V'+f,x=>{floorBase(x,2,0);const m=PAL.metal;px(x,'rgba(0,0,0,.2)',2,14,13,2);px(x,'#383038',1,3,14,11);px(x,'#585058',2,4,12,8);for(let yy=5;yy<11;yy++)for(let xx=3;xx<13;xx++){const v=hsh(xx,yy,f+9);px(x,v<.33?'#a8b0c0':v<.66?'#e8f0ff':'#6878a0',xx,yy);}px(x,'#282028',4,14,2,2);px(x,'#282028',10,14,2,2);px(x,'#e04848',12,12,1,1);});
    case 'Y':return variant('Y',x=>{gymBase(x);const r=PAL.rock;px(x,r[0],3,11,10,4);px(x,r[2],4,11,8,3);px(x,r[1],5,2,6,10);px(x,r[3],5,2,3,10);px(x,r[4],6,1,4,4);px(x,'#f0d050',7,3,2,2);});
    case 'C':return variant('C'+f,x=>{metalBase(x);const m=PAL.steel;px(x,m[0],1,1,14,13);px(x,m[2],2,2,12,6);px(x,'#10283a',3,3,10,4);for(let i=0;i<4;i++)px(x,i%2===f?'#40e0d0':'#1a6a78',4+i*2,4,1,2);px(x,'#58f0a0',11,4,1,1);px(x,m[1],2,9,12,4);for(let i=0;i<5;i++)px(x,['#e05050','#f0c040','#50c060','#4090f0','#e05050'][i],3+i*2,10,1,1);});
    case 'K':return variant('K'+f,x=>{metalBase(x);const m=PAL.steel;px(x,m[0],3,1,10,15);px(x,m[2],4,2,8,13);for(let i=0;i<5;i++){px(x,(i+f)%2?'#40f0e0':'#2088a0',4,3+i*2,8,1);}px(x,'#ffffff',7,2,2,12);px(x,f?'#a0fff8':'#60e8e0',6,2,1,12);});
    // --- abandoned buildings: broken lab (U roof, O wall, I broken window, F tank), burned house (u roof, x wall), shed (y roof, z wall), ash ground (l) ---
    case 'U':case 'u':case 'y':{const up=nb(0,-1)===ch,dn=nb(0,1)===ch,l=nb(-1,0)===ch,r=nb(1,0)===ch;return variant(ch+(+up)+(+dn)+(+l)+(+r)+(X%3),x=>{drawRoof(x,ch,up,dn,l,r);
      if(ch==='y'){const R=RP(ROOFC.y);for(let i=1;i<16;i+=3){px(x,R[1],i,0,1,dn?16:12);px(x,R[3],i+1,0,1,dn?16:12);}px(x,'#a85a30',(X*5)%11+2,4,3,2);px(x,'#7a3e22',(X*7)%9+4,8,2,2);}
      if(ch==='U'){px(x,'#1c1c24',3+(X%3)*3,5,4,3);px(x,'#2c2c36',4+(X%3)*3,8,2,1);px(x,'#6a7088',2+(X%2)*7,2,5,1);}
      if(ch==='u'){px(x,'#140c0a',2+(X%3)*4,3,5,5);px(x,'#ff7a2a',4+(X%3)*4,6,1,1);px(x,'#2a1a14',0,10,16,2);for(let i=0;i<16;i+=5)px(x,'#0c0606',i+(X%3),0,2,dn?16:12);}});}
    case 'O':case 'x':case 'z':case 'I':{const set='OxzI';const l=set.includes(nb(-1,0)||'-'),r=set.includes(nb(1,0)||'-');return variant(ch+(+l)+(+r)+(X%2),x=>{wallBase(x,l,r,ch==='O'||ch==='I');
      if(ch==='O'||ch==='I'){px(x,'#2a3038',4+(X%2)*5,2,1,6);px(x,'#2a3038',5+(X%2)*5,7,1,5);px(x,'#2a3038',6+(X%2)*5,11,2,1);}
      if(ch==='I'){px(x,'#4a5060',3,3,10,9);px(x,'#141820',4,4,8,7);px(x,'#9ab8d0',4,4,3,2);px(x,'#9ab8d0',9,8,3,3);px(x,'#c8e0f0',5,4,1,1);}
      if(ch==='x'){px(x,'rgba(20,10,8,.75)',0,0,16,16);px(x,'#0c0606',2+(X%2)*6,0,3,9);px(x,'#ff6a20',3+(X%2)*6,10,1,1);px(x,'#3a2018',0,13,16,3);}
      if(ch==='z'){const w=PAL.wood;px(x,w[2],0,0,16,16);for(let i=0;i<16;i+=4){px(x,w[0],i,0,1,16);px(x,w[3],i+1,0,1,16);}px(x,w[1],0,6+(X%2)*3,16,1);px(x,'#5a4a3a',(X*3)%12+2,9,2,2);px(x,'#2a2018',0,14,16,2);}});}
    case 'F':return variant('F'+(X%2),x=>{floorBase(x,0,0);px(x,'#5a6070',3,1,10,15);px(x,'#1c2430',4,2,8,12);px(x,'#9ab8d0',4,2,2,5);px(x,'#f4a8d8',4,11,8,3);px(x,'#c8e0f0',8,3,1,1);px(x,'#e8f4ff',10,6,2,1);px(x,'#e8f4ff',9,8,1,2);px(x,'#7a8090',3,14,10,2);});
    case 'l':{const v=(X*7+Y*3)%4;return variant('l'+v+(indoor?'i':''),x=>{if(indoor)floorBase(x,X,Y);else grassBase(x,v);
      for(let yy=0;yy<16;yy++)for(let xx=0;xx<16;xx++){const d=Math.hypot(xx-7.5,yy-7.5)+hsh(xx,yy,v)*2.2;if(d<5.5)px(x,d<3.2?'#2e2826':'#4e443e',xx,yy,1,1);else if(d<7&&hsh(yy,xx,v)>.6)px(x,'#6a6058',xx,yy,1,1);}
      px(x,'#ff7a2a',4+v*2,6+(v%2)*3,1,1);px(x,'#ffc060',9-v,9,1,1);});}
    case 'J':return variant('J'+GROUND+f,x=>{groundBase(x,1);const m=PAL.steel;px(x,'rgba(0,0,0,.25)',3,13,11,3);px(x,m[0],5,2,6,13);px(x,m[2],6,3,4,11);px(x,m[3],6,3,1,11);px(x,m[0],3,12,10,3);px(x,m[2],4,12,8,2);px(x,f?'#ff5050':'#801818',7,1,2,2);px(x,'#40e0d0',7,6,2,1);px(x,'#40e0d0',7,9,2,1);});
    case '%':return variant('%',x=>px(x,'#181818',0,0,16,16));
  }
  return variant('%',x=>px(x,'#181818',0,0,16,16));
}
const SOLID=new Set(['U','u','y','O','x','z','I','F','P','p','W','G','V','T','~','f','S','o','R','B','N','Q','L','M','Z','#','w','[',']','X','k','t','b','c','P','H','Y','C','K','J','%']);
const TILES={'"':[variant('"0',x=>drawTall(x,0))],'r':[null]};
function buildTiles(){TILES.r=[getTile('r',()=>'r',0,0,0,false)];}

// ===================== CHARACTERS (shaded) =====================
const CHARS={};
function charSprite(look){
  const key=JSON.stringify(look);if(CHARS[key])return CHARS[key];
  const L=Object.assign({hair:'#583828',skin:'#f8c8a0',shirt:'#d04040',pants:'#384878',shoes:'#383030',cap:null,dress:0,coat:null,visor:null,bandana:null,badge:0,bag:null,hairStyle:0,glow:null,trim:null,gloves:null,bow:null,ribs:null,shorts:null,eyec:null,ears:null,tail:null,tv:null},look);
  const res={};
  ['down','up','left'].forEach(dir=>{res[dir]=[0,1,2].map(frame=>{
    const g=[];for(let y=0;y<21;y++)g.push(new Array(16).fill(null));
    const R=(x0,y0,w,h,c)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)if(y>=0&&y<21&&x>=0&&x<16)g[y][x]=c;};
    const P=(x,y,c)=>{if(y>=0&&y<21&&x>=0&&x<16)g[y][x]=c;};
    const leg=frame===0?[0,0]:frame===1?[1,0]:[0,1];
    const top=L.coat?'coat':'shirt';
    if(dir==='down'||dir==='up'){
      // legs
      if(L.dress){R(4,15,8,2,'shirt');R(5,17,2,2-leg[0],'skin');R(9,17,2,2-leg[1],'skin');R(5,19-leg[0],2,1,'shoes');R(9,19-leg[1],2,1,'shoes');}
      else{R(5,15,3,4-leg[0],'pants');R(8,15,3,4-leg[1],'pants');R(5,19-leg[0],3,1,'shoes');R(8,19-leg[1],3,1,'shoes');}
      // torso & arms
      R(4,10,8,6,'shirt');R(3,10,1,4,'shirt');R(12,10,1,4,'shirt');P(3,14-(frame===1?1:0),'skin');P(12,14-(frame===2?1:0),'skin');
      if(L.coat){R(3,10,3,8,'coat');R(10,10,3,8,'coat');R(4,10,8,1,'coat');if(dir==='down'){R(6,11,4,5,'shirt');}else R(4,11,8,6,'coat');}
      if(!L.dress&&!L.coat)R(4,15,8,1,'belt');
      if(L.trim&&L.coat&&dir==='down'){R(5,11,1,5,'trim');R(10,11,1,5,'trim');P(6,16,'trim');P(9,16,'trim');P(5,10,'trim');P(10,10,'trim');}
      if(L.gloves){P(3,14-(frame===1?1:0),'glove');P(12,14-(frame===2?1:0),'glove');P(3,13,'glove');P(12,13,'glove');}
      if(L.bag&&dir==='up')R(4,10,8,5,'bag');if(L.bag&&dir==='down'){P(4,10,'bag');P(11,10,'bag');P(4,11,'bag');P(11,11,'bag');}
      if(L.badge&&dir==='down')P(9,11,'badge');
      // head
      R(4,3,8,7,'skin');P(4,3,null);P(11,3,null);
      if(dir==='down'){R(4,2,8,3,'hair');R(3,4,1,4,'hair');R(12,4,1,4,'hair');P(5,5,'hair');P(8,5,'hair');P(10,5,'hair');R(4,5,1,2,'hair');R(11,5,1,2,'hair');
        P(6,6,'eye');P(6,7,'eye');P(9,6,'eye');P(9,7,'eye');P(6,6,'eyeh');P(9,6,'eyeh');if(!L.glow){P(5,8,'blush');P(10,8,'blush');P(7,9,'mouth');P(8,9,'mouth');}else{P(6,9,'mouth');P(7,9,'teeth');P(8,9,'teeth');P(9,9,'mouth');P(8,0,'hair');P(9,1,'hair');}
        if(L.visor){R(4,6,8,2,'visor');P(5,6,'visorh');}
        if(L.bandana){R(4,8,8,2,'band');}}
      else{R(3,2,10,8,'hair');R(4,9,8,1,'hair');P(3,2,null);P(12,2,null);R(6,9,4,1,'skin');}
      if(L.hairStyle===1&&dir==='down'){P(3,3,'hair');P(12,3,'hair');P(4,1,'hair');P(7,1,'hair');P(10,1,'hair');}
      if(L.hairStyle===2){R(3,7,1,4,'hair');R(12,7,1,4,'hair');}
      if(L.cap){R(4,1,8,3,'cap');P(4,1,null);P(11,1,null);if(dir==='down'){R(3,4,10,1,'brim');}}
      if(L.tv){for(let y=0;y<10;y++)for(let x=2;x<14;x++)g[y][x]=null;R(3,2,10,8,'tv');P(5,0,'tvant');P(6,1,'tvant');P(10,0,'tvant');P(9,1,'tvant');
        if(dir==='down'){R(4,3,8,5,'screen');P(5,4,'eye');P(6,4,'eye');P(9,4,'eye');P(10,4,'eye');P(5,6,'eye');R(6,7,4,1,'eye');P(10,6,'eye');P(11,8,'tvled');}
        R(6,9,4,1,'tv');}
      if(L.ribs&&dir==='down'){P(7,11,'ribs');P(8,11,'ribs');R(5,12,6,1,'ribs');P(7,12,'shirt');P(8,12,'ribs');R(5,14,6,1,'ribs');P(7,13,'ribs');P(8,13,'ribs');}
      if(L.shorts){R(5,15,6,1,'shorts');if(!L.dress){R(5,16,3,1,'shorts');R(8,16,3,1,'shorts');}}
      if(L.ears){P(3,0,'eartip');R(3,1,2,2,'ears');P(4,0,'ears');P(12,0,'eartip');R(11,1,2,2,'ears');P(11,0,'ears');}
      if(L.tail){if(dir==='up'){R(10,13,3,3,'tail');R(11,16,3,2,'tail');P(13,18,'eartip');P(12,18,'eartip');}else{P(13,14,'tail');P(13,15,'tail');P(14,13,'eartip');}}
      if(L.bow){R(4,0,2,3,'bow');R(10,0,2,3,'bow');P(5,0,'bowin');P(5,1,'bowin');P(10,0,'bowin');P(10,1,'bowin');P(3,1,'bow');P(12,1,'bow');}
    } else {
      const a=frame;
      if(L.dress){R(5,15,6,2,'shirt');}
      R(6+(a===1?-1:a===2?1:0),15,2,4,L.dress?'skin':'pants');R(8+(a===1?1:a===2?-1:0),15,2,4,L.dress?'skin':'pants');
      R(5+(a===1?-1:a===2?1:0),19,3,1,'shoes');R(8+(a===1?1:a===2?-1:0),19,3,1,'shoes');
      R(5,10,6,6,'shirt');if(L.coat){R(4,10,7,8,'coat');}
      if(!L.dress&&!L.coat)R(5,15,6,1,'belt');
      if(L.bag)R(10,10,2,5,'bag');
      R(7+(a===1?1:a===2?-1:0),10,2,4,'arm');P(7+(a===1?1:a===2?-1:0),14,L.gloves?'glove':'skin');if(L.trim&&L.coat){R(10,11,1,5,'trim');}
      R(5,3,7,7,'skin');P(5,3,null);P(11,3,null);R(5,2,7,3,'hair');R(9,4,3,5,'hair');P(5,5,'hair');P(11,9,'hair');
      P(6,6,'eye');P(6,7,'eye');P(6,6,'eyeh');P(4,7,'skin');if(!L.glow){P(7,8,'blush');P(5,9,'mouth');}else{P(5,9,'teeth');P(6,9,'mouth');P(8,1,'hair');}
      if(L.hairStyle===2)R(10,7,2,4,'hair');
      if(L.visor){R(4,6,5,2,'visor');P(5,6,'visorh');}
      if(L.bandana){R(4,8,5,2,'band');}
      if(L.cap){R(5,1,7,3,'cap');R(3,4,4,1,'brim');}
      if(L.ribs){R(6,12,4,1,'ribs');R(6,14,4,1,'ribs');}
      if(L.tv){for(let y=0;y<10;y++)for(let x=2;x<14;x++)g[y][x]=null;R(4,2,8,8,'tv');P(7,0,'tvant');P(7,1,'tvant');R(4,3,2,5,'screen');P(4,4,'eye');P(4,6,'eye');R(7,9,3,1,'tv');}
      if(L.shorts){R(5,15,6,1,'shorts');}
      if(L.bow){R(7,0,2,3,'bow');P(8,0,'bowin');P(8,1,'bowin');R(9,1,1,2,'bow');}
      if(L.ears){R(8,0,2,3,'ears');P(8,0,'eartip');}
      if(L.tail){R(11,13,3,3,'tail');R(12,16,3,2,'tail');P(14,17,'eartip');P(14,16,'eartip');}
    }
    const base={tv:L.tv||'#3a3d46',ears:L.ears||'#d8401c',tail:L.tail||'#e2521e',bow:L.bow||'#f7a6d6',shorts:L.shorts||'#f4f0fa',hair:L.hair,skin:L.skin,shirt:L.shirt,pants:L.pants,shoes:L.shoes,cap:L.cap||'#ffffff',brim:L.cap||'#ffffff',coat:L.coat||'#f4f4f4',visor:L.visor||'#40e0d0',band:L.bandana||'#c03030',bag:L.bag||'#c08040',belt:'#4a3a30',arm:L.coat||L.shirt,badge:'#f8d048'};
    const ramp={};const rp=k=>ramp[k]||(ramp[k]=makeRamp(hex2rgb(base[k]||'#888888')));
    const c=mkCanvas(16,21),x=c.getContext('2d');
    const at=(X,Y)=>(Y>=0&&Y<21&&X>=0&&X<16)?g[Y][X]:null;
    for(let Y=0;Y<21;Y++)for(let X=0;X<16;X++){const k=g[Y][X];
      if(k){let col;
        if(k==='eye')col=L.glow?hex2rgb(L.glow):L.eyec?hex2rgb(L.eyec):[36,28,40];else if(k==='eyeh')col=L.glow?[240,255,255]:[250,250,255];else if(k==='trim')col=hex2rgb(L.trim);else if(k==='teeth')col=[236,242,244];else if(k==='bowin')col=hex2rgb(L.bow&&L.bowIn||'#b48cf0');else if(k==='ribs')col=hex2rgb(L.ribs);else if(k==='eartip')col=[255,196,72];else if(k==='screen')col=[(X*7+Y*13)%3?16:30,(X*7+Y*13)%3?22:40,(X*7+Y*13)%3?28:48];else if(k==='tvant')col=[150,154,166];else if(k==='tvled')col=[255,70,90];else if(k==='glove')col=hex2rgb(L.gloves);else if(k==='blush')col=mix(hex2rgb(L.skin),[240,120,130],.35);else if(k==='mouth')col=adj(hex2rgb(L.skin),-.22);else if(k==='visorh')col=[220,255,255];else if(k==='badge')col=[248,208,72];
        else{const r=rp(k==='arm'?(L.coat?'coat':'shirt'):k);let t=2;const same=(dx,dy)=>{const n=at(X+dx,Y+dy);return n===k;};
          if(!same(-1,0)||!same(0,-1))t=3;if(!same(1,0)||!same(0,1))t=1;if(k==='hair'&&((X+Y)%3===0)&&t===2)t=3;if(k==='brim'||k==='belt')t=1;if(k==='arm')t=1;col=r[t];}
        px(x,col,X,Y);}
      else{let nc=null;for(const[dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const n=at(X+dx,Y+dy);if(n){nc=n;break;}}
        if(nc){const b=nc==='eye'||nc==='eyeh'||nc==='blush'||nc==='mouth'||nc==='badge'||nc==='visorh'||nc==='trim'||nc==='glove'||nc==='teeth'||nc==='ribs'||nc==='bowin'||nc==='eartip'||nc==='screen'||nc==='tvant'||nc==='tvled'?(L.tv?'tv':'skin'):nc==='arm'?(L.coat?'coat':'shirt'):nc;px(x,adj(rp(b)[0],-.18),X,Y);}}
    }
    return c;});});
  res.right=res.left.map(cn=>{const m=mkCanvas(16,21),x=m.getContext('2d');x.translate(16,0);x.scale(-1,1);x.drawImage(cn,0,0);return m;});
  CHARS[key]=res;return res;
}
const ORB_IMG=tileCanvas(x=>{const t=RP('#38b0a0');px(x,'rgba(0,0,0,.2)',4,13,9,2);x.fillStyle='#282028';x.beginPath();x.arc(8,9,5.5,0,7);x.fill();x.fillStyle=css(t[1]);x.beginPath();x.arc(8,9,4.5,0,7);x.fill();x.fillStyle=css(t[2]);x.beginPath();x.arc(7.5,8.5,3.6,0,7);x.fill();px(x,t[4],5,6,2,1);px(x,'#f0d050',3,8,10,2);px(x,'#c8a030',3,9,10,1);px(x,'#282028',7,7,2,4);px(x,'#ffffff',8,8,1,2);});

// ===================== UI PRIMITIVES =====================
const FONT='"Pixelify Sans", "Courier New", monospace';
function font(c,sz,bold){c.font=`${bold?'600 ':''}${sz}px ${FONT}`;}
function text(c,str,x,y,col='#383838',sz=9,shadow=true,align='left'){font(c,sz);c.textAlign=align;c.textBaseline='top';if(shadow){c.fillStyle='rgba(0,0,0,.18)';c.fillText(str,x+.6,y+.6);}c.fillStyle=col;c.fillText(str,x,y);c.textAlign='left';}
function box(c,x,y,w,h,style){
  const st=style||'std';
  if(st==='std'){c.fillStyle='#404858';c.fillRect(x,y,w,h);c.fillStyle='#f8f8f8';c.fillRect(x+1,y+1,w-2,h-2);c.fillStyle='#90a0b8';c.fillRect(x+2,y+2,w-4,1);c.fillRect(x+2,y+h-3,w-4,1);c.fillRect(x+2,y+2,1,h-4);c.fillRect(x+w-3,y+2,1,h-4);c.fillStyle='#f8f8f8';c.fillRect(x+3,y+3,w-6,h-6);}
  else if(st==='dark'){c.fillStyle='#283040';c.fillRect(x,y,w,h);c.fillStyle='#e05050';c.fillRect(x+1,y+1,w-2,h-2);c.fillStyle='#384868';c.fillRect(x+3,y+3,w-6,h-6);}
  else if(st==='info'){c.fillStyle='#404040';c.fillRect(x,y,w,h);c.fillStyle='#f8f8d8';c.fillRect(x+1,y+1,w-2,h-2);c.fillStyle='#d8d8b0';c.fillRect(x+1,y+h-4,w-2,3);}
}
function hpBar(c,x,y,w,cur,max){const f=Math.max(0,Math.min(1,cur/max));c.fillStyle='#404040';c.fillRect(x,y,w,4);c.fillStyle='#f8f8f8';c.fillRect(x+1,y+1,w-2,2);c.fillStyle=f>.5?'#40c860':f>.2?'#f0c020':'#e04030';c.fillRect(x+1,y+1,Math.ceil((w-2)*f),2);}
function typeTag(c,t,x,y){c.fillStyle=TYPE_COLOR[t]||'#888';c.fillRect(x,y,30,9);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x,y+8,30,1);text(c,t.toUpperCase().slice(0,8),x+15,y+1.5,'#fff',6,true,'center');}
function wrapText(c,str,maxW,sz=9){font(c,sz);const out=[];str.split('\n').forEach(par=>{let line='';par.split(' ').forEach(w=>{const t=line?line+' '+w:w;if(c.measureText(t).width>maxW&&line){out.push(line);line=w;}else line=t;});out.push(line);});return out;}
