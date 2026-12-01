'use strict';
// ===================== CHIPTUNE MUSIC =====================
// Each song: bpm, steps per bar (8ths), chords (one per bar), melody tokens (note, '-' hold, '.' rest), drum pattern per bar.
const NOTE_I={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
function nfreq(n){const m=n.match(/^([A-G][#b]?)(\d)$/);if(!m)return 0;return 440*Math.pow(2,(NOTE_I[m[1]]+(+m[2]+1)*12-69)/12);}
const CHORD={C:['C','E','G'],Cm:['C','Eb','G'],D:['D','F#','A'],Dm:['D','F','A'],E:['E','G#','B'],Em:['E','G','B'],F:['F','A','C'],Fm:['F','Ab','C'],G:['G','B','D'],Gm:['G','Bb','D'],A:['A','C#','E'],Am:['A','C','E'],Bb:['Bb','D','F'],B:['B','D#','F#'],Bdim:['B','D','F'],Eb:['Eb','G','Bb'],Ab:['Ab','C','Eb']};
const SONGS={
 title:{bpm:92,ch:['C','G','Am','F','C','G','F','G'],mel:'E5 - G5 - C6 - - . | D6 - B5 - G5 - - . | C6 - E6 - A5 - - . | F5 - A5 - C6 - B5 - | E5 G5 C6 E6 - D6 C6 - | B5 - G5 - D6 - - . | A5 C6 F6 - E6 C6 A5 - | B5 - D6 - G6 - - -',dr:'k...s...k.k.s...',arp:2},
 town:{bpm:104,ch:['C','Am','F','G','C','Am','F','G'],mel:'E5 - G5 - C6 - G5 E5 | A5 - E5 - C5 E5 A5 - | F5 - A5 C6 - A5 F5 - | G5 - B5 D6 - B5 G5 - | E5 G5 C6 E6 D6 C6 G5 - | A5 C6 E6 - D6 C6 A5 - | F5 A5 C6 F6 E6 C6 A5 - | G5 B5 D6 - G5 - . -',dr:'k...s.h.k.k.s.h.',arp:1},
 route:{bpm:126,ch:['Am','F','C','G','Am','F','G','E'],mel:'A4 C5 E5 A5 - G5 E5 C5 | F5 - A5 - C6 - A5 F5 | G5 - E5 C5 E5 G5 C6 - | B5 - G5 - D5 G5 B5 - | A5 - C6 - E6 - D6 C6 | A5 - F5 - C6 - A5 - | B5 C6 D6 - G5 - B5 - | G#5 - B5 - E6 - - -',dr:'k.h.s.h.k.k.s.hh',arp:1},
 cave:{bpm:84,ch:['Am','Am','F','E','Dm','Am','E','E'],mel:'A4 - . C5 - . E5 - | D5 - C5 - B4 - . . | C5 - . F5 - . A5 - | G#5 - - - B4 - . . | D5 - F5 - A5 - G5 F5 | E5 - C5 - A4 - . . | B4 - D5 - E5 - G#5 - | A5 - - - - - . .',dr:'k.......k...s...',arp:3},
 bytebound:{bpm:128,ch:['Dm','Dm','Bb','A','Dm','Gm','Bb','A'],mel:'D5 . D5 F5 . A5 G5 F5 | E5 - F5 - D5 - . . | F5 . F5 Bb5 . D6 C6 Bb5 | A5 - C#6 - E6 - . . | D6 - A5 - F5 - D5 - | G5 - Bb5 - D6 - C6 Bb5 | A5 - Bb5 - F5 - D5 - | C#5 - E5 - A5 - - -',dr:'k.k.s..hk.k.s.hh',arp:1},
 wild:{bpm:150,ch:['Em','C','D','B','Em','C','D','B'],mel:'E5 . E5 G5 . B5 A5 G5 | E5 - G5 - C6 - B5 A5 | F#5 . F#5 A5 . D6 C6 A5 | B5 - D#6 - F#6 - . . | E6 - B5 - G5 - E5 G5 | C6 - B5 - A5 - G5 - | A5 - F#5 - D5 - F#5 A5 | B5 - - - D#5 - F#5 -',dr:'k.hsk.hsk.hsk.ss',arp:1},
 trainer:{bpm:156,ch:['Am','F','G','E','Am','F','G','E'],mel:'A5 - E5 - A5 C6 B5 A5 | F5 - C5 - F5 A5 G5 F5 | G5 - D5 - G5 B5 A5 G5 | E5 - G#5 - B5 - E6 - | A5 C6 E6 - D6 C6 B5 A5 | F5 A5 C6 - B5 A5 G5 F5 | D5 G5 B5 - A5 G5 F5 D5 | E5 - G#5 - B5 - - -',dr:'k.hsk.hsk.hsk.ss',arp:1},
 leader:{bpm:166,ch:['Cm','Ab','Bb','G','Cm','Ab','Bb','G'],mel:'C5 Eb5 G5 C6 - Bb5 G5 Eb5 | Ab5 - C6 - Eb6 - C6 Ab5 | Bb5 - D6 - F6 - D6 Bb5 | G5 - B5 - D6 - G6 - | C6 - G5 - Eb5 - G5 C6 | Ab5 - Eb6 - C6 - Ab5 - | Bb5 D6 F6 - D6 Bb5 F5 D5 | G5 - B5 - D6 - - -',dr:'kkhskkhskkhskshs',arp:1},
 heal:{bpm:120,once:1,ch:['C','G','C'],mel:'C5 E5 G5 C6 - G5 C6 - | B5 - D6 - G5 - . . | C6 - - - - - - -',dr:'................',arp:0},
 victory:{bpm:140,once:1,ch:['C','F','G','C'],mel:'G5 G5 G5 C6 - - E6 - | F6 - E6 D6 C6 - A5 - | B5 - C6 D6 - B5 G5 - | C6 - - - - - - -',dr:'k.s.k.s.k.s.k.ss',arp:1},
};
const MUS={ctx:null,cur:null,step:0,next:0,timer:null,gain:null,parsed:{}};
function parseSong(id){if(MUS.parsed[id])return MUS.parsed[id];const s=SONGS[id];const mel=s.mel.split(/\s+/).filter(t=>t!=='|');MUS.parsed[id]={...s,mel};return MUS.parsed[id];}
function musicOn(){return G&&G.opts&&G.opts.music!==false;}
function playSong(id){
  if(!AC)return;if(MUS.cur===id)return;MUS.cur=id;MUS.step=0;MUS.next=AC.currentTime+.05;
  if(!MUS.gain){MUS.gain=AC.createGain();MUS.gain.gain.value=.5;MUS.gain.connect(AC.destination);}
  if(!MUS.timer)MUS.timer=setInterval(musicTick,25);
}
function stopSong(){MUS.cur=null;}
let NOISE=null;
function noiseBuf(){if(NOISE)return NOISE;const b=AC.createBuffer(1,AC.sampleRate*.2,AC.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return NOISE=b;}
function tone(type,f,t,dur,vol){if(!f)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.setValueAtTime(vol*.8,t+dur*.6);g.gain.linearRampToValueAtTime(0,t+dur);o.connect(g);g.connect(MUS.gain);o.start(t);o.stop(t+dur+.02);}
function drum(kind,t){const src=AC.createBufferSource();src.buffer=noiseBuf();const g=AC.createGain();const f=AC.createBiquadFilter();
  if(kind==='k'){const o=AC.createOscillator(),og=AC.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);og.gain.setValueAtTime(.35,t);og.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(og);og.connect(MUS.gain);o.start(t);o.stop(t+.16);return;}
  f.type=kind==='h'?'highpass':'bandpass';f.frequency.value=kind==='h'?7000:1800;g.gain.setValueAtTime(kind==='h'?.06:.16,t);g.gain.exponentialRampToValueAtTime(.001,t+(kind==='h'?.04:.12));src.connect(f);f.connect(g);g.connect(MUS.gain);src.start(t);src.stop(t+.15);}
function musicTick(){
  if(!AC||!MUS.cur)return;const s=parseSong(MUS.cur);const on=musicOn()&&G&&G.opts.sound;MUS.gain.gain.value=on?.45:0;
  const stepDur=60/s.bpm/2;const total=s.mel.length;
  while(MUS.next<AC.currentTime+.12){
    const i=MUS.step%total,t=MUS.next;const bar=Math.floor(i/8)%s.ch.length,pos=i%8;const ch=CHORD[s.ch[bar]]||CHORD.C;
    if(on){
      const tok=s.mel[i];if(tok&&tok!=='-'&&tok!=='.'){let len=1;while(s.mel[(i+len)%total]==='-'&&len<8)len++;tone('square',nfreq(tok),t,stepDur*len*.95,.07);}
      if(pos%2===0)tone('triangle',nfreq(ch[0]+(pos===4?'3':'2')),t,stepDur*1.8,.16);
      if(s.arp){const ai=Math.floor(pos/s.arp)%3;if(pos%s.arp===0)tone('square',nfreq(ch[ai]+'4'),t,stepDur*.6,.025);}
      const d=s.dr[(i%16)];if(d&&d!=='.')drum(d,t);
    }
    MUS.step++;MUS.next+=stepDur;
    if(s.once&&MUS.step>=total){MUS.cur=MUS.after||null;MUS.step=0;MUS.after=null;break;}
  }
}
function jingle(id){if(!AC)return;const prev=MUS.cur;MUS.cur=null;playSong(id);MUS.after=prev;}
function sceneSong(){
  if(scene==='title'||scene==='intro')return'title';
  if(scene==='battle'||scene==='evo'){if(!B)return MUS.cur;if(B.story)return'bytebound';if(B.trainer&&/LEADER|ELITE|CHAMPION|COMMANDER|CAPTAIN|DIRECTOR|RIVAL/.test(B.trainer.cls))return'leader';return B.wild?'wild':'trainer';}
  if(scene==='world'&&MAP){if(MAP.bb)return'bytebound';if(MAP.cave)return'cave';if(MAP.indoor||MAP.town)return'town';return'route';}
  return MUS.cur;
}
