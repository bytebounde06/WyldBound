// ===================== GYM BADGES =====================
// 24 one-of-a-kind badge icons, drawn as 20x20 pixel art (vector shapes snapped to each badge's palette, then outlined).
const BADGE_ORDER=[
  ['Shale','Ripple','Spark','Leaf','Toxin','Mind','Flame','Quake'],
  ['Gale','Hive','Sun','Wisp','Fist','Iron','Frost','Wyrm'],
  ['Stone','Grit','Volt','Ember','Rime','Sky','Aura','Tide']];
const BADGE_SZ=20;
// palette: [main, light, dark, accent] (index 4 is always white)
const BADGE_ART={
  Shale:{p:['#9a8f7c','#cfc4ab','#6b604f','#857a66'],d(g){g.poly([[6,1],[14,1],[19,6],[19,14],[14,19],[6,19],[1,14],[1,6]],0);g.atop(()=>{g.rect(0,4,20,2,1);g.rect(0,8,20,1.5,2);g.rect(0,11,20,2,1);g.rect(0,15,20,1.5,2);g.rect(4,6,5,1,3);g.rect(11,13,5,1,3);});}},
  Ripple:{p:['#3a8ee8','#9fd4ff','#1f5aa8','#62b0f8'],d(g){g.circ(10,13,6,0);g.poly([[10,1],[4.6,11],[15.4,11]],0);g.atop(()=>{g.circ(11.5,15,4,2);g.circ(10,13.4,4.6,0);g.circ(7.5,11,1.6,1);g.rect(7,12.5,1,2,4);});}},
  Spark:{p:['#f8d030','#fff6a0','#c89010','#f0b020'],d(g){g.poly([[12.5,0],[3.5,11.5],[9,11.5],[6.5,20],[16.5,7.5],[11,7.5],[14.5,0]],0);g.atop(()=>{g.line([[12.5,1],[5,11],[9.5,11]],1.2,1);g.line([[16,8],[8,18]],1,2);});}},
  Leaf:{p:['#4cb848','#9be07a','#2a7a30','#3a9a3c'],d(g){g.poly([[18,1.5],[12,2.5],[7,6],[4.5,11],[5.5,15.5],[9.5,16.5],[14,13.5],[17,8]],0);g.line([[6,15],[1.5,19.5]],1.6,2);g.atop(()=>{g.line([[17,2.5],[6,15]],1,2);g.line([[13,7],[16,7]],1,2);g.line([[10.5,10],[14,11]],1,2);g.line([[12,6],[11,3.5]],1,2);g.line([[9,11.5],[7.5,8]],1,2);g.poly([[17,2],[12,3],[8,6.5],[11,6]],1);});}},
  Toxin:{p:['#a050d8','#eadcff','#5a1a8a','#7cf060'],d(g){g.rect(8,1,4,6,1);g.poly([[8,6],[12,6],[18.5,17],[16.5,19.5],[3.5,19.5],[1.5,17]],1);g.atop(()=>{g.poly([[0,11.5],[20,11.5],[20,20],[0,20]],0);g.rect(0,11.5,20,1,2);g.circ(8,16,1.3,3);g.circ(12.5,14,1,3);g.circ(11,17.5,0.8,4);g.rect(9,3,1,6,4);});g.rect(7,0.5,6,1.6,2);}},
  Mind:{p:['#f070b0','#fff0f6','#a03070','#402040'],d(g){g.line([[6,5],[4.5,1.5]],1,2);g.line([[10,4],[10,0.5]],1,2);g.line([[14,5],[15.5,1.5]],1,2);g.poly([[1,10.5],[5,6],[10,4.5],[15,6],[19,10.5],[15,15],[10,16.5],[5,15]],1);g.atop(()=>{g.circ(10,10.5,4.2,0);g.circ(10,10.5,2,3);g.circ(8.6,9.2,0.9,4);g.line([[2,10.5],[5,13.5],[10,15],[15,13.5],[18,10.5]],1,2);});}},
  Flame:{p:['#f06020','#ffd040','#a82810','#fff4c0'],d(g){g.poly([[10,0],[13,5],[16.5,8.5],[17.5,13],[15.5,17.5],[10,19.5],[4.5,17.5],[2.5,13],[3.5,7.5],[6.5,10],[6.5,4.5]],0);g.atop(()=>{g.poly([[10,7],[13.5,12],[12.5,16.5],[10,17.5],[7.5,16.5],[6.5,12.5]],1);g.circ(10,15,1.6,3);g.line([[16,10],[16.5,14]],1,2);});}},
  Quake:{p:['#c89858','#f0d098','#7a5226','#a87a40'],d(g){g.rect(2,2,16,16,0);g.atop(()=>{g.rect(2,2,16,2,1);g.rect(2,16,16,2,3);g.line([[10.5,2],[8,6],[12.5,9.5],[7,13],[10,18]],1.6,2);g.line([[12.5,9.5],[16,11]],1,2);g.line([[8,6],[4.5,5]],1,2);});}},
  Gale:{p:['#d8f0f8','#ffffff','#6aa8c8','#a8d8ec'],d(g){g.poly([[10,0.5],[14,4],[15.5,10],[13.5,15],[10.5,17],[9.5,17],[6.5,15],[4.5,10],[6,4]],0);g.cut([[16,7],[12.5,9],[16,10.5]]);g.cut([[4,11.5],[7.5,12.5],[4,14.5]]);g.cut([[16,13],[13,14.5],[15,16.5]]);g.atop(()=>{g.poly([[10,0.5],[6,4],[4.5,10],[6.5,15],[10,17]],3);g.poly([[10,1],[7,4.5],[6,9],[10,6]],1);});g.line([[10,2],[10,20]],1,2);}},
  Hive:{p:['#f0a818','#ffd870','#a86808','#7a4a08'],d(g){const H=(x,y,r,c)=>g.poly([0,1,2,3,4,5].map(i=>[x+r*Math.cos(Math.PI/3*i),y+r*Math.sin(Math.PI/3*i)]),c);H(10,5.2,4.8,0);H(5.6,13.4,4.8,0);H(14.4,13.4,4.8,0);g.atop(()=>{H(10,5.2,2.4,3);H(5.6,13.4,2.4,3);H(14.4,13.4,2.4,1);H(14.4,13.4,1.2,3);g.rect(7,1.5,3,1,1);});}},
  Sun:{p:['#ffb820','#fff080','#e07000','#ffd850'],d(g){for(let k=0;k<8;k++){const a=k*Math.PI/4,b=.38;g.poly([[10+9.8*Math.cos(a),10+9.8*Math.sin(a)],[10+5*Math.cos(a-b),10+5*Math.sin(a-b)],[10+5*Math.cos(a+b),10+5*Math.sin(a+b)]],2);}g.circ(10,10,5.6,0);g.atop(()=>{g.circ(11,11,4.6,3);g.circ(10,10,3.6,0);g.circ(8.6,8.6,2,1);});}},
  Wisp:{p:['#3a6070','#c0fff4','#1a2c34','#30e0b8'],d(g){g.ring(10,3.3,2.6,1.2,0);g.rect(4.5,5,11,2,0);g.rect(5.5,7,9,8.5,1);g.rect(4.5,15.5,11,2,0);g.rect(7.5,17.5,5,1.8,2);g.atop(()=>{g.poly([[10,8],[12.5,12.5],[10,15],[7.5,12.5]],3);g.circ(10,13,1,4);g.rect(5.5,7,1,8.5,0);g.rect(13.5,7,1,8.5,0);g.rect(4.5,5,11,0.8,1);});}},
  Fist:{p:['#d06848','#f8b090','#8a3820','#b04e30'],d(g){g.rect(3.5,6.5,14,9.5,0);[[5.6,6.3],[9,5.6],[12.4,5.6],[15.6,6.6]].forEach(([x,y])=>g.circ(x,y,2.1,0));g.rect(6,16,9,4,3);g.atop(()=>{g.line([[7.3,4.5],[7.3,10]],1,2);g.line([[10.7,4.5],[10.7,10]],1,2);g.line([[14,4.5],[14,10]],1,2);g.line([[3.5,11],[12,11]],1,2);g.line([[12,11],[13.5,13]],1,2);[[5,5],[8.4,4.3],[11.8,4.3]].forEach(([x,y])=>g.rect(x,y,1.2,1,1));g.rect(6,16,9,1,2);});}},
  Iron:{p:['#a8b0c0','#e8eef6','#5a6478','#808a9c'],d(g){for(let k=0;k<8;k++){const a=k*Math.PI/4+Math.PI/8,b=.24;g.poly([[10+9.5*Math.cos(a-b),10+9.5*Math.sin(a-b)],[10+9.5*Math.cos(a+b),10+9.5*Math.sin(a+b)],[10+6*Math.cos(a+b*1.6),10+6*Math.sin(a+b*1.6)],[10+6*Math.cos(a-b*1.6),10+6*Math.sin(a-b*1.6)]],0);}g.circ(10,10,7,0);g.atop(()=>{g.ring(10,10,4.6,1.4,3);g.circ(7.6,6.8,1.4,1);});g.cutCirc(10,10,2.6);}},
  Frost:{p:['#78c8f8','#e8f8ff','#3070b8','#a8e0ff'],d(g){for(let k=0;k<6;k++){const a=-Math.PI/2+k*Math.PI/3,c=Math.cos(a),s=Math.sin(a);g.line([[10,10],[10+9*c,10+9*s]],2,0);for(const sg of[-1,1]){const b=a+sg*.7;g.line([[10+5*c,10+5*s],[10+5*c+3*Math.cos(b),10+5*s+3*Math.sin(b)]],1.2,3);}}g.circ(10,10,2.3,1);}},
  Wyrm:{p:['#a02848','#e86888','#581028','#f0c040'],d(g){g.poly([[6,4],[18.5,2],[17,8],[14,6.8],[13,12],[10,10],[8.5,16],[6,13],[2,18.5]],0);g.atop(()=>{g.line([[14,6.8],[9,8.5]],1,2);g.line([[10,10],[7,11]],1,2);g.poly([[6,4],[18.5,2],[9,5.5]],1);});g.line([[2,18.5],[6,4],[18.5,2]],1.8,2);g.circ(18.6,1.8,1.2,3);g.circ(2,18.6,1.1,3);}},
  Stone:{p:['#6878a0','#f4f8ff','#3a4666','#8a9ac4'],d(g){g.poly([[15,7.5],[20,18.5],[10,18.5]],3);g.poly([[9,2],[18,18.5],[0.5,18.5]],0);g.atop(()=>{g.poly([[9,2],[12.2,8],[10.8,7],[9.4,8.8],[8,7],[6,8.2]],1);g.poly([[9,2],[0.5,18.5],[5,18.5],[9,9]],2);g.poly([[15,7.5],[16.5,10.5],[15,10],[14,11]],1);});}},
  Grit:{p:['#d0d8e2','#ffffff','#6a4428','#d0a040'],d(g){g.poly([[10,0],[12.2,3],[12.2,13],[7.8,13],[7.8,3]],0);g.atop(()=>{g.line([[10,1],[10,12.5]],1,1);g.rect(11.2,3,1,10,2);});g.rect(4.5,13,11,2,3);g.rect(9,15,2,3.5,2);g.circ(10,19,1.4,3);g.rect(4.5,13,1.5,1,4);}},
  Volt:{p:['#e03838','#ff9898','#901818','#c8d0d8'],d(g){g.circ(10,9.5,8.2,0);g.rect(1.8,9.5,16.4,5,0);g.cutCirc(10,9.5,3.6);g.cutRect(6.4,9.5,7.2,11);g.rect(1.8,14.5,4.6,4.5,3);g.rect(13.6,14.5,4.6,4.5,3);g.atop(()=>{g.line([[3.5,9],[5,4.5],[9,2.6]],1.2,1);g.rect(1.8,14.5,4.6,1,4);g.rect(13.6,14.5,4.6,1,4);});}},
  Ember:{p:['#e04818','#ffb040','#5a1406','#fff0a0'],d(g){g.poly([[10,1],[18.5,10],[10,19],[1.5,10]],2);g.atop(()=>{g.poly([[10,4.5],[15,10],[10,15.5],[5,10]],0);g.poly([[10,7.5],[12.5,10],[10,12.5],[7.5,10]],1);g.rect(9.5,9.5,1,1,3);g.line([[3,10],[10,2.5]],1,0);});g.rect(16,2,1.2,1.2,3);g.rect(2.5,16.5,1.2,1.2,3);g.rect(17.5,16,1,1,1);}},
  Rime:{p:['#b8eef8','#ffffff','#5098c0','#88d0e8'],d(g){g.rect(1,2,18,4,0);[[[1.5,6],[6,6],[3.8,17]],[[7,6],[12.5,6],[9.8,19.5]],[[13.5,6],[18.5,6],[16,14]]].forEach(t=>g.poly(t,0));g.atop(()=>{g.rect(1,2,18,1.4,1);g.rect(1,5,18,1,3);g.line([[2.8,6.5],[3.8,13]],1,1);g.line([[8.3,6.5],[9.5,15]],1,1);g.line([[14.8,6.5],[15.8,11]],1,1);});}},
  Sky:{p:['#f4faff','#ffffff','#a8c4e4','#d8e8f8'],d(g){g.circ(5.5,12.5,4,0);g.circ(10,9,5.2,0);g.circ(15,11.5,4.2,0);g.rect(3,12,14,4.5,0);g.atop(()=>{g.rect(0,14.5,20,6,2);g.rect(0,13,20,1.5,3);g.circ(9,7.5,2.4,1);});}},
  Aura:{p:['#9058e8','#e0ccff','#4c2490','#c8a0ff'],d(g){const st=(cx,cy,R,r,c,rot)=>{const pts=[];for(let k=0;k<8;k++){const a=rot+k*Math.PI/4,rr=k%2?r:R;pts.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)]);}g.poly(pts,c);};st(10,10,9.8,2.6,0,-Math.PI/2);st(10,10,6.2,2.2,3,-Math.PI/4);g.atop(()=>{st(10,10,4.4,1.6,1,-Math.PI/2);g.circ(10,10,1.3,4);});g.rect(17,2,1,1,1);g.rect(2.5,16.5,1,1,1);}},
  Tide:{p:['#2878a8','#88dcec','#0e4464','#ffffff'],d(g){g.poly([[0.5,19.5],[0.5,13],[3.5,8],[8,4],[13,3],[17.5,5],[18.5,9.5],[15.5,11.5],[13.5,9.5],[11.5,9.5],[9.5,12.5],[9.5,15.5],[12.5,17],[19.5,17],[19.5,19.5]],0);g.atop(()=>{g.line([[3.5,8.5],[8,4.6],[13,3.7],[17,5.6],[18,9]],1.6,1);g.rect(0,17.5,20,2.5,2);g.line([[2,14],[6,9]],1,2);});g.circ(16.5,1.4,0.9,3);g.circ(19,4,0.7,3);}}
};
const _badgeCache={};
function badgeImg(name){
  if(_badgeCache[name])return _badgeCache[name];
  const art=BADGE_ART[name];const S=BADGE_SZ,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d');
  if(!art){x.fillStyle='#c0b8a0';x.beginPath();x.arc(10,10,8,0,7);x.fill();return _badgeCache[name]=cv;}
  const pal=art.p.concat(['#ffffff']);let mode='source-over';
  const fill=c=>{x.globalCompositeOperation=mode;x.fillStyle=pal[c];};
  const g={
    poly(pts,c){fill(c);x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();},
    circ(a,b,r,c){fill(c);x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fill();},
    rect(a,b,w,h,c){fill(c);x.fillRect(a,b,w,h);},
    ring(a,b,r,w,c){x.globalCompositeOperation=mode;x.strokeStyle=pal[c];x.lineWidth=w;x.beginPath();x.arc(a,b,r-w/2,0,Math.PI*2);x.stroke();},
    line(pts,w,c){x.globalCompositeOperation=mode;x.strokeStyle=pal[c];x.lineWidth=w;x.lineCap='round';x.lineJoin='round';x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke();},
    cut(pts){const m=mode;mode='destination-out';g.poly(pts,0);mode=m;},
    cutCirc(a,b,r){const m=mode;mode='destination-out';g.circ(a,b,r,0);mode=m;},
    cutRect(a,b,w,h){const m=mode;mode='destination-out';g.rect(a,b,w,h,0);mode=m;},
    atop(f){const m=mode;mode='source-atop';f();mode=m;}};
  art.d(g);x.globalCompositeOperation='source-over';
  // snap to palette for crisp pixels, then outline
  const rgb=pal.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
  const id=x.getImageData(0,0,S,S),d=id.data,on=new Uint8Array(S*S);
  for(let i=0;i<S*S;i++){const o=i*4;if(d[o+3]<110){d[o+3]=0;continue;}on[i]=1;let best=0,bd=1e9;
    rgb.forEach((c,k)=>{const dd=(d[o]-c[0])**2+(d[o+1]-c[1])**2+(d[o+2]-c[2])**2;if(dd<bd){bd=dd;best=k;}});
    d[o]=rgb[best][0];d[o+1]=rgb[best][1];d[o+2]=rgb[best][2];d[o+3]=255;}
  const dk=rgb[2].map(v=>Math.floor(v*.45));
  for(let y=0;y<S;y++)for(let xx=0;xx<S;xx++){const i=y*S+xx;if(on[i])continue;
    if((xx>0&&on[i-1])||(xx<S-1&&on[i+1])||(y>0&&on[i-S])||(y<S-1&&on[i+S])){const o=i*4;d[o]=dk[0];d[o+1]=dk[1];d[o+2]=dk[2];d[o+3]=255;}}
  x.putImageData(id,0,0);return _badgeCache[name]=cv;}
function badgeSocket(c,x,y){c.fillStyle='rgba(60,50,40,.18)';c.beginPath();c.arc(x+10,y+10,8,0,7);c.fill();c.strokeStyle='rgba(60,50,40,.35)';c.lineWidth=1;c.beginPath();c.arc(x+10,y+10,8.5,0,7);c.stroke();}
