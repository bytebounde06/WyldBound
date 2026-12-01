// =====================================================================
//  Easter-egg characters: Static, Bunny (BunnyRX) and Smashed (SmashedAtom)
//  - Their homes sit at the edges of Hearthollow whether or not the names are used.
//  - If nobody takes their name, they're out on their own adventures: find them in other towns.
//  - Each has an enemy type: Bunny hates doctors, Smashed distrusts police/military, Static distrusts IT/admins/researchers.
// =====================================================================
const DOC_RX=[/doctor|medic|surgeon|physician|nurse|dentist|clinic/i,/(^|[\s._-])(md|dr|doc)($|[\s._-])/i,/^(Dr|Doc|DR|DOC|MD)[A-Z0-9._ -]/,/[a-z0-9](MD|DR)$/,/^(dr|doc|md)$/i];
const COP_RX=[/police|cop($|[^p])|officer|sheriff|deputy|trooper|sarge|sergeant|soldier|army|marine|military|captain|colonel|general|lieutenant|guard|security|agent|swat|commander|cadet|corporal|admiral|navy|warden|marshal|detective|constable|mercenar|merc$|ranger|militia|^fbi$|^cia$/i,/(^|[\s._-])(sgt|lt|cpl|pvt|cmdr|capt|col)($|[\s._-])/i];
const IT_RX=[/admin|sysop|sudo|engineer|research|scientist|programmer|coder|developer|hacker|helpdesk|analyst|devops|techie|netops|^tech|^root$|^dev$/i,/(^|[^A-Za-z])IT([^A-Za-z]|$)|^IT[A-Z]|[a-z]IT$/];
const rxAny=(arr,n)=>typeof n==='string'&&arr.some(r=>r.test(n.trim()));
// Does this egg character hate the player because of the player's name?
function eggHates(kind){const n=G&&G.name;return kind==='bunny'?rxAny(DOC_RX,n):kind==='smashed'?rxAny(COP_RX,n):kind==='static'?rxAny(IT_RX,n):false;}
function eggKind(n){return isStatic(n)?'static':isBunny(n)?'bunny':isSmashed(n)?'smashed':null;}
// Who has this egg name? 'you', 'riv', 'pal' or null (nobody: the character is out in the world)
function eggHolder(kind){if(!G)return null;const f=FR();if(eggKind(G.name)===kind)return'you';if(eggKind(f.riv.name)===kind)return'riv';if(eggKind(f.pal.name)===kind)return'pal';return null;}
function allThreeEggs(){return['static','bunny','smashed'].every(k=>eggHolder(k));}
const EGG_NAME={static:'Static',bunny:'Bunny',smashed:'Smashed'};
function eggDisplay(kind){const h=eggHolder(kind),f=FR();return h==='you'?G.name:h==='riv'?f.riv.name:h==='pal'?f.pal.name:EGG_NAME[kind];}
// Enemy classes each one does extra damage against (as a helper)
function eggVsBonus(kind,tr){const t=((tr&&tr.cls)||'')+' '+((tr&&tr.name)||'');
  if(kind==='bunny')return /SCIENTIST|DOCTOR|DR\.|MEDIC/i.test(t);
  if(kind==='smashed')return /SECURITY|SERGEANT|MERC|COMMANDER|CAPTAIN|ENFORCER|CHIEF|LT\./i.test(t);
  if(kind==='static')return /SCIENTIST|RESEARCH|DIRECTOR|ADMIN|TECH|ENGINEER/i.test(t);return false;}
function hateLine(kind,name){return kind==='bunny'?`${name} recoils like you're holding a needle. "A doctor. Of course. Stay. Away. From. Me."`:
  kind==='smashed'?`${name}'s ears flatten. "Badge-types. Figures. I don't trust people like you, and I'm not gonna pretend I do."`:
  `${name}'s screen fills with red text. "SYSADMIN DETECTED. ...You people kept me in a box. I remember."`;}
function hateArrive(kind,name){return kind==='bunny'?`${name} shows up at the edge of the fight, arms crossed, glaring at you. She won't lift a finger for a doctor.`:
  kind==='smashed'?`${name} leans against the wall, watching. "I'm here because ByteBound's worse than you. Barely. Don't expect help."`:
  `${name} flickers into view nearby, screen dark except for a single E06. He's watching. He's not helping.`;}
// ---------- Bunny's taste: cute or creepy ----------
const CUTE_RX=/bun|pup|kit|cub|let$|puff|fluff|fuzz|bit$|pip|tot|bean|mochi|paw|purr|nib|sprout|bud|fawn|chick|mew|ling$|pom|tuft|nibble|cotton|plush|nuzz|squee|wiggle/i;
const CREEPY_RX=/shade|skull|bone|grim|gloom|hex|wraith|creep|haunt|crypt|rot|spook|fang|hollow|doll|puppet|eye|maw|mire|tomb|leech|spider|widow|grave|ghoul|phantom|specter|spectre|night|dread/i;
function cuteOrCreepy(s){return CUTE_RX.test(s.name)||CREEPY_RX.test(s.name)||s.types.some(t=>['Ghost','Dark','Poison','Fairy'].includes(t));}
function bunnyParty(party){if(party.length<2)return party;const out=party.map(p=>p.slice());
  out.forEach((p,i)=>{if(i===out.length-1)return;const sp=SPECIES[SP_BY[p[0]].id];if(cuteOrCreepy(sp))return;const t=pickTeam(null,p[1],1,'bunny'+i+p[0],{filter:cuteOrCreepy});out[i]=[t[0][0],p[1]];});return out;}
// ---------- Static's partner comes out of a computer ----------
// ---------- each of them starts with a partner that fits their story (a different one in each region) ----------
const EGG_PARTNERS={static:['Pixelon','Boltnut','Steelorb'],bunny:['Batling','Bubbun','Puppetshade'],smashed:['Cinderpup','Duskit','Ashkit']};
function eggPartnerId(kind,r){return SP_BY[EGG_PARTNERS[kind][r||0]].id;}
function staticPartnerId(r){return eggPartnerId('static',r);}
async function eggGetsPartner(kind,r,who){const n=who==='you'?G.name:who,sp=EGG_PARTNERS[kind][r||0];
  if(kind==='static'){glitchNow(30);
    await say(['The lab PC sparks. ERROR E06. Something made of pixels climbs out of the screen!','The lab PC sparks. ERROR E06. A little gear-bodied Wyldkin clanks out of the server cabinet beside it!','The lab PC sparks. ERROR E06. A floating steel orb drifts out of the monitor, humming like a cooling fan!'][r||0],{style:'dark'});
    await say(`${n}: ...Hey there. You came out of the machine for me, huh? ${sp} it is.`);return;}
  if(kind==='bunny'){
    await say(['A tiny Batling flutters out of the air vent and lands right on top of '+n+'\'s head.','A Bubbun splashes out of the lab aquarium straight into '+n+'\'s arms. '+n+' shrieks at the water... then hugs it anyway.','A Puppetshade drifts out of the professor\'s storage closet, button eyes glowing, and curls up in '+n+'\'s lap.'][r||0]);
    await say(`${n}: Oh! Hi, sweetie! Look at you, you're perfect. Mama's got you now. ${sp}, okay?`);return;}
  await say(['A Cinderpup bounds in through the open door, tail blazing, and skids to a stop at '+n+'\'s feet.','A Duskit slinks out of the shadows by the bookshelf, flames flickering on its tail, and sits beside '+n+' like it was always there.','An Ashkit trots in from the snow, steaming, and plops itself down on '+n+'\'s boots.'][r||0]);
  await say(`${n}: ...Huh. You picked me? Fine. ${sp}. You're with me now. Don't make it weird.`);}
async function staticGetsPartner(who,r){return eggGetsPartner('static',r,who);}
// ---------- edge-of-town houses ----------
const EGG_HOME={static:{map:'statshed',x:4,y:3},smashed:{map:'smashruin',x:3,y:2},bunny:{map:'bunnylab',x:6,y:6}};
const EGG_HOME_DESC={static:'the old shed on the west side of town',smashed:'what\'s left of the burned house on the east side of town',bunny:'that broken old lab on the south side of town'};
function homeSpot(){const k=G&&eggKind(G.name);return Object.assign({},k?EGG_HOME[k]:{map:'house1',x:4,y:5});}
async function eggHomeRest(kind){G.lastHeal=homeSpot();await healAll();
  await say({static:'You kick back in your chair while the rack hums. Your Wyldkin curl up by the warm vents.',smashed:'You sit by the ember for a while. Your Wyldkin settle in around its warmth.',bunny:'You pile into your blanket nest with your Wyldkin and rest for a bit.'}[kind]);
  await say('Your Wyldkin are fully healed.');}
async function eggWakeUp(){const k=eggKind(G.name);if(!k)return;
  await say({static:'You wake up at your desk again. The monitor is still on. A new email from Professor Hazel: "Come to my lab today. Bring yourself, not your server."',
    smashed:'You wake up in your corner of the burned house. Someone slid a note under the door: "Lab. Today. Please don\'t argue. -Hazel"',
    bunny:'You wake up in your blanket nest. A note is tucked into one of your plushies: "Please come by my lab today, dear. No needles, I promise. -Hazel"'}[k]);}
function lineOf(a){return a[Math.floor(Math.random()*a.length)];}
async function eggHouse(kind,spot){const h=eggHolder(kind),name=eggDisplay(kind),all=allThreeEggs();
  if(h==='you'&&G.flags.starter&&({static:'pc',smashed:'ember',bunny:'bed'})[kind]===spot){await eggHomeRest(kind);if(kind!=='bunny')return;}
  if(kind==='static'){
    if(spot==='sign')return say(h==='you'?'Your shed. Your rules. Your server.':'A hand-painted sign: "DO NOT ENTER. SERIOUSLY. -S"');
    if(spot==='rack')return say('The server rack hums. Its lights blink in a slow pattern, almost like breathing.');
    if(h==='you'){await say('Your computer. The only one in Aldera that ByteBound\'s servers can\'t see. Your old stream overlay is still open, and E06 flickers in the corner like a heartbeat.');
      if(all)await say(`A chat window pings. "${eggDisplay('bunny')}: did u eat today?? <3" ... "${eggDisplay('smashed')}: stop glitching the TV in my room."`);return;}
    if(h){await say(`A sticky note on the monitor: "Gone adventuring with ${G.name}. Don't touch the rack. -${name}"`);}
    await say(lineOf(['Code seems to be writing itself.','Weird, looks like someone is watching a stream. The chat just says E06 over and over.','A terminal types on its own: "> hello? ...is anyone out there?" Then it clears itself.','The screen shows a hologram of a floating TV, waving. Then: ERROR E06.']));
    if(!h)await say(lineOf(['A map of Aldera is open. A cursor blinks over Ferrowick.','This computer isn\'t connected to ByteBound\'s servers at all. So how is it online?']));
    if(all&&h!=='you')await say('A photo is taped to the side of the monitor: Static, Bunny and Smashed, crammed into one blurry selfie.');return;}
  if(kind==='smashed'){
    if(spot==='sign')return say('The old Emberwood house. It burned down years ago. Folks say something with wings of fire carried a little boy out of the flames.');
    if(spot==='ember')return say(h==='you'?'A single ember still glows in the ashes, years later, with nothing to burn. You know exactly what left it here.':'A single ember glows in the ashes. It\'s been burning for years with nothing to burn. Something legendary was here.');
    if(h==='you'){await say('Your family photo. The edges are scorched. You don\'t remember much from that night. Heat. Smoke. And burning wings pulling you out.');
      if(all)await say(`Tucked behind it: a doodle of a TV with a grin and a pink bunny, signed "${eggDisplay('static')} + ${eggDisplay('bunny')}". You keep it there on purpose.`);return;}
    await say('A scorched family photo. A little fox-kin boy with bright red hair grins at the camera.');
    if(h)await say(`${name} never talks about that night. Not even to you.`);else await say('A note is tucked behind it: "Gone to Emberfall. Somebody has to find the thing that saved me. -A"');
    return;}
  if(kind==='bunny'){
    if(spot==='sign')return say('WARNING: RESTRICTED AREA. Someone has covered the whole sign in pink heart stickers.');
    if(spot==='tank')return say('A shattered specimen tank. The label reads "SUBJECT RX." Pink heart stickers cover the cracks, like someone tried to make it less scary.');
    if(spot==='clip')return say('A water-damaged clipboard: "...Subject RX escaped through the vents. Sea bunny/bat splice. Do NOT approach with needles." The logo isn\'t ByteBound\'s. Some other lab, long gone.');
    if(spot==='bed'){if(h)return bunnyDiary();await say('A little nest of blankets and plushies, right in the middle of the scariest room in town.');
      return say('A note on the pillow: "Gone to the beach in Sunbask! Don\'t worry about me <3 -B"');}}
}
// ---------- the beach: swimsuits show the scars ----------
async function beachScene(){if(G.flags.beachScene)return;const b=eggHolder('bunny'),s=eggHolder('smashed'),st=eggHolder('static');if(!b&&!s&&!st)return;G.flags.beachScene=1;
  await say('The sun is out and the water is warm. Everyone changes into swimwear.');
  if(b==='you')await say('You pull on your black swimsuit and stop at the mirror. Scars everywhere, on your arms, your legs, your back. The one across your stomach looks like a closed mouth. You take a breath, grab a towel, and go anyway. Just... not near the water. Never the water.');
  else if(b)await say(`${eggDisplay('bunny')} steps out in a black swimsuit and plants herself under an umbrella, as far from the waves as she can get. She hates the water. You can't help noticing the scars: dozens of them, on her arms, legs and back. The one across her stomach looks almost like a closed mouth. She smiles softly. "Old lab stuff. They don't hurt anymore... mostly."`);
  const trunks=Math.random()<.5?'black':'red and black';
  if(s==='you')await say(`You pull on your ${trunks} swim trunks and peel off your coat. The burn scar runs the whole length of your body and stops just short of your neck. You don't hide it. Not today. Then you sprint straight into the waves.`);
  else if(s)await say(`${eggDisplay('smashed')} pulls off his coat, already in ${trunks} swim trunks. A massive burn scar runs the whole length of his body, stopping just short of his neck. He catches you looking. "Fire. I was a kid. Something with wings of flame pulled me out. ...Don't make it weird." Then he cannonballs into the water.`);
  if(st==='you')await say('You change into blue swim trunks. Water, sand, whatever. You\'re honestly fine either way. You find a shady spot and watch the waves glitch past your screen.');
  else if(st)await say(`${eggDisplay('static')} shows up in blue swim trunks, totally unbothered. "Water? Sure. Sand? Also sure." He sits down in the shade, screen flickering lazily.`);
  if(b&&s)await say(`${eggDisplay('bunny')} wraps ${eggDisplay('smashed')} in a towel the second he climbs out. "Sunscreen. Now. And dry your ears!" He grumbles, but he lets her.`);
  if(b&&st)await say(`${eggDisplay('bunny')} scoots her umbrella a little closer to ${eggDisplay('static')}'s shady spot. Then a little closer. Her face is pinker than her hair.`);}
// ---------- out in the world: the characters nobody named ----------
const EGG_SPOTS={static:'ferrowick',smashed:'emberfall',bunny:'sunbask'};
function eggTeam(kind,L,seed){
  if(kind==='static')return[...pickTeam(['Electric','Steel'],L-1,2,seed),[SPECIES[evolvedAt(SP_BY.Pixelon.id,L+1)].name,L+1]];
  if(kind==='smashed')return[...pickTeam(null,L-1,2,seed,{filter:s=>s.fam!==SP_BY.Cinderpup.fam&&s.fam!==SP_BY.Pyrevix.fam}),[SPECIES[evolvedAt(SP_BY.Cinderpup.id,L)].name,L],['Pyrevix',L+1]];
  return pickTeam(null,L,4,seed,{filter:cuteOrCreepy});}
const EGG_LOOK={static:()=>STATIC_LOOK,smashed:()=>SMASHED_LOOK,bunny:()=>BUNNY_LOOK};
const EGG_TALK={
  static:{hi:'Static: Oh. Hey. You can see me? Most people just see static. ...I live in the old shed in Hearthollow. Well, lived. Ferrowick has better Wi-Fi.',
    ask:'Static: Want to see what a "glitch" can do in a battle?',after:['Static: ByteBound calls me "it." I picked "he." Remember that, okay?','Static: The Network is how I reach out. Watch the TVs. That\'s me saying hi.','Static: If a TV ever shows E06, I\'m probably nearby.'],lose:'...Okay, you\'re good. Signal received.'},
  smashed:{hi:'Smashed: What? Never seen a fox-kin before? ...I grew up in Hearthollow. The burned house. Yeah, that one.',
    ask:'Smashed: You look like you can actually battle. Prove it.',after:['Smashed: Something with wings of fire pulled me out of that house. I came to Emberfall to find it. Say thanks. Whatever.','Smashed: Your team\'s okay. Your second slot is weak, though. Just being honest.','Smashed: Dog-type Wyldkin are the best Wyldkin. That\'s not an opinion.'],lose:'Tch. Fine. You won. Fix your weak spots anyway.'},
  bunny:{hi:'Bunny: Hi, sweetie! Oh, you\'re from Hearthollow too? I used to live in that broken lab past the pond. Don\'t worry, I made it cozy.',
    ask:'Bunny: I hate the water, but the sun is nice. Want to meet my babies? They\'re SO cute. And a little bit creepy. Mostly cute!',after:['Bunny: There\'s a boy who talks through the TV static. Static. I\'d really like to meet him someday... <3','Bunny: Promise me you\'ll rest when you\'re hurt. Just not in a hospital. Never a hospital.','Bunny: My wings ache when it rains. Old lab stuff. I\'m okay!'],lose:'Aww, you did so well! Come here, let me fix your hair.'}};
async function eggNpcTalk(kind){const name=EGG_NAME[kind],T=EGG_TALK[kind],hate=eggHates(kind);const fk='egg_'+kind;
  if(kind==='bunny'&&!G.flags.egg_bunny_seen){G.flags.egg_bunny_seen=1;await say('A pink-haired girl in a black swimsuit is curled up under an umbrella at the far end of the beach, as far from the water as she can get. Scars cover her arms, legs and back. The one across her stomach looks almost like a closed mouth. She notices you looking and just smiles.');}
  if(G.flags[fk]){await say(hate?hateLine(kind,name):lineOf(T.after));if(kind==='bunny'&&!hate)await healAll(),await say('Bunny fussed over your team until everyone was fully healed.');return;}
  if(hate)await say(hateLine(kind,name));else{await say(T.hi);await say(T.ask);}
  if(!hate&&!await yesno(`Battle ${name}?`)){await say(`${name}: Okay! Come back anytime.`);return;}
  const L=lvAt(MAP.region,MAP.prog||0)+2+(hate?5:0);
  const res=await startBattle({trainer:{name,cls:'TRAINER',party:eggTeam(kind,L,'eggnpc'+kind),reward:40,lose:hate?'...This isn\'t over.':T.lose,look:EGG_LOOK[kind]()}});
  if(res==='win'){G.flags[fk]=1;if(!hate)await say(lineOf(T.after));}}
STORY_AFTER_BUILD.push(()=>{
  for(const kind of ['static','smashed','bunny']){const id=EGG_SPOTS[kind];const m=MAPS[id];if(!m)continue;
    const npc={id:'egg_'+kind,x:0,y:0,dir:'down',look:EGG_LOOK[kind](),cond:()=>!eggHolder(kind),run:()=>eggNpcTalk(kind)};
    const R=m.rows,taken=new Set((m.npcs||[]).map(n=>n.x+','+n.y));const hs=m.restDoor?{x:m.restDoor[0],y:m.restDoor[1]}:{x:Math.floor(R[0].length/2),y:Math.floor(R.length/2)};
    const nearPath=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>(R[y+dy]||'')[x+dx]===',');
    let best=null,bd=1e9;for(let y=3;y<R.length-3;y++)for(let x=3;x<R[0].length-3;x++){const c=R[y][x];if(c!=='.'&&c!==';'&&c!==':')continue;if(taken.has(x+','+y)||!nearPath(x,y))continue;
      if((m.warps||[]).some(w=>Math.abs(w.x-x)+Math.abs(w.y-y)<2))continue;const d=Math.abs(x-hs.x)+Math.abs(y-hs.y);if(d>3&&d<bd){bd=d;best=[x,y];}}
    if(best){npc.x=best[0];npc.y=best[1];m.npcs=m.npcs||[];m.npcs.push(npc);}}
  // beach scene on first visit to Sunbask
  const sb=MAPS.sunbask;if(sb)sb.onEnter=[].concat(sb.onEnter||[],{cond:()=>!G.flags.beachScene&&!!(eggHolder('bunny')||eggHolder('smashed')||eggHolder('static')),run:beachScene});
});
// ---------- Bunny and Smashed talk like themselves when they're your rival or best friend ----------
// Each entry: [pattern for the regular line (without "Rowan: "/"Wren: "), Bunny's version, Smashed's version]. $1, $2 = captured bits.
const EGG_VOICE_LINES=[
 [/^(?:Gramps-- er, )?The Professor said the three of us could each pick one/,'Sweetie, there you are! The Professor said we each get a partner today. I saved you a spot. Did you eat breakfast?','Finally. The Professor said we each get one. You\'re late. Again. Some things never change.','Hey. The Professor said we each get one today. I\'ve been here since 4 AM. I don\'t really sleep.'],
 [/^Can you believe it\? The three of us/,'Can you believe it? Partners! All three of us, just like we always dreamed. Pick whichever one you love, sweetie. I\'ll look after whoever\'s left.','Pick already. And don\'t bother looking at the fire one. That one\'s mine.','Three partners, three of us. The math works. You pick first. I\'ll take whatever\'s left. I always do.'],
 [/^Then I'll take (.+)!$/,'Then I\'ll take $1! Oh, look at its little face!','Then I\'m taking $1. Not up for debate.','Then $1 it is. It looked at me like it already knew me.'],
 [/^(I'll take|And that leaves) (.+) for me\. Hi there, little one!$/,'$1 $2 for me. Hi, sweetie! Mama\'s got you now.','$1 $2 for me. Don\'t get attached. ...Too late, I\'m attached.','$1 $2 for me. Hey, little guy. Welcome to the party.'],
 [/^Okay, here's the deal\. Winner stays on/,'Okay, everyone! Winner stays on, just like when we were kids. And nobody cries. ...Much.','Winner stays on. Same rules as when we were kids. No crying.','Okay, here\'s the deal. Winner stays on. Like the old days, minus the lag.'],
 [/^(Champion or not, )?I'm first! Come on, (.+)!$/,'$1I\'ll go first! Don\'t worry, I\'ll be gentle, $2.','$1I\'m first. Come on, $2. Hold back and I\'ll be insulted.','$1I\'ll go first. Don\'t worry, $2, no exploits. Probably.'],
 [/^Hmph\. Beginner's luck\.$/,'Aww, you won! I\'m so proud of you. ...Even if it was a teeny bit of luck.','Tch. Lucky. ...Okay, that was decent.','Beginner\'s luck. Or a bug. I\'m filing a report either way.'],
 [/^Winner stays on! (.+), you're up against me now!$/,'Winner stays on! $1, it\'s my turn, sweetie!','My turn. Winner stays on, $1. Get ready.','Winner stays on. $1, you\'re up. Try not to blink.'],
 [/^Two wins in a row!/,'Two in a row! Somebody\'s been practicing. I\'m making you a snack after this.','Two in a row. Don\'t let it go to your head.','Two in a row. My chat is going wild right now.'],
 [/^I did it! Sorry, not sorry!$/,'I won! Oh, don\'t make that face. Come here, let me fix your hair.','Told you. Fix your weak spots.','I won. Logging that one. Permanently.'],
 [/^Ha! Told you I'd win!$/,'I won! Oh no, are you okay? Here, have a tissue.','Ha. Called it.','Called it. I ran the numbers.'],
 [/^Winner stays on! (.+), you're mine!$/,'Winner stays on! $1, be nice to me, okay?','Winner stays on. $1, you\'re next.','Winner stays on. $1, you\'re next in the queue.'],
 [/^No way\.\.\. Rematch later/,'Oh! You beat me! Good job, sweetie. Rematch later, okay?','...Whatever. Rematch later. Count on it.','...Huh. Rematch later. I\'ll patch my strategy.'],
 [/^Aww\. Next time, (.+)!$/,'Aww. Next time, $1! I\'ll bake you something anyway.','Tch. Next time, $1.','Next time, $1. I\'ll be watching.'],
 [/^(.+), want to battle me too\?$/,'$1, want to battle me too? I\'ll go easy on you. Probably.','$1. Want a round with me too, or are you scared?','$1. Want a round with me too? I promise not to glitch. Much.'],
 [/^Okay, okay, you're good!$/,'You\'re so good! I\'m telling everyone.','Fine. You\'re good. Happy now?','Okay. You\'re good. Noted.'],
 [/^Hehe, I'm on a roll!$/,'Hehe! Mama\'s on a roll!','Yeah, I\'m on a roll. Deal with it.','Win streak: two. Chat\'s spamming E06.'],
 [/^Next time, then!$/,'Next time, then! Stay hydrated!','Your loss.','Next time, then. I\'ll keep the server warm.'],
 [/^(?:Remember when we used to pretend sticks were Wyldkin\? Now they're real!|New region, same three of us\.) I'll be training up ahead, (.+)\.$/,'I packed you snacks for the road. Don\'t argue. I\'ll be training up ahead, $1. Call me if you need anything!','I\'m heading out. Try to keep up, $1.','I\'ll be up ahead, $1. If you need me, just look at the nearest screen.'],
 [/^Don't get lost on Route 1 without me/,'Call me if anything happens on Route 1, okay? Anything at all. Bye, sweetie!','Don\'t get flattened on Route 1. I\'m not coming back to save you. ...I probably am.','Don\'t get lost on Route 1. If you do, find a TV. I\'ll find you.'],
 [/^Hey, wait up! So you got Brenna's badge too/,'Sweetie, wait! You got Brenna\'s badge too? Let me see how much you\'ve grown!','So you got Brenna\'s badge too. Let\'s see if you actually earned it.','You got Brenna\'s badge too. Let\'s see your stats.'],
 [/^You're getting good\. I'm heading to Ferrowick/,'You\'re getting so strong! I\'m heading to Ferrowick. Wear a jacket in Whisperwood, it gets chilly.','Not bad. I\'m going to Ferrowick. Try not to get lost in Whisperwood.','Not bad. I\'m heading to Ferrowick. Whisperwood messes with my signal, so don\'t expect texts.'],
 [/^Hey! I knew you'd come this way\. I've been training on the mountain/,'There you are! I\'ve been training on the mountain. Let\'s see how you\'re doing, sweetie!','Knew you\'d come this way. I\'ve been training on the mountain. Let\'s go.','Knew you\'d come this way. The mountain has great reception. Let\'s go.'],
 [/^The League is past Saltmarsh Harbor/,'The League is past Saltmarsh Harbor. I\'ll be there cheering for you, with snacks!','The League\'s past Saltmarsh. I\'ll be there. Don\'t keep me waiting.','The League\'s past Saltmarsh Harbor. I\'ll be there. Probably inside the scoreboard.'],
 [/^The border lock took my whole team/,'They took all my babies at the border! Go see the Professor so we can get new partners, sweetie.','Border lock took my whole team. Even my Champion team. Go talk to the Professor before I break something.','The border lock grabbed my whole team. Something in it tried to grab me too. Weird. Go see the Professor.'],
 [/^Starting over in a new region\?/,'Starting over? That\'s okay. New little ones to take care of!','Starting over. Whatever. More fire types to find.','New region, clean install. Kind of refreshing.'],
 [/^What\?! I picked the wrong one!$/,'Oh! You did so well, sweetie!','Tch. Wrong pick. Won\'t happen again.',null],
 [/^Aww! You two always were the strong ones\.$/,'Aww, you two were always the strong ones. I\'m so proud of you.','...Fine. You win this one.',null],
 [/^Argh! Not again!$/,'Oh my, not again! You\'re amazing.','Again? Tch.',null],
 [/^Again\?! How do you keep doing that\?$/,'How do you keep doing that? You have to teach me later!','How do you keep doing that? ...Don\'t answer.',null],
 [/^(.+)! I caught my first wild Wyldkin! Want to see how strong my team is\?$/,'$1! Look at my new babies! Want to see how strong they\'ve gotten?',null,'$1! I caught a new one. Want to run a stress test on my team?'],
 [/^(.+)! I've been studying type matchups\. Let's test my notes!$/,'$1! I\'ve been studying type matchups. Let\'s test my notes, sweetie!',null,'$1! I compiled a type chart. Let\'s test it.'],
 [/^(.+)! I've seen so many Wyldkin out here\. My team is ready for anything!$/,'$1! I\'ve met so many sweet Wyldkin out here. My team is ready for anything!',null,'$1! I\'ve scanned every Wyldkin on this route. My team\'s optimized.'],
 [/^Wow, you're good! I'll keep training\.$/,'You\'re so good! I\'ll keep training, I promise.',null,null],
 [/^Yay! My first trainer win!$/,'Yay! I won! Don\'t be sad, come here.',null,'First trainer win. Screenshotting this.'],
 [/^My notes said I'd win\.\.\. I need better notes!$/,'My notes said I\'d win... Oh well! I\'m proud of you anyway.',null,null],
 [/^Ha! The notes were right!$/,'The notes were right! Now let\'s get your team healed up, sweetie.',null,'The chart was right. Data never lies.'],
 [/^You really are something\. Good luck with the League!$/,'You really are something. Good luck at the League! I\'ll be cheering the loudest.',null,null],
 [/^I won! I can't believe it!$/,'I won! Oh, I can\'t believe it! Group hug!',null,'I won? Running diagnostics. ...Yep. I won.'],
];
function eggVoice(s){if(typeof s!=='string'||!G||!G.friends)return s;const m=/^(Rowan|Wren): ([\s\S]*)$/.exec(s);if(!m)return s;
  const f=FR();const kd=eggKind(m[1]==='Rowan'?f.riv.name:f.pal.name);const col=kd==='bunny'?1:kd==='smashed'?2:kd==='static'?3:0;if(!col)return s;
  for(const L of EGG_VOICE_LINES){const mm=L[0].exec(m[2]);if(mm&&L[col])return m[1]+': '+L[col].replace(/\$(\d)/g,(_,i)=>mm[+i]||'');}return s;}

// ---------- what your rival / best friend says each time you beat them: a new line every battle ----------
// Early lines never mention ByteBound (nobody knows about them yet); later ones can.
const FRIEND_LOSE_LINES={
 rowan:['What?! I picked the wrong one!','Argh! Not again!','Okay, that one was close. Really close. Don\'t smile like that.','Hmph. I was just warming up.','You got lucky with that crit. ...Fine, it wasn\'t luck.','Again?! How do you keep doing that?','Gramps is going to hear about this. From you, probably.','I\'ll train twice as hard. Three times. Watch me.','Ugh. You\'re actually good now. I hate it.','One of these days I\'m going to beat you, and you\'re going to have to admit it.','Losing to you never gets easier.','Fine. You\'re the better trainer. Today.','Even ByteBound couldn\'t stop you. I should\'ve known I couldn\'t either.','Okay. Okay. Rematch when we\'re old and gray.'],
 wren:['Aww! You two always were the strong ones.','Wow, you\'re good! I\'ll keep training.','My notes said I\'d win... I need better notes!','That was so much fun, win or lose!','You make it look easy. Teach me that trick later?','I\'m writing this battle in my journal. The part where I lost is in very small letters.','Ooh, my team almost had you that time!','Every time I lose to you, I learn something new.','You really are something. Good luck with the League!','I\'m proud of you. Even if I\'m a little sad for me.','Nobody\'s ever going to catch up to you, are they?','One more CODEX page for you, one more lesson for me.','After everything with ByteBound... you\'re still the best trainer I know.','Win or lose, I\'m glad we\'re on this journey together.'],
 bunny:['Aww, you won! I\'m so proud of you, sweetie.','Oh my, look at you go! Mama\'s impressed.','Okay, okay, you win. Now come here and let me fix your collar.','You beat me fair and square. Did you remember to drink water today?','My poor babies need a nap. And so do you. You look tired.','You\'re getting so strong. I might cry. Happy tears!','That\'s my sweetie! ...Even if you just flattened my team.','I\'m not mad. I\'m making you soup anyway.','You\'re amazing! Static would\'ve loved to see that... n-not that I was thinking about him.','Just promise me you\'ll stay away from hospitals out there, okay?','You\'ve grown up so fast. Who taught you that? ...Me? Aww.','Win or lose, you\'re still my favorite. Don\'t tell the others.','You took on ByteBound and still have energy for me? Go rest, sweetie.','My team\'s tired, but my heart\'s full. Good battle.'],
 smashed:['Tch. Fine. You won. Don\'t let it go to your head.','...Okay, that was decent. Barely.','Your team\'s still sloppy. You just got lucky.','Whatever. My fire\'s having an off day.','Not bad. I still wouldn\'t trust you to make toast.','Hmph. You hit harder than you look.','Fine, you win. I\'m not saying good job. ...Good job.','Next time I\'m not holding back. I wasn\'t holding back this time either. Shut up.','You beat me. Don\'t make it weird.','Your type matchups are actually getting good. Gross.','Okay. You\'re the real deal. Happy?','Lost again. I\'m going to go set something on fire. Calmly.','You beat ByteBound and me in the same week. Show-off.','...You know I\'ve got your back, right? Even when you beat me. Especially then.'],
 static:['Huh. Outcome logged: you win. I\'ll pretend I let you.','Error: unexpected loss. Rebooting my ego.','Nice. My chat would\'ve clipped that.','Okay, you found a bug in my strategy. Patch incoming.','My screen just went blank. That\'s my version of a sigh.','Recalculating... nope, still lost.','GG. No rematch. ...Okay, rematch later.','I ran ten thousand simulations of this battle. You won all of them. Rude.','I\'d say I lagged, but I am the network.','You keep winning. I\'m starting to think you\'re the glitch.','Saving the replay. For research. Definitely not to rewatch it.','That was good. Like, actually good. Don\'t tell anyone I said that.','ByteBound calls me a faulty process. You\'re the one breaking things.','Every time I lose to you, I feel a little more... real. Weird.']};
function nextFriendLoseLine(slot){const f=FR();const kd=eggKind(slot==='riv'?f.riv.name:f.pal.name);const list=FRIEND_LOSE_LINES[kd||(slot==='riv'?'rowan':'wren')];
  G.loseIdx=G.loseIdx||{};const i=G.loseIdx[slot]||0;G.loseIdx[slot]=i+1;
  return list[i<list.length?i:3+((i-list.length)%(list.length-3))];}
