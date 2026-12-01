'use strict';
// ===================== REGION CONTENT =====================
// Regions 2 and 3 restart with a Lv5 starter, so the first route (prog .05) stays around Lv5 before the curve climbs.
const LV_CURVE=[[[0,3],[.1,8],[.3,20],[.5,30],[.7,39],[.9,46],[1,52]],[[0,3],[.06,5],[.1,10],[.3,21],[.5,31],[.7,41],[.9,48],[1,54]],[[0,3],[.06,5],[.1,12],[.3,24],[.5,35],[.7,45],[.9,53],[1,60]]];
function lvAt(r,p){const c=LV_CURVE[r];for(let i=1;i<c.length;i++){if(p<=c[i][0]){const t=(p-c[i-1][0])/(c[i][0]-c[i-1][0]);return Math.round(c[i-1][1]+(c[i][1]-c[i-1][1])*t);}}return c[c.length-1][1];}
function validAt(s,l){if(s.rar==='L'||s.rar==='M'||s.rar==='s')return false;if(s.prevo!=null&&SPECIES[s.prevo].evo&&SPECIES[s.prevo].evo.lvl>l)return false;if(s.evo&&s.evo.lvl<=l-3)return false;if(s.stages===1&&s.bst>440&&l<22)return false;return true;}
function pickTeam(types,lvl,n,seed,opt={}){
  const R=mulberry32(hashStr(seed));let pool=SPECIES.filter(s=>validAt(s,lvl)&&(!types||s.types.some(t=>types.includes(t)))&&(opt.rare||s.rar!=='r')&&(!opt.filter||opt.filter(s)));
  if(pool.length<n)pool=SPECIES.filter(s=>validAt(s,lvl)&&s.rar!=='r');
  const team=[];const used=new Set();
  for(let i=0;i<n;i++){let s=null;for(let t=0;t<30;t++){const c=pool[Math.floor(R()*pool.length)];if(!used.has(c.fam)||t>20){s=c;break;}}used.add(s.fam);
    const l=Math.max(2,lvl-(n-1-i)*(opt.spread??1)+(i===n-1?(opt.ace||0):0));team.push([s.name,l]);}
  return team;
}
const TCLASS={YOUNGSTER:['Normal','Bug','Flying'],LASS:['Normal','Grass','Psychic'],'BUG CATCHER':['Bug'],HIKER:['Rock','Ground'],FISHER:['Water'],SWIMMER:['Water'],'BIRD KEEPER':['Flying'],PSYCHIC:['Psychic'],BLACKBELT:['Fighting'],
  BEAUTY:['Grass','Normal','Fairy'],'ACE TRAINER':null,SCIENTIST:['Electric','Steel','Poison'],MYSTIC:['Ghost','Psychic'],SKIER:['Ice'],RANGER:['Grass','Bug','Ground'],SAILOR:['Water','Fighting'],BIKER:['Poison','Dark'],'DRAGON TAMER':['Dragon'],KINDLER:['Fire'],'CAMPER':['Ground','Normal','Fire']};
const TC_LOOK={YOUNGSTER:'youngster',LASS:'lass','BUG CATCHER':'bug',HIKER:'hiker',FISHER:'fisher',SWIMMER:'swimmer','BIRD KEEPER':'youngster',PSYCHIC:'mystic',BLACKBELT:'hiker',BEAUTY:'lass','ACE TRAINER':'aide',SCIENTIST:'bb_sci',MYSTIC:'mystic',SKIER:'swimmer',RANGER:'bug',SAILOR:'fisher',BIKER:'bb_merc','DRAGON TAMER':'hiker',KINDLER:'youngster',CAMPER:'youngster'};
const NAMES=['Ari','Bo','Cal','Dee','Eli','Fay','Gil','Hana','Ivo','Jen','Kit','Lux','Mo','Nell','Oz','Pia','Quinn','Rae','Sol','Tam','Uma','Val','Wes','Xia','Yuri','Zed','Bea','Cory','Dina','Emmett','Flo','Gus','Hux','Ines','Jory','Kai','Lyle','Mira','Nico','Opal','Pax','Rhea','Sid','Tess','Ulf','Vera','Wynn','Yara'];
const INTROS=['Our eyes met! That means we battle!','I\'ve been training all day. Let\'s go!','You look strong. Prove it!','Hey! Wanna see my Wyldkin?','Don\'t underestimate me!','Ready or not, here I come!','A trainer! Finally, a challenge!','Let\'s make this quick!'];
const LOSES=['Aww, I lost!','You\'re really good!','I need more training...','No way!','That was close!','Well played.'];
const AFTERS=['I\'ll train harder for next time.','Your Wyldkin seem to really trust you.','The road ahead gets tougher.','Have you healed recently? You should.','I wonder how strong the gym leader is...','Battling is the best way to learn.'];
function genTrainer(mapId,i,region,lvl,clsList){
  const R=mulberry32(hashStr(mapId+i));const cls=clsList[Math.floor(R()*clsList.length)];const types=TCLASS[cls];
  const n=lvl<10?1+Math.floor(R()*2):lvl<25?2+Math.floor(R()*2):2+Math.floor(R()*3);
  const party=pickTeam(types,lvl,n,mapId+'t'+i);
  return{look:LOOK[TC_LOOK[cls]]||LOOK.youngster,tr:T(NAMES[Math.floor(R()*NAMES.length)],cls,party,cls==='ACE TRAINER'?60:cls==='SCIENTIST'||cls==='BIKER'?40:20,INTROS[Math.floor(R()*INTROS.length)],LOSES[Math.floor(R()*LOSES.length)],AFTERS[Math.floor(R()*AFTERS.length)])};
}
const ITEM_POOL=[['tonic',0],['orb',0],['supertonic',.2],['cureall',.2],['greatorb',.3],['repel',.25],['revive',.45],['hypertonic',.55],['ultraorb',.6],['fulltonic',.8],['maxrepel',.6]];
function itemFor(prog,R){const ok=ITEM_POOL.filter(([k,p])=>p<=prog+.05);return ok[Math.floor(R()*ok.length)][0];}
function shopStock(region,badges){const s=['orb','tonic','cureall','repel'];if(badges>=1)s.push('greatorb','supertonic');if(badges>=3)s.push('revive');if(badges>=4)s.push('hypertonic','maxrepel');if(badges>=5)s.push('ultraorb');if(badges>=6)s.push('fulltonic');return s;}
function regionBadges(r){return(G.badges||[]).filter(b=>BADGE_REGION[b]===r).length;}
const BADGE_REGION={Shale:0,Ripple:0};

// ---------- GYMS ----------
const LEADERS={};

// Each generated gym leader's own voice: [intro, lose, after]. {B} becomes the badge name.
const LEADER_LINES={
 Juno:['Lumenfield never goes dark, and neither do my Electric Wyldkin. Ready for a shock?','Bzzt... okay, you short-circuited me. The {B} Badge is yours.','The {B} Badge! North on Route 4 is Mossgrove. Fern\'s Grass types drink up Water moves, so plan ahead.'],
 Fern:['Shh. Listen to the old trees. My Grass Wyldkin have grown here for a hundred years. Let\'s see if you have roots.','You weathered the storm. Take the {B} Badge, and walk gently through my forest.','Seeds take time. So do trainers. You\'re growing faster than most.'],
 Morrow:['Vireton breathes fumes and grit, and so do I. My Poison Wyldkin don\'t play fair. Neither does the world.','Tch. Clean win. I hate that. The {B} Badge is yours.','Keep an eye on that ByteBound Data Center here in town. They\'ve been venting things I don\'t like.'],
 Celeste:['I saw you coming three days ago. I even saw how this battle ends... but I\'d still like to watch it.','Hm. The vision was blurry on this part. The {B} Badge belongs to you.','The road to Emberfall is hot and bright. I see a lot of fire in your future. Pack Water types.'],
 Ignatius:['Emberfall was built on a volcano, and my temper was too! Bring the heat or get burned!','HA! You put out my fire! Take the {B} Badge and wear it proudly!','Saltmarsh is next, and Dunn\'s Ground types laugh at Electric moves. Don\'t say I didn\'t warn you!'],
 Dunn:['Out here, the ground decides who stands and who falls. My Ground Wyldkin have never lost their footing. Let\'s dig in.','The earth shifted under me. That\'s a first. The {B} Badge is yours.','Eight badges. Victory Cave is north. Past it, the League. Don\'t look back.'],
 Skye:['Welcome to Palmvale! My Flying Wyldkin ride the sea breeze. Try to keep your feet on the ground!','Whoa! You knocked me right out of the sky. The {B} Badge is yours, fresh off the boat and already flying.','Starting over in a new region takes guts. You\'ve got them. Tidecrest is north, past Route 22.'],
 Nettle:['Bugs outnumber every trainer in Coralmere a million to one. My Bug Wyldkin work as a swarm. Hope you brought Fire.','You squashed the whole hive. Respect. The {B} Badge is yours.','Sunbask is north. Marla\'s team looks plain, but plain doesn\'t mean weak.'],
 Marla:['Sunbask is all beaches and ice cream, and my Normal Wyldkin are just as easygoing. Until they aren\'t.','Well, aren\'t you a ray of sunshine. Here\'s the {B} Badge, sweetie.','Normal types don\'t have fancy weaknesses. Neither do good trainers. Keep it simple out there.'],
 Morwen:['The reef glows after dark because of the ones who never left. My Ghost Wyldkin remember every trainer who lost here.','You\'re still warm. Lucky you. Take the {B} Badge and go before the lights fade.','Normal and Fighting moves pass right through my team. You learned that the hard way, didn\'t you?'],
 Kato:['I trained in the waterfall behind this gym for twelve years. My Fighting Wyldkin don\'t know the word "quit." Bow, then fight!','A clean strike. I am honored. The {B} Badge is yours.','Strength without discipline breaks. Remember that when ByteBound tests you.'],
 Jas:['Ironreef forges the strongest hulls in the world. My Steel Wyldkin were hammered out the same way. Let\'s see you dent them.','Cracked my armor clean through. Fine work. The {B} Badge is yours.','Fire and Ground melt and crumble steel. Fighting dents it too. Write that down.'],
 Ivo:['Glacier Bay is cold enough to freeze a heartbeat. My Ice Wyldkin keep perfectly still... right up until they strike.','You thawed me out. The {B} Badge is yours, and it\'s colder than it looks.','Dragonspire is the last gym in Coralmere. Ryuna\'s dragons hate the cold. Remember that.'],
 Ryuna:['The dragons of Dragonspire choose their trainers, not the other way around. Mine chose me. Let\'s see if they respect you.','My dragons... are bowing to you. Then so will I. Take the {B} Badge.','Victory Isle is beyond the spire. The Coralmere League waits for you there.'],
 Halvard:['Frostfell is hard rock under hard snow, and so are we. A fresh start, eh? My Rock Wyldkin will test what you\'re made of.','Ha! You split the stone. Good. The {B} Badge is yours.','Up here the cold tests everyone. Stay warm, keep moving, and check in at every Rest Center.'],
 Sigrun:['The hot springs keep us strong all winter. My Fighting Wyldkin train in steam and snow. Show me your guard!','Ooh, that one stung! The {B} Badge is yours. Go soak your team in the springs, they earned it.','Voltwick is north. Bring a Ground type. Trust me.'],
 Edda:['Voltwick runs on the storm. Every light in town is wired to my Electric Wyldkin. Brace yourself!','Power outage! You beat me fair. The {B} Badge is yours.','The Deep Mine under town has gone quiet since ByteBound moved in. Something\'s wrong down there.'],
 Brann:['Cindervale\'s forges never cool. My Fire Wyldkin were born in the embers below the mountain. Come close and feel the heat.','You smothered my flames. Few can. The {B} Badge is yours.','The ice past Route 35 will try to put you out. Don\'t let it.'],
 Yrsa:['Frostmere\'s lake hasn\'t thawed in a hundred years. My Ice Wyldkin are just as patient. Shall we begin?','You cracked the ice. How lovely. The {B} Badge is yours.','Skyreach is north. The air up there is thin, and Aster\'s Flying types love it.'],
 Aster:['Skyreach touches the clouds. My Flying Wyldkin were born up here, above the storms. Look up!','Brought down to earth. Nicely done. The {B} Badge is yours.','From up here you can see the Polar Vault\'s lights. Whatever ByteBound is doing, it\'s getting bigger.'],
 Liv:['Mindhollow is very quiet. That\'s so we can hear what people are really thinking. You\'re nervous. That\'s fine.','You stopped thinking and just battled. That\'s why you won. The {B} Badge is yours.','One gym left. Tidegate. Njord is the strongest leader in Frostfell. Clear your mind before you go.'],
 Njord:['The tide rises for no one, trainer. I am the last gym of Frostfell, and my Water Wyldkin have sunk every challenger this season.','The tide... turned. The {B} Badge is yours, and with it, the road to the Frostfell League.','Victory Peak is past the town. And beyond it... whatever ByteBound has waiting. Go.'],
};
function L(map,region,type,name,badge,lvl,n,look,intro){
  BADGE_REGION[badge]=region;
  LEADERS[map]={id:'leader_'+map,name,type,badge,look,party:pickTeam([type],lvl,n,'L'+name,{ace:2}),region,lvl,
    intro:intro||(LEADER_LINES[name]?LEADER_LINES[name][0]:`I'm ${name}, ${MAPS[map]?MAPS[map].name:''} Gym's leader. My ${type} Wyldkin are ready. Show me what you've got!`),
    lose:LEADER_LINES[name]?LEADER_LINES[name][1].replace('{B}',badge):`You beat me fair and square. The ${badge} Badge is yours.`,after:LEADER_LINES[name]?LEADER_LINES[name][2].replace('{B}',badge):`With the ${badge} Badge, you\'re one step closer to the ${REGIONS[region]} League.`};
}
// ---------- NODES: ALDERA ----------
function defineAldera(){
  const r=0;const route=(id,name,w,h,prog,o)=>N(Object.assign({id,name,kind:'route',w,h,region:r,prog,theme:'aldera',grass:6,trees:4,flowers:4,trainers:3,items:2,biome:'meadow',tcls:['YOUNGSTER','LASS','BUG CATCHER','HIKER','CAMPER']},o||{}));
  const town=(id,name,prog,bld,o)=>N(Object.assign({id,name,kind:'town',w:30,h:22,region:r,prog,theme:'aldera',bld,flowers:8},o||{}));
  const cave=(id,name,prog,o)=>N(Object.assign({id,name,kind:'cave',w:30,h:20,region:r,prog,trainers:2,items:2,biome:'cave',tcls:['HIKER','SCIENTIST','PSYCHIC','BLACKBELT']},o||{}));
  route('route3','Route 3',34,14,.27,{water:1});
  town('lumenfield','Lumenfield',.31,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'},{kind:'house'}],{blurb:'City of a thousand lamps.'});
  route('route4','Route 4',16,34,.36,{water:4,reeds:1,grass:4,biome:'river',tcls:['FISHER','SWIMMER','LASS','YOUNGSTER']});
  town('mossgrove','Mossgrove',.4,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'},{kind:'house'}],{theme:'forest',blurb:'A village under the old trees.'});
  route('route5','Route 5',32,16,.45,{theme:'forest',grass:9,trees:8,biome:'forest',tcls:['BUG CATCHER','RANGER','LASS','MYSTIC']});
  cave('hollowmere','Hollowmere Cave',.5,{rooms:6,water:1});
  town('vireton','Vireton',.55,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'bb',id:'datacenter',name:'ByteBound Data Center'},{kind:'house'}],{w:32,blurb:'Home of ByteBound\'s Aldera Data Center.',biome:'urban'});
  route('route6','Route 6',32,14,.6,{tcls:['ACE TRAINER','PSYCHIC','BIKER','CAMPER'],biome:'meadow'});
  town('seraph','Seraph Heights',.64,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'},{kind:'house'}],{blurb:'The town that touches the clouds.'});
  route('route7','Route 7',18,34,.7,{rocks:10,grass:5,trees:3,biome:'mountain',tcls:['HIKER','BLACKBELT','BIRD KEEPER','ACE TRAINER']});
  cave('stormcrest','Stormcrest Peak',.74,{w:20,h:14,rooms:3,trainers:0,legend:['Zephyrion',50]});
  town('emberfall','Emberfall',.76,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'museum'},{kind:'house'}],{theme:'volcano',biome:'volcano',blurb:'Built on warm volcanic stone.'});
  cave('cindercrater','Cinder Crater',.8,{w:22,h:16,rooms:3,trainers:0,biome:'volcano',legend:['Pyraxis',50]});
  route('route8','Route 8',34,14,.82,{theme:'coral',water:5,grass:4,biome:'beach',tcls:['SWIMMER','FISHER','SAILOR','BEAUTY']});
  cave('frostveil','Frostveil Grotto',.84,{w:22,h:16,rooms:3,water:2,trainers:0,biome:'snow',legend:['Glaciaris',50]});
  town('saltmarsh','Saltmarsh Harbor',.86,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'},{kind:'bb',id:'sealedlab',name:'Abandoned Lab'}],{theme:'coral',w:32,blurb:'Aldera\'s gateway to the sea.',port:1});
  route('route9','Route 9',30,14,.9,{trainers:4,tcls:['ACE TRAINER','BLACKBELT','BEAUTY','PSYCHIC']});
  cave('victory1','Victory Cave',.94,{w:34,h:22,rooms:7,trainers:4,items:3,tcls:['ACE TRAINER','DRAGON TAMER','BLACKBELT']});
  town('plateau','Aldera Plateau',.98,[{kind:'rest'},{kind:'shop'},{kind:'league'}],{w:30,h:22,blurb:'The Aldera League awaits.'});
  cave('ruins','Ancient Ruins',.99,{w:22,h:16,rooms:3,trainers:0,legend:['Primora',60],post:0});
  link('ferrowick','e','route3','edge',{fixA:9});link('route3','e','lumenfield');link('lumenfield','n','route4');link('route4','n','mossgrove');link('mossgrove','e','route5');
  link('route5','e','hollowmere','cave');link('hollowmere','e','vireton','cave');link('vireton','n','route6');link('route6','e','seraph');link('route6','n','ruins','cave');
  link('seraph','n','route7');link('route7','w','stormcrest','cave');link('route7','n','emberfall');link('emberfall','n','cindercrater','cave');link('emberfall','e','route8');
  link('route8','s','frostveil','cave');link('route8','e','saltmarsh');link('saltmarsh','n','route9');link('route9','n','victory1','cave');link('victory1','n','plateau','cave');
}
function defineCoralmere(){
  const r=1;const route=(id,name,w,h,prog,o)=>N(Object.assign({id,name,kind:'route',w,h,region:r,prog,theme:'coral',grass:6,trees:3,flowers:2,water:2,trainers:3,items:2,biome:'beach',tcls:['SWIMMER','FISHER','SAILOR','BEAUTY','YOUNGSTER']},o||{}));
  const town=(id,name,prog,bld,o)=>N(Object.assign({id,name,kind:'town',w:30,h:22,region:r,prog,theme:'coral',bld,flowers:4},o||{}));
  const cave=(id,name,prog,o)=>N(Object.assign({id,name,kind:'cave',w:30,h:20,region:r,prog,trainers:2,items:2,biome:'cave',tcls:['HIKER','BIKER','MYSTIC','SAILOR']},o||{}));
  const jr={theme:'jungle',biome:'jungle',water:0,trees:7,grass:9,tcls:['BUG CATCHER','RANGER','BLACKBELT','LASS']};
  town('coralport','Coralport',0,[{kind:'lab'},{kind:'rest'},{kind:'shop'},{kind:'house'},{kind:'house'}],{port:1,blurb:'Where the reef meets the road.'});
  route('route21','Route 21',34,14,.05,{trainers:2});
  town('palmvale','Palmvale',.1,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}]);
  route('route22','Route 22',30,16,.16,jr);
  town('tidecrest','Tidecrest',.22,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}],{theme:'jungle'});
  route('route23','Route 23',16,32,.28,{water:4,reeds:1,biome:'river'});
  town('sunbask','Sunbask',.34,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'},{kind:'house'}]);
  route('route24','Route 24',30,16,.4,jr);
  cave('reefcave','Reef Cave',.44,{water:3,biome:'cave'});
  town('duskreef','Duskreef',.48,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}]);
  route('route25','Route 25',34,16,.53,{bld:[{kind:'bb',id:'cablestation',name:'Undertow Cable Station'}],tcls:['SAILOR','BIKER','SWIMMER','SCIENTIST']});
  town('brinebrook','Brinebrook',.58,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}],{theme:'jungle'});
  route('route26','Route 26',32,16,.64,{theme:'volcano',biome:'volcano',water:0,rocks:8,tcls:['KINDLER','HIKER','BLACKBELT','CAMPER']});
  cave('embercrater','Ember Crater',.66,{w:22,h:16,rooms:3,trainers:0,biome:'volcano',legend:['Embermane',55],post:1});
  town('ironreef','Ironreef',.7,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'bb',id:'deepvault',name:'Undertow Deep Vault'},{kind:'house'}],{w:32,biome:'urban'});
  route('route27','Route 27',34,14,.75,{trainers:4,tcls:['ACE TRAINER','SWIMMER','BIRD KEEPER','SAILOR']});
  cave('thunderplateau','Thunder Plateau',.77,{w:22,h:16,rooms:3,trainers:0,legend:['Stormmane',55],post:1});
  town('glacierbay','Glacier Bay',.8,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}],{theme:'frost'});
  route('route28','Route 28',18,32,.85,{theme:'frost',biome:'mountain',water:0,rocks:6,tcls:['SKIER','HIKER','ACE TRAINER']});
  cave('springgrotto','Spring Grotto',.86,{w:22,h:16,rooms:3,water:3,trainers:0,legend:['Rainmane',55],post:1});
  town('dragonspire','Dragonspire',.9,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}],{theme:'aldera'});
  cave('victoryisle','Victory Isle',.95,{w:34,h:22,rooms:7,trainers:4,items:3,tcls:['ACE TRAINER','DRAGON TAMER','PSYCHIC']});
  town('coralleague','Coralmere League',.98,[{kind:'rest'},{kind:'shop'},{kind:'league'}],{w:30,h:22});
  cave('whirlisles','Whirl Isles',.99,{w:24,h:18,water:4,rooms:4,trainers:0,legend:['Leviamar',65],post:1});
  cave('skytower','Sky Tower',.99,{w:20,h:16,rooms:3,trainers:0,legend:['Solaurex',65],post:1});
  cave('shrine','Forest Shrine',.99,{w:20,h:14,rooms:2,trainers:0,biome:'forest',legend:['Timesprout',60],post:1});
  link('coralport','e','route21');link('route21','e','palmvale');link('palmvale','n','route22');link('route22','e','tidecrest');link('tidecrest','n','route23');link('route23','n','sunbask');
  link('sunbask','e','route24');link('route24','e','reefcave','cave');link('reefcave','e','duskreef','cave');link('duskreef','e','route25');link('route25','e','brinebrook');
  link('brinebrook','n','route26');link('route26','w','embercrater','cave');link('route26','n','ironreef');link('ironreef','e','route27');link('route27','s','thunderplateau','cave');
  link('route27','e','glacierbay');link('glacierbay','n','route28');link('route28','w','springgrotto','cave');link('route28','n','dragonspire');link('dragonspire','n','victoryisle','cave');link('victoryisle','n','coralleague','cave');
  link('route21','s','whirlisles','cave');link('palmvale','e','skytower','cave');link('route22','n','shrine','cave');
}
function defineFrostfell(){
  const r=2;const route=(id,name,w,h,prog,o)=>N(Object.assign({id,name,kind:'route',w,h,region:r,prog,theme:'frost',grass:7,trees:5,rocks:2,trainers:3,items:2,biome:'snow',tcls:['SKIER','HIKER','LASS','YOUNGSTER','RANGER']},o||{}));
  const town=(id,name,prog,bld,o)=>N(Object.assign({id,name,kind:'town',w:30,h:22,region:r,prog,theme:'frost',bld},o||{}));
  const cave=(id,name,prog,o)=>N(Object.assign({id,name,kind:'cave',w:30,h:20,region:r,prog,trainers:2,items:2,biome:'cave',tcls:['HIKER','SCIENTIST','MYSTIC','BLACKBELT']},o||{}));
  town('frostharbor','Frostharbor',0,[{kind:'lab'},{kind:'rest'},{kind:'shop'},{kind:'house'}],{port:1,blurb:'The ice-locked port of the north.'});
  route('route31','Route 31',34,14,.05,{trainers:2});
  town('pinecrest','Pinecrest',.1,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}]);
  route('route32','Route 32',30,16,.16,{trees:9,biome:'forest'});
  town('hotspring','Hotspring Vale',.22,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}],{water:2});
  route('route33','Route 33',16,32,.28,{water:2,biome:'snow'});
  town('voltwick','Voltwick',.34,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}],{biome:'urban'});
  cave('deepmine','Deep Mine',.38,{rooms:6,trainers:3,tcls:['SCIENTIST','HIKER','BIKER']});
  route('route34','Route 34',32,14,.42,{});
  town('cindervale','Cindervale',.48,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}],{theme:'volcano',biome:'volcano'});
  cave('cinderdepths','Cinder Depths',.99,{w:22,h:16,rooms:3,trainers:0,biome:'volcano',legend:['Terravast',70],post:2});
  route('route35','Route 35',34,14,.54,{tcls:['SKIER','ACE TRAINER','MYSTIC']});
  cave('auroralake','Aurora Lake',.56,{w:22,h:16,rooms:3,water:2,trainers:0,legend:['Aurawing',55],post:2});
  town('frostmere','Frostmere',.6,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}],{water:2});
  route('route36','Route 36',18,32,.66,{rocks:8,biome:'mountain',tcls:['HIKER','BLACKBELT','DRAGON TAMER']});
  cave('graniteruins','Granite Ruins',.68,{w:20,h:14,rooms:3,trainers:0,legend:['Granitus',60],post:2});
  town('skyreach','Skyreach',.72,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'bb',id:'observatory',name:'Aurora Observatory'},{kind:'house'}],{w:32});
  route('route37','Route 37',34,14,.78,{tcls:['BIRD KEEPER','PSYCHIC','ACE TRAINER']});
  cave('iceruins','Ice Ruins',.8,{w:20,h:14,rooms:3,trainers:0,legend:['Frostus',60],post:2});
  cave('skyridge','Sky Ridge',.8,{w:20,h:14,rooms:3,trainers:0,legend:['Azurewing',55],post:2});
  town('mindhollow','Mindhollow',.82,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'house'}]);
  route('route38','Route 38',34,14,.86,{water:5,biome:'beach',tcls:['SWIMMER','FISHER','SAILOR','SKIER']});
  cave('steelruins','Steel Ruins',.88,{w:20,h:14,rooms:3,trainers:0,legend:['Ferrus',60],post:2});
  cave('trench','Abyssal Trench',.99,{w:24,h:18,rooms:4,water:4,trainers:0,legend:['Leviathos',70],post:2});
  town('tidegate','Tidegate',.9,[{kind:'rest'},{kind:'shop'},{kind:'gym'},{kind:'bb',id:'polarvault',name:'ByteBound Polar Vault'},{kind:'house'}],{w:32,water:1});
  cave('victorypeak','Victory Peak',.95,{w:34,h:22,rooms:7,trainers:4,items:3,tcls:['ACE TRAINER','DRAGON TAMER','SKIER']});
  town('frostleague','Frostfell League',.98,[{kind:'rest'},{kind:'shop'},{kind:'league'}],{w:30,h:22});
  cave('skypillar','Sky Pillar',.99,{w:20,h:16,rooms:3,trainers:0,legend:['Abyssion',70],post:2});
  cave('northcrown','North Crown',.99,{w:22,h:16,rooms:3,trainers:0,legend:['Borealux',65],post:2});
  cave('starfall','Starfall Hill',.99,{w:20,h:14,rooms:2,trainers:0,legend:['Wishstar',60],post:2});
  link('frostharbor','e','route31');link('route31','e','pinecrest');link('pinecrest','n','route32');link('route32','e','hotspring');link('hotspring','n','route33');link('route33','n','voltwick');
  link('voltwick','e','deepmine','cave');link('deepmine','e','route34','cave');link('route34','e','cindervale');link('cindervale','n','cinderdepths','cave');link('cindervale','e','route35');
  link('route35','n','auroralake','cave');link('route35','e','frostmere');link('frostmere','n','route36');link('route36','w','graniteruins','cave');link('route36','n','skyreach');link('skyreach','e','route37');
  link('route37','n','iceruins','cave');link('route37','s','skyridge','cave');link('route37','e','mindhollow');link('mindhollow','n','route38');link('route38','e','steelruins','cave');link('route38','s','trench','cave');
  link('route38','n','tidegate');link('tidegate','n','victorypeak','cave');link('victorypeak','n','frostleague','cave');link('frostleague','e','skypillar','cave');link('route31','s','starfall','cave');link('route34','n','northcrown','cave');
}
const GYM_DEF=[
 ['lumenfield',0,'Electric','Juno','Spark',26,4,{hair:'#f0d040',shirt:'#3858a0',pants:'#202838'}],['mossgrove',0,'Grass','Fern','Leaf',30,4,{hair:'#3a8040',shirt:'#80c060',pants:'#5a4020',dress:1}],
 ['vireton',0,'Poison','Morrow','Toxin',34,4,{hair:'#6a3a80',shirt:'#402850',pants:'#2a2030'}],['seraph',0,'Psychic','Celeste','Mind',38,5,{hair:'#f0f0ff',shirt:'#c060a0',pants:'#c060a0',dress:1}],
 ['emberfall',0,'Fire','Ignatius','Flame',42,5,{hair:'#e04020',shirt:'#f08030',pants:'#603020'}],['saltmarsh',0,'Ground','Dunn','Quake',46,5,{hair:'#806040',shirt:'#c0a060',pants:'#604830',cap:'#806040'}],
 ['palmvale',1,'Flying','Skye','Gale',11,3,{hair:'#80c0f0',shirt:'#f0f0ff',pants:'#4080c0'}],['tidecrest',1,'Bug','Nettle','Hive',18,3,{hair:'#406020',shirt:'#a0c030',pants:'#405020',cap:'#a0c030'}],
 ['sunbask',1,'Normal','Marla','Sun',23,4,{hair:'#f0a040',shirt:'#f0e080',pants:'#f0e080',dress:1}],['duskreef',1,'Ghost','Morwen','Wisp',28,4,{hair:'#302040',shirt:'#5a3a80',pants:'#5a3a80',dress:1}],
 ['brinebrook',1,'Fighting','Kato','Fist',33,4,{hair:'#202020',shirt:'#f0f0f0',pants:'#202020'}],['ironreef',1,'Steel','Jas','Iron',38,5,{hair:'#a0a8b8',shirt:'#5a6878',pants:'#303840'}],
 ['glacierbay',1,'Ice','Ivo','Frost',43,5,{hair:'#e0f0ff',shirt:'#80c0e0',pants:'#405870'}],['dragonspire',1,'Dragon','Ryuna','Wyrm',48,5,{hair:'#3020a0',shirt:'#6040c0',pants:'#202040',dress:1}],
 ['pinecrest',2,'Rock','Halvard','Stone',11,3,{hair:'#806040',shirt:'#a08860',pants:'#504030'}],['hotspring',2,'Fighting','Sigrun','Grit',20,3,{hair:'#e0b040',shirt:'#c04040',pants:'#402020'}],
 ['voltwick',2,'Electric','Edda','Volt',26,4,{hair:'#f0f060',shirt:'#3050a0',pants:'#202838'}],['cindervale',2,'Fire','Brann','Ember',32,4,{hair:'#c03020',shirt:'#603020',pants:'#302018'}],
 ['frostmere',2,'Ice','Yrsa','Rime',38,5,{hair:'#ffffff',shirt:'#a0d0f0',pants:'#a0d0f0',dress:1}],['skyreach',2,'Flying','Aster','Sky',44,5,{hair:'#406090',shirt:'#e0e8f0',pants:'#405070'}],
 ['mindhollow',2,'Psychic','Liv','Aura',49,5,{hair:'#a050c0',shirt:'#e080c0',pants:'#e080c0',dress:1}],['tidegate',2,'Water','Njord','Tide',54,6,{hair:'#2050a0',shirt:'#40a0d0',pants:'#204060'}]];
const ELITE_DEF=[
 [['Freya','Ice',48],['Gorr','Fighting',49],['Lenore','Ghost',50],['Draven','Dragon',52]],
 [['Nyx','Dark',51],['Vesper','Poison',52],['Bram','Steel',53],['Sage','Psychic',55]],
 [['Morrigan','Ghost',57],['Hild','Ice',58],['Ragna','Dark',59],['Dagny','Dragon',61]]];
const CHAMP_DEF=[{name:'Rowan',lvl:55,look:'rival'},{name:'Isla',lvl:58,look:{hair:'#20a0c0',shirt:'#f0f0f0',pants:'#2070b0',dress:1}},{name:'Aurel',lvl:65,look:{hair:'#e0e0f0',shirt:'#405878',pants:'#202838',coat:'#e8f0ff'}}];
