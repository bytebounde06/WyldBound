'use strict';
// ===================== WORLD GENERATOR =====================
const THEMES={
  aldera:{ground:'.',tree:'T',grass:'"',bg:'grass'},
  forest:{ground:'.',tree:'T',grass:'"',bg:'forest'},
  coral:{ground:';',tree:'p',grass:'"',bg:'beach'},
  jungle:{ground:'.',tree:'T',grass:'"',bg:'forest'},
  volcano:{ground:'.',tree:'T',grass:'"',bg:'volcano'},
  frost:{ground:':',tree:'P',grass:'v',bg:'snow'},
  cave:{ground:'q',tree:'W',grass:'q',bg:'cave'},
};
const BSIZE={house:[4,3,'R'],rest:[4,3,'B'],shop:[4,3,'M'],gym:[5,4,'Q'],lab:[6,3,'L'],bb:[5,3,'Z'],league:[7,4,'G'],museum:[5,3,'L'],port:[4,3,'R']};
function gridOf(W,H,c){return Array.from({length:H},()=>Array(W).fill(c));}

function genOutdoor(sp){
  const W=sp.w,H=sp.h,th=THEMES[sp.theme||'aldera'],R=mulberry32(hashStr(sp.id)*7+1);
  const g=gridOf(W,H,th.ground);const resv=gridOf(W,H,0);
  const inb=(x,y)=>x>=0&&y>=0&&x<W&&y<H;const set=(x,y,c)=>{if(inb(x,y))g[y][x]=c;};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(x<2||y<2||x>=W-2||y>=H-2)g[y][x]=th.tree;
  const pts=[];const out={doors:[],mouths:[],arrive:{}};
  // edge exits
  for(const side of ['n','s','e','w'])(sp.exits[side]||[]).forEach(pos=>{
    for(let d=0;d<3;d++){if(side==='n'){set(pos,d,',');set(pos+1,d,',');}if(side==='s'){set(pos,H-1-d,',');set(pos+1,H-1-d,',');}
      if(side==='w'){set(d,pos,',');set(d,pos+1,',');}if(side==='e'){set(W-1-d,pos,',');set(W-1-d,pos+1,',');}}
    const p=side==='n'?[pos,2]:side==='s'?[pos,H-3]:side==='w'?[2,pos]:[W-3,pos];pts.push(p);
    for(let d=0;d<4;d++){const q=side==='n'?[pos,d]:side==='s'?[pos,H-1-d]:side==='w'?[d,pos]:[W-1-d,pos];resv[q[1]][q[0]]=2;const q2=side==='n'||side==='s'?[q[0]+1,q[1]]:[q[0],q[1]+1];resv[q2[1]][q2[0]]=2;}
  });
  // cave mouths
  (sp.mouths||[]).forEach(m=>{
    let pos=null;for(let t=0;t<600&&!pos;t++){const x=3+Math.floor(R()*(W-8)),y=3+Math.floor(R()*(H-8));
      const pref=m.side==='n'?y<H*.4:m.side==='s'?y>H*.5:m.side==='e'?x>W*.6:m.side==='w'?x<W*.35:true;if(!pref&&t<400)continue;
      let ok=true;for(let yy=y-1;ok&&yy<=y+3;yy++)for(let xx=x-1;xx<=x+3;xx++)if(!inb(xx,yy)||resv[yy][xx]){ok=false;break;}if(ok)pos=[x,y];}
    if(!pos){console.warn('no mouth',sp.id);return;}
    const[x,y]=pos;for(let yy=y;yy<y+2;yy++)for(let xx=x;xx<x+3;xx++)set(xx,yy,'W');set(x+1,y+1,'E');
    for(let yy=y-1;yy<=y+3;yy++)for(let xx=x-1;xx<=x+3;xx++)resv[yy][xx]=1;resv[y+2][x+1]=2;pts.push([x+1,y+2]);out.mouths.push({m,x:x+1,y:y+1});
  });
  // buildings
  const placeRect=(bw,bh,pref)=>{for(let t=0;t<2000;t++){let x,y;if(pref&&t<40){x=pref[0];y=pref[1];}else{x=3+Math.floor(R()*(W-6-bw));y=3+Math.floor(R()*(H-7-bh));}
      let ok=x>=3&&y>=3&&x+bw<=W-3&&y+bh<=H-4;for(let yy=y-1;ok&&yy<=y+bh+1;yy++)for(let xx=x-1;xx<=x+bw;xx++){if(!inb(xx,yy)||resv[yy][xx]){ok=false;break;}}
      if(ok)return[x,y];}return null;};
  (sp.bld||[]).map((b,bi)=>[b,bi]).sort((x,y)=>BSIZE[y[0].kind][0]*BSIZE[y[0].kind][1]-BSIZE[x[0].kind][0]*BSIZE[x[0].kind][1]).forEach(([b,bi])=>{
    const kind=b.kind;const[bw,bh,roof]=BSIZE[kind];const pos=placeRect(bw,bh,b.at);if(!pos){console.warn('no room',sp.id,kind);return;}
    const[x,y]=pos;const steel=kind==='bb';
    for(let yy=y;yy<y+bh-1;yy++)for(let xx=x;xx<x+bw;xx++)set(xx,yy,roof);
    const dx=x+Math.floor(bw/2)-(bw%2?0:1)+(kind==='gym'||kind==='league'?0:0);
    for(let xx=x;xx<x+bw;xx++)set(xx,y+bh-1,steel?(xx===dx?'{':(xx-x)%2?']':'['):(xx===dx?'D':((xx-x)%3===1?'w':'#')));
    for(let yy=y-1;yy<=y+bh;yy++)for(let xx=x-1;xx<=x+bw;xx++)if(inb(xx,yy))resv[yy][xx]=1;
    resv[y+bh][dx]=2;pts.push([dx,y+bh]);out.doors.push({b,bi,x:dx,y:y+bh-1});
  });
  // paths: dijkstra with noisy costs
  const noise=gridOf(W,H,0).map(r=>r.map(()=>1+R()*1.2));
  const carve=(a,b)=>{const dist=new Float64Array(W*H).fill(1e9),prev=new Int32Array(W*H).fill(-1);const heap=[];
    const push=(d,i)=>{heap.push([d,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p;}};
    const pop=()=>{const top=heap[0];const last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m;}}return top;};
    const si=a[1]*W+a[0],ti=b[1]*W+b[0];dist[si]=0;push(0,si);
    while(heap.length){const[d,i]=pop();if(i===ti)break;if(d>dist[i])continue;const x=i%W,y=(i/W)|0;
      for(const[ddx,ddy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+ddx,ny=y+ddy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const ni=ny*W+nx;
        if((nx<2||ny<2||nx>=W-2||ny>=H-2)&&ni!==ti&&resv[ny][nx]!==2)continue;
        const rv=resv[ny][nx];if(rv===1&&ni!==ti)continue;const c=g[ny][nx]===','?.3:noise[ny][nx];const nd=d+c;if(nd<dist[ni]){dist[ni]=nd;prev[ni]=i;push(nd,ni);}}}
    let cur=ti;if(prev[cur]<0&&si!==ti)return false;while(cur>=0){const x=cur%W,y=(cur/W)|0;if(resv[y][x]!==1)g[y][x]=',';if(!resv[y][x])resv[y][x]=3;cur=prev[cur];}return true;};
  for(let i=1;i<pts.length;i++){let best=0,bd=1e9;for(let j=0;j<i;j++){const d=Math.abs(pts[i][0]-pts[j][0])+Math.abs(pts[i][1]-pts[j][1]);if(d<bd){bd=d;best=j;}}carve(pts[best],pts[i]);}
  pts.forEach(([x,y])=>{if(g[y][x]!=='D'&&g[y][x]!=='{')g[y][x]=',';});
  // features
  const free=(x,y,m=0)=>{for(let yy=y-m;yy<=y+m;yy++)for(let xx=x-m;xx<=x+m;xx++){if(!inb(xx,yy)||xx<2||yy<2||xx>=W-2||yy>=H-2||resv[yy][xx])return false;}return true;};
  const blob=(n,minr,maxr,ch,margin,pred)=>{for(let k=0;k<n;k++){for(let t=0;t<60;t++){const cx=3+Math.floor(R()*(W-6)),cy=3+Math.floor(R()*(H-6));if(!free(cx,cy,margin))continue;
      const rx=minr+R()*(maxr-minr),ry=Math.max(1,rx*(.5+R()*.5));
      for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1+R()*.25&&free(x,y,margin)&&(!pred||pred(x,y))){g[y][x]=ch;resv[y][x]=4;}}break;}}};
  if(sp.water)blob(sp.water,2,4.5,'~',1);
  if(sp.reeds){for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++)if(!resv[y][x]&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>g[y+b]&&g[y+b][x+a]==='~')&&R()<.7){g[y][x]='r';resv[y][x]=4;}}
  if(sp.grass)blob(sp.grass,2,5,th.grass,0);
  if(sp.trees)blob(sp.trees,1,3,th.tree,1);
  for(let i=0;i<(sp.rocks||0);i++){const x=3+Math.floor(R()*(W-6)),y=3+Math.floor(R()*(H-6));if(free(x,y,1)){g[y][x]='o';resv[y][x]=4;}}
  for(let i=0;i<(sp.flowers||0);i++){const x=3+Math.floor(R()*(W-6)),y=3+Math.floor(R()*(H-6));if(free(x,y,0)&&th.ground!==':'){g[y][x]='*';resv[y][x]=5;}}
  if(sp.kind==='town'&&th.tree!=='W'){for(let i=0;i<6;i++){const x=3+Math.floor(R()*(W-6)),y=3+Math.floor(R()*(H-6));if(free(x,y,1))g[y][x]=th.tree;}}
  // sign near first exit
  out.sign=null;if(pts.length){const[px0,py0]=pts[0];for(const[dx,dy] of [[2,0],[-2,0],[2,1],[-2,1],[1,2],[3,0]]){const x=px0+dx,y=py0+dy;if(free(x,y,0)){g[y][x]='S';resv[y][x]=6;out.sign=[x,y];break;}}}
  // reachability
  const walk=c=>!SOLID.has(c);const reach=gridOf(W,H,0);const st=pts[0]||[Math.floor(W/2),Math.floor(H/2)];const q=[st];reach[st[1]][st[0]]=1;
  while(q.length){const[x,y]=q.pop();for(const[dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(inb(nx,ny)&&!reach[ny][nx]&&walk(g[ny][nx])){reach[ny][nx]=1;q.push([nx,ny]);}}}
  // trainers beside paths
  out.trainerSpots=[];const pathCells=[];for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++)if(g[y][x]===','&&resv[y][x]===3)pathCells.push([x,y]);
  for(let k=0;k<(sp.trainers||0)*6&&out.trainerSpots.length<(sp.trainers||0);k++){if(!pathCells.length)break;const[px1,py1]=pathCells[Math.floor(R()*pathCells.length)];
    const dirs=[['up',0,1],['down',0,-1],['left',1,0],['right',-1,0]];const[dname,ox,oy]=dirs[Math.floor(R()*4)];const tx=px1+ox,ty=py1+oy;
    if(!inb(tx,ty)||resv[ty][tx]===1||resv[ty][tx]===2||resv[ty][tx]===3||!walk(g[ty][tx])||!reach[ty][tx]||g[ty][tx]==='~')continue;
    if(pts.some(p=>Math.abs(p[0]-tx)+Math.abs(p[1]-ty)<5))continue;if(out.trainerSpots.some(t=>Math.abs(t[0]-tx)+Math.abs(t[1]-ty)<5))continue;
    out.trainerSpots.push([tx,ty,dname]);resv[ty][tx]=7;}
  out.freeSpots=[];for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++)if(reach[y][x]&&!resv[y][x]&&walk(g[y][x])&&g[y][x]!==','&&g[y][x]!=='~')out.freeSpots.push([x,y]);
  out.pathSpots=pathCells.filter(([x,y])=>!pts.some(p=>Math.abs(p[0]-x)+Math.abs(p[1]-y)<3));
  out.rows=g.map(r=>r.join(''));out.pts=pts;out.R=R;out.reach=reach;
  return out;
}
function genCave(sp){
  const W=sp.w,H=sp.h,R=mulberry32(hashStr(sp.id)*13+5);const g=gridOf(W,H,'W');const inb=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1;
  const pts=[];const out={doors:[],mouths:[],ladders:[]};
  (sp.ladders||[]).forEach((l,i)=>{const side=l.side;let x,y;if(side==='w'){x=2;y=3+Math.floor(R()*(H-6));}else if(side==='e'){x=W-3;y=3+Math.floor(R()*(H-6));}else if(side==='n'){x=3+Math.floor(R()*(W-6));y=2;}else{x=3+Math.floor(R()*(W-6));y=H-3;}
    out.ladders.push({l,x,y});pts.push([x,y]);});
  // carve wandering tunnels between points and extra rooms
  const dig=(x,y,r)=>{for(let yy=y-r;yy<=y+r;yy++)for(let xx=x-r;xx<=x+r;xx++)if(inb(xx,yy))g[yy][xx]='q';};
  const tunnel=(a,b)=>{let[x,y]=a;let n=0;while((x!==b[0]||y!==b[1])&&n<2000){n++;dig(x,y,R()<.3?1:0);if(R()<.6){x+=Math.sign(b[0]-x);}else{y+=Math.sign(b[1]-y);}if(R()<.15){x+=R()<.5?1:-1;}if(R()<.15){y+=R()<.5?1:-1;}x=Math.max(2,Math.min(W-3,x));y=Math.max(2,Math.min(H-3,y));}dig(b[0],b[1],0);};
  const rooms=[];for(let i=0;i<(sp.rooms||5);i++){const x=4+Math.floor(R()*(W-8)),y=4+Math.floor(R()*(H-8));rooms.push([x,y]);const rw=2+Math.floor(R()*3),rh=1+Math.floor(R()*3);for(let yy=y-rh;yy<=y+rh;yy++)for(let xx=x-rw;xx<=x+rw;xx++)if(inb(xx,yy))g[yy][xx]='q';}
  const all=pts.concat(rooms);for(let i=1;i<all.length;i++)tunnel(all[i-1],all[i]);if(pts.length>1)tunnel(pts[0],pts[pts.length-1]);
  // ladders tiles
  out.ladders.forEach(L=>{g[L.y][L.x]='h';});
  for(let i=0;i<(sp.rocks||8);i++){const x=3+Math.floor(R()*(W-6)),y=3+Math.floor(R()*(H-6));if(g[y][x]==='q'&&!pts.some(p=>Math.abs(p[0]-x)+Math.abs(p[1]-y)<3)){g[y][x]='o';}}
  if(sp.water)for(let k=0;k<sp.water;k++){const cx=4+Math.floor(R()*(W-8)),cy=4+Math.floor(R()*(H-8));for(let yy=cy-1;yy<=cy+1;yy++)for(let xx=cx-2;xx<=cx+2;xx++)if(inb(xx,yy)&&g[yy][xx]==='q'&&!pts.some(p=>Math.abs(p[0]-xx)+Math.abs(p[1]-yy)<3))g[yy][xx]='~';}
  // reachability & make sure all ladders connect (rocks/water could block): BFS, remove blockers on failure by re-tunnelling
  const walkable=c=>c==='q'||c==='h';const reachFrom=s=>{const r=gridOf(W,H,0);const q=[s];r[s[1]][s[0]]=1;while(q.length){const[x,y]=q.pop();for(const[dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<W&&ny<H&&!r[ny][nx]&&walkable(g[ny][nx])){r[ny][nx]=1;q.push([nx,ny]);}}}return r;};
  let reach=reachFrom(pts[0]);for(const p of pts){if(!reach[p[1]][p[0]]){let[x,y]=pts[0];while(x!==p[0]||y!==p[1]){if(g[y][x]!=='h')g[y][x]='q';if(x!==p[0])x+=Math.sign(p[0]-x);else y+=Math.sign(p[1]-y);}reach=reachFrom(pts[0]);}}
  out.freeSpots=[];out.trainerSpots=[];for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++)if(reach[y][x]&&g[y][x]==='q'&&!pts.some(p=>Math.abs(p[0]-x)+Math.abs(p[1]-y)<3))out.freeSpots.push([x,y]);
  if(out.freeSpots.length<3){for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++)if(reach[y][x]&&g[y][x]==='q'&&!pts.some(p=>p[0]===x&&p[1]===y))out.freeSpots.push([x,y]);}
  for(let k=0;k<(sp.trainers||0)&&out.freeSpots.length;k++){const s=out.freeSpots.splice(Math.floor(R()*out.freeSpots.length),1)[0];out.trainerSpots.push([s[0],s[1],['up','down','left','right'][Math.floor(R()*4)]]);}
  out.rows=g.map(r=>r.join(''));out.pts=pts;out.R=R;return out;
}

// ---------- interiors ----------
function houseInterior(id,name,exit,npcs){MAPS[id]={name,indoor:1,bg:'indoor',rows:['XXXXXXXX','XkkV_bbX','X______X','X__tt__X','X__tt__X','X______X','XXXmXXXX'],warps:[{x:3,y:6,to:exit[0],tx:exit[1],ty:exit[2],dir:'down'}],npcs:npcs||[],region:MAPS[exit[0]].region};return[3,5];}
function restInterior(id,name,exit){MAPS[id]={name,indoor:1,bg:'indoor',rows:['XXXXXXXXXXX','XV__H_____X','X_ccccc__PX','X_________X','X_________X','Xt_______tX','X_________X','XXXXXmXXXXX'],warps:[{x:5,y:7,to:exit[0],tx:exit[1],ty:exit[2],dir:'down'}],
  npcs:[nurse(id),{id:id+'_v',x:8,y:5,dir:'left',look:pickLook(id),text:pickLine('rest',id)}],region:MAPS[exit[0]].region,heal:1};return[5,6];}
function shopInterior(id,name,exit,stock){MAPS[id]={name,indoor:1,bg:'indoor',rows:shopRows(),warps:[{x:4,y:6,to:exit[0],tx:exit[1],ty:exit[2],dir:'down'}],
  npcs:[clerk(id+'_c',stock)],region:MAPS[exit[0]].region};return[4,5];}
const GYM_FLOOR={Rock:'g',Water:'g',Electric:'n',Grass:'_',Poison:'n',Psychic:'g',Fire:'g',Ground:'_',Flying:'g',Bug:'_',Normal:'_',Ghost:'n',Fighting:'_',Steel:'n',Ice:'g',Dragon:'g',Dark:'n'};
const GYM_OBST={Rock:'o',Water:'~',Electric:'C',Grass:'T',Poison:'C',Psychic:'Y',Fire:'o',Ground:'o',Flying:'Y',Bug:'T',Normal:'t',Ghost:'Y',Fighting:'o',Steel:'C',Ice:'~',Dragon:'Y',Dark:'C'};
function gymInterior(id,name,exit,type,leader,trainers,lvA){
  const f=GYM_FLOOR[type]||'g',o=GYM_OBST[type]||'Y';const R=mulberry32(hashStr(id));
  const rows=['XXXXXXXXXXX',`XY${f.repeat(7)}YX`];
  for(let y=2;y<13;y++){let r='X';for(let x=1;x<10;x++){let c=f;if(y>=3&&y<=11&&x!==5&&(y%3===0)&&R()<.55)c=o;if((x===1||x===9)&&y%4===2)c=o;r+=c;}rows.push(r+'X');}
  rows.push('XXXXXmXXXXX');
  const npcs=[];const L=leader;
  npcs.push({id:L.id,x:5,y:2,dir:'down',look:L.look,leader:L.badge,trainer:T(L.name,'LEADER',L.party,100,L.intro,L.lose,L.after)});
  trainers.forEach((t,i)=>{const pos=[[3,9],[7,6],[3,4]][i];npcs.push({id:id+'_t'+i,x:pos[0],y:pos[1],dir:i%2?'left':'right',los:3,look:t.look,trainer:t.tr});});
  npcs.push({id:id+'_guide',x:7,y:12,dir:'left',look:LOOK.aide,text:`This gym uses ${type}-type Wyldkin. ${GYM_TIP[type]||'Good luck!'}`});
  MAPS[id]={name,indoor:1,bg:'gym',floor:f,rows,warps:[{x:5,y:13,to:exit[0],tx:exit[1],ty:exit[2],dir:'down'}],npcs,region:MAPS[exit[0]].region};return[5,12];
}
const GYM_TIP={Rock:'Water, Grass, Fighting, Ground and Steel moves work well.',Water:'Electric and Grass moves hit hard.',Electric:'Ground moves are your best friend, and Ground types are immune to Electric!',Grass:'Fire, Ice, Poison, Flying and Bug moves are strong here.',
 Poison:'Ground and Psychic moves work best.',Psychic:'Bug, Ghost and Dark moves are effective. Dark types are immune to Psychic!',Fire:'Water, Ground and Rock moves will douse the flames.',Ground:'Water, Grass and Ice moves work well. Flying types dodge Ground moves!',
 Flying:'Electric, Ice and Rock moves bring them down.',Bug:'Fire, Flying and Rock moves are effective.',Normal:'Fighting moves are strong. Ghosts are immune to Normal moves!',Ghost:'Ghost and Dark moves work best. Normal and Fighting moves pass right through!',
 Fighting:'Flying and Psychic moves are strong here.',Steel:'Fire, Fighting and Ground moves dent steel.',Ice:'Fire, Fighting, Rock and Steel moves melt the ice.',Dragon:'Ice and Dragon moves are super effective.',Dark:'Fighting and Bug moves work well.'};
function facilityInterior(id,name,exit,opt){
  const W_=opt.w||13,H_=opt.h||12;const R=mulberry32(hashStr(id));const rows=[];
  for(let y=0;y<H_;y++){let r='';for(let x=0;x<W_;x++){let c='n';if(x===0||y===0||x===W_-1||y===H_-1)c='[';else if(y===1&&x!==Math.floor(W_/2))c=R()<.6?'C':'n';else if((y%3===0)&&x>1&&x<W_-2&&x!==Math.floor(W_/2)&&x!==Math.floor(W_/2)-1&&R()<.35)c='C';r+=c;}rows.push(r);}
  const mx=Math.floor(W_/2);rows[H_-1]=rows[H_-1].slice(0,mx)+'m'+rows[H_-1].slice(mx+1);if(opt.core)rows[1]=rows[1].slice(0,mx)+'K'+rows[1].slice(mx+1);
  MAPS[id]={name,indoor:1,bg:'gym',bb:1,rows,warps:[{x:mx,y:H_-1,to:exit[0],tx:exit[1],ty:exit[2],dir:'down'}],npcs:opt.npcs||[],region:MAPS[exit[0]].region};return[mx,H_-2];
}
function labInterior(id,name,exit,npcs){MAPS[id]={name,indoor:1,bg:'indoor',rows:['XXXXXXXXXXX','XkkkkX_kkkX','X_________X','X___ttt___X','X_________X','Xk_______kX','X_________X','X__P___t__X','X_________X','XXXXXmXXXXX'],warps:[{x:5,y:9,to:exit[0],tx:exit[1],ty:exit[2],dir:'down'}],npcs:npcs||[],region:MAPS[exit[0]].region};return[5,8];}

// ---------- flavor ----------
const LOOK_POOL=['youngster','lass','oldman','girl','hiker','fisher','bug','swimmer','mystic','aide','clerk'];
function pickLook(seed){return LOOK[LOOK_POOL[hashStr(seed)%LOOK_POOL.length]];}
const LINES={
 rest:['Rest Centers are run on ByteNet. When the network hiccups, the healing machine still works. Phew.','I always heal before heading into a cave. You never know.','My Wyldkin love the nurse here. She always has treats.','The PC in the corner connects to ByteNet Storage. Handy!'],
 town0:['The fields around here are full of Wyldkin.','ByteBound trucks have been driving through town a lot lately.','Have you seen the static on TV? E06, E06... It\'s been happening all month.','My grandpa says Wyldkin and people used to get along fine before all the gadgets.','The gym leader here is tough. Bring a few different types!','Somebody keeps leaving scrambled messages on the town notice board. Nobody signs them.','Wild Wyldkin get stronger the farther you travel from home.','I traded a Tonic for a cool-looking rock. My mom says I got ripped off.'],
 town1:['Coralmere has the bluest water in the world. Don\'t let anyone tell you otherwise.','The Saltjack crew used to just be smugglers. Now they wear ByteBound patches.','Fish are biting off the docks today!','The reef has been quieter since those undersea cables went in.','I heard the deep sea is full of rare Wyldkin.'],
 town2:['Bundle up! The wind off the peaks cuts right through you.','The hot springs keep this town alive in winter.','ByteBound bought the old mine last year. Now nobody\'s allowed in.','The aurora has been flickering strangely lately. Like a broken screen.','Frostfell Wyldkin are tough. They have to be.'],
 house:['Make yourself at home!','My kid wants to be a trainer. I keep telling her to finish her homework first.','We used to have a Wyldkin that slept on the roof. It just showed up one day.','Want to hear a secret? Running indoors is fine. Nobody will stop you.','ByteBound offered to "upgrade" our TV for free. We said no.','The weather report keeps cutting out with static.']};
function pickLine(kind,seed){const L=LINES[kind]||LINES.town0;return L[hashStr(seed)%L.length];}

// ---------- region assembly ----------
const NODES={};const LINKS=[];
function N(spec){NODES[spec.id]=spec;spec.exits=spec.exits||{n:[],s:[],e:[],w:[]};spec.mouths=spec.mouths||[];spec.ladders=spec.ladders||[];return spec;}
function link(a,side,b,kind,fix){LINKS.push(Object.assign({a,side,b,kind:kind||'edge'},fix||{}));}
const OPPS={n:'s',s:'n',e:'w',w:'e'};
function planLinks(){
  LINKS.forEach(L=>{const A=NODES[L.a]||null,B=NODES[L.b]||null;
    if(L.kind==='edge'){if(!A&&L.fixA!=null)L.aPos=L.fixA;if(!B&&L.fixB!=null)L.bPos=L.fixB;
      const rnd=(spec,side)=>{const len=side==='n'||side==='s'?spec.w:spec.h;const r=mulberry32(hashStr(spec.id+side+L.b+L.a));return 4+Math.floor(r()*(len-9));};
      if(A&&!L.aPos){L.aPos=L.fixA!=null?L.fixA:rnd(A,L.side);A.exits[L.side].push(L.aPos);}
      if(B&&!L.bPos){L.bPos=L.fixB!=null?L.fixB:rnd(B,OPPS[L.side]);B.exits[OPPS[L.side]].push(L.bPos);}
    } else {
      // cave/door link: A gets a mouth (or ladder if cave), B gets a ladder (or mouth if outdoor)
      const aCave=A&&A.kind==='cave',bCave=B&&B.kind==='cave';
      if(A){(aCave?A.ladders:A.mouths).push({side:L.side,to:L.b,link:L});}
      if(B){(bCave?B.ladders:B.mouths).push({side:OPPS[L.side],to:L.a,link:L});}
    }});
}
function buildNodes(){
  planLinks();
  const built={};
  Object.values(NODES).forEach(sp=>{
    const out=sp.kind==='cave'?genCave(sp):genOutdoor(sp);built[sp.id]=out;
    const th=THEMES[sp.theme||(sp.kind==='cave'?'cave':'aldera')];
    MAPS[sp.id]={name:sp.name,bg:sp.bg||th.bg,ground:th.ground,rows:out.rows,region:sp.region,prog:sp.prog,cave:sp.kind==='cave',kind:sp.kind,conn:{},warps:[],npcs:[],signs:{},enc:null,town:sp.kind==='town',spec:sp};
    if(out.sign)MAPS[sp.id].signs[out.sign.join(',')]=sp.signText||`${sp.name.toUpperCase()}\n${sp.blurb||REGIONS[sp.region]+' region'}`;
  });
  // edge connections
  LINKS.filter(L=>L.kind==='edge').forEach(L=>{
    const A=MAPS[L.a],B=MAPS[L.b];const s=L.side;
    const off=(L.bPos)-(L.aPos);
    if(A)A.conn[s]={to:L.b,off};if(B)B.conn[OPPS[s]]={to:L.a,off:-off};
  });
  // door links (mouths/ladders)
  const find=(id,to)=>{const o=built[id];if(!o)return null;const arr=(o.mouths||[]).concat(o.ladders||[]);return arr.find(e=>(e.m||e.l).to===to);};
  LINKS.filter(L=>L.kind!=='edge').forEach(L=>{
    const a=find(L.a,L.b),b=find(L.b,L.a);if(!a||!b){console.warn('link fail',L);return;}
    const arr=(id,e)=>{const isLadder=!!e.l;return isLadder?[e.x+1<MAPS[id].rows[0].length&&MAPS[id].rows[e.y][e.x+1]==='q'?e.x+1:e.x-1<0?e.x:MAPS[id].rows[e.y][e.x-1]==='q'?e.x-1:e.x,MAPS[id].rows[e.y][e.x+1]==='q'||MAPS[id].rows[e.y][e.x-1]==='q'?e.y:(MAPS[id].rows[e.y+1]&&MAPS[id].rows[e.y+1][e.x]==='q'?e.y+1:e.y-1)]:[e.x,e.y+1];};
    const ta=arr(L.b,b),tb=arr(L.a,a);
    MAPS[L.a].warps.push({x:a.x,y:a.y,to:L.b,tx:ta[0],ty:ta[1],dir:'down'});
    MAPS[L.b].warps.push({x:b.x,y:b.y,to:L.a,tx:tb[0],ty:tb[1],dir:'down'});
  });
  return built;
}
