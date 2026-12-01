'use strict';
// ===================== TYPES =====================
const TYPES=['Normal','Fire','Water','Grass','Electric','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel'];
const TYPE_COLOR={Normal:'#b8a878',Fire:'#f07038',Water:'#4888e8',Grass:'#58b850',Electric:'#f0c828',Ice:'#80d0e0',Fighting:'#c04830',Poison:'#a050b8',Ground:'#d0a050',Flying:'#98a8f0',Psychic:'#f06090',Bug:'#a0b828',Rock:'#b09840',Ghost:'#6858a0',Dragon:'#7048e8',Dark:'#685040',Steel:'#a8a8c0'};
// Gen 3 rule: category is decided by the move's type
const SPECIAL=new Set(['Fire','Water','Grass','Electric','Ice','Psychic','Dragon','Dark']);
// [super effective, not very effective, no effect]
const CHART={
 Normal:[[],['Rock','Steel'],['Ghost']],
 Fire:[['Grass','Ice','Bug','Steel'],['Fire','Water','Rock','Dragon'],[]],
 Water:[['Fire','Ground','Rock'],['Water','Grass','Dragon'],[]],
 Grass:[['Water','Ground','Rock'],['Fire','Grass','Poison','Flying','Bug','Dragon','Steel'],[]],
 Electric:[['Water','Flying'],['Electric','Grass','Dragon'],['Ground']],
 Ice:[['Grass','Ground','Flying','Dragon'],['Fire','Water','Ice','Steel'],[]],
 Fighting:[['Normal','Ice','Rock','Dark','Steel'],['Poison','Flying','Psychic','Bug'],['Ghost']],
 Poison:[['Grass'],['Poison','Ground','Rock','Ghost'],['Steel']],
 Ground:[['Fire','Electric','Poison','Rock','Steel'],['Grass','Bug'],['Flying']],
 Flying:[['Grass','Fighting','Bug'],['Electric','Rock','Steel'],[]],
 Psychic:[['Fighting','Poison'],['Psychic','Steel'],['Dark']],
 Bug:[['Grass','Psychic','Dark'],['Fire','Fighting','Poison','Flying','Ghost','Steel'],[]],
 Rock:[['Fire','Ice','Flying','Bug'],['Fighting','Ground','Steel'],[]],
 Ghost:[['Psychic','Ghost'],['Dark','Steel'],['Normal']],
 Dragon:[['Dragon'],['Steel'],[]],
 Dark:[['Psychic','Ghost'],['Fighting','Dark','Steel'],[]],
 Steel:[['Ice','Rock'],['Fire','Water','Electric','Steel'],[]],
};
function eff(at,df){const c=CHART[at];if(!c)return 1;if(c[2].includes(df))return 0;if(c[0].includes(df))return 2;if(c[1].includes(df))return .5;return 1;}
function effMulti(at,types){return types.reduce((m,t)=>m*eff(at,t),1);}

// ===================== MOVES =====================
const MOVES=[];const MOVE_BY={};
function M(name,type,pow,acc,pp,x){const m=Object.assign({id:MOVES.length,name,type,pow,acc,pp},x||{});MOVES.push(m);MOVE_BY[name]=m;}
const foe=(s,ch)=>({stat:{who:'foe',s,ch:ch||100}}), self=(s,ch)=>({stat:{who:'self',s,ch:ch||100}});
// Normal
M('Bump','Normal',40,100,35);M('Swipe','Normal',40,100,35,{crit:1});M('Quick Dash','Normal',40,100,30,{prio:1});
M('Ram','Normal',70,100,20,{flinch:30});M('Heavy Press','Normal',85,100,15,{st:'par',ch:30});M('Rampage','Normal',120,100,15,{recoil:.33});
M('Snarl Down','Normal',0,100,40,foe({atk:-1}));M('Hard Stare','Normal',0,100,30,foe({def:-1}));M('Brace','Normal',0,0,30,self({def:1}));
M('Focus Up','Normal',0,0,20,self({atk:2}));M('Lullaby','Normal',0,55,15,{st:'slp'});M('Rest Up','Normal',0,0,10,{heal:.5});
// Fire
M('Spark Flick','Fire',40,100,25,{st:'brn',ch:10});M('Flame Lash','Fire',65,100,20,{st:'brn',ch:10});M('Blaze Burst','Fire',90,100,15,{st:'brn',ch:10});M('Inferno Roar','Fire',120,85,5,{st:'brn',ch:30});M('Heat Haze','Fire',0,75,15,{st:'brn'});
// Water
M('Splash Shot','Water',40,100,25);M('Bubble Ring','Water',55,100,25,foe({spe:-1},10));M('Tide Crash','Water',70,100,15);M('Torrent Jet','Water',90,100,15);M('Deluge','Water',120,80,5);M('Mist Veil','Water',0,0,20,self({spd:2}));
// Grass
M('Leaf Nick','Grass',40,100,25);M('Sap Drain','Grass',45,100,15,{drain:.5});M('Petal Gale','Grass',65,100,20);M('Giga Sap','Grass',75,100,10,{drain:.5});M('Thorn Storm','Grass',90,100,15);M('Solar Lance','Grass',120,85,5);M('Spore Dust','Grass',0,75,15,{st:'slp'});M('Stun Seed','Grass',0,75,30,{st:'par'});
// Electric
M('Static Nip','Electric',40,100,30,{st:'par',ch:10});M('Arc Bolt','Electric',65,100,20,{st:'par',ch:10});M('Thunder Lance','Electric',90,100,15,{st:'par',ch:10});M('Storm Strike','Electric',120,70,10,{st:'par',ch:30});M('Jolt Wave','Electric',0,100,20,{st:'par'});
// Ice
M('Frost Puff','Ice',40,100,25,{st:'frz',ch:10});M('Chill Wind','Ice',55,95,15,foe({spe:-1}));M('Rime Fang','Ice',65,95,15,{st:'frz',ch:10,flinch:10});M('Glacier Beam','Ice',90,100,10,{st:'frz',ch:10});M('Blizzard Gale','Ice',110,70,5,{st:'frz',ch:10});M('Frost Coat','Ice',0,0,20,self({def:1,spd:1}));
// Fighting
M('Palm Strike','Fighting',40,100,35);M('Low Sweep','Fighting',60,100,20,foe({spe:-1},30));M('Power Punch','Fighting',75,100,15);M('Breaker Kick','Fighting',100,80,10);M('Fist Rush','Fighting',120,100,5,self({def:-1,spd:-1}));M('Bulk Up','Fighting',0,0,20,self({atk:1,def:1}));
// Poison
M('Poison Barb','Poison',35,100,35,{st:'psn',ch:30});M('Acid Spit','Poison',40,100,30,foe({def:-1},10));M('Toxic Fang','Poison',65,100,20,{st:'psn',ch:30});M('Sludge Wave','Poison',90,100,10,{st:'psn',ch:30});M('Toxin Cloud','Poison',0,85,20,{st:'psn'});
// Ground
M('Mud Toss','Ground',35,100,15,foe({acc:-1}));M('Earth Spike','Ground',60,100,20);M('Ground Pound','Ground',80,100,15);M('Quake','Ground',100,100,10);M('Sand Fling','Ground',0,100,15,foe({acc:-1}));
// Flying
M('Peck Jab','Flying',35,100,35);M('Wing Slice','Flying',60,100,35);M('Gust Dive','Flying',75,95,15,{crit:1});M('Sky Crash','Flying',120,100,15,{recoil:.33});M('Tailwind','Flying',0,0,20,self({spe:2}));
// Psychic
M('Mind Poke','Psychic',50,100,25);M('Psy Pulse','Psychic',65,100,20);M('Psi Blast','Psychic',90,100,10,foe({spd:-1},10));M('Mind Crush','Psychic',120,80,5);M('Calm Mind','Psychic',0,0,20,self({spa:1,spd:1}));M('Hypno Wave','Psychic',0,60,20,{st:'slp'});
// Bug
M('Gnaw Nip','Bug',40,100,30);M('Pin Volley','Bug',25,95,20,{multi:1});M('Swarm Strike','Bug',70,100,20);M('Great Horn','Bug',110,85,10);M('Silk Shot','Bug',0,95,40,foe({spe:-2}));
// Rock
M('Pebble Toss','Rock',50,90,15);M('Rock Slide','Rock',75,90,10,{flinch:30});M('Boulder Smash','Rock',100,80,5);M('Stone Wall','Rock',0,0,20,self({def:2}));
// Ghost
M('Shade Touch','Ghost',30,100,30,{st:'par',ch:30});M('Night Claw','Ghost',60,100,20,{crit:1});M('Phantom Strike','Ghost',80,100,15);M('Wraith Wail','Ghost',100,90,10,foe({spd:-1},20));M('Hex Gaze','Ghost',0,100,20,foe({spa:-2}));
// Dragon
M('Drake Breath','Dragon',60,100,20,{st:'par',ch:30});M('Wyrm Claw','Dragon',80,100,15);M('Wyrm Pulse','Dragon',90,100,10);M('Draco Fury','Dragon',130,90,5,self({spa:-2}));M('Scale Dance','Dragon',0,0,20,self({atk:1,spe:1}));
// Dark
M('Sneak Bite','Dark',60,100,25,{flinch:30});M('Shadow Rend','Dark',80,100,15,{crit:1});M('Nightfall','Dark',95,95,10);M('Scheme','Dark',0,0,20,self({spa:2}));
// Steel
M('Iron Claw','Steel',50,95,35,self({atk:1},10));M('Steel Ram','Steel',80,100,15);M('Iron Breaker','Steel',100,90,10,{flinch:20});M('Iron Shell','Steel',0,0,15,self({def:2}));
const STRUGGLE={id:-1,name:'Struggle',type:'None',pow:50,acc:0,pp:1,recoil:.25};

// ===================== CREATURES =====================
// Archetype stat weights: hp atk def spa spd spe
const ARCH={bal:[1,1,1,1,1,1],phys:[1,1.4,1,.65,.9,1.05],spec:[.95,.65,.9,1.4,1.1,1],tank:[1.25,.95,1.35,.7,1.1,.65],
 fast:[.9,1.1,.8,.95,.85,1.4],sweep:[.9,1.3,.75,1.15,.75,1.2],wall:[1.2,.7,1.1,.9,1.4,.7]};
const REGIONS=['Aldera','Coralmere','Frostfell'];
const FAMILIES=[];let CUR_REGION=0;
function F(names,types,arch,evo,rar,plan,x){FAMILIES.push(Object.assign({names:names.split(','),types:types.split(';'),arch,evo:evo||[],rar,plan,region:CUR_REGION},x||{}));}
// ---- Region 1: Aldera (151, Gen 1 types only) ----
CUR_REGION=0;
F('Sprigling,Thornhart,Bramblestag','Grass;Grass;Grass/Ground','bal',[16,36],'s','quad');
F('Emberkit,Blazepaw,Pyrelynx','Fire;Fire;Fire/Fighting','sweep',[16,36],'s','quad');
F('Puddlepup,Tidehound,Surgefang','Water;Water;Water/Ice','tank',[16,36],'s','quad');
F('Wigglet,Cocoonix,Flutterwing','Bug;Bug;Bug/Flying','spec',[7,10],'c','bug',{early:1});
F('Stingmite,Husklet,Waspire','Bug/Poison','phys',[7,10],'c','bug',{early:1});
F('Chirpip,Gustling,Galeraptor','Normal/Flying','fast',[14,32],'c','bird');
F('Gnawl,Gnawlord','Normal','phys',[20],'c','quad',{legs:.7});
F('Peckett,Skewerhawk','Normal/Flying','phys',[20],'c','bird');
F('Coilsnek,Venomamba','Poison','phys',[22],'c','serpent');
F('Joltmouse,Thunderat','Electric','fast',[22],'u','quad');
F('Duneshrew,Spineshrew','Ground','tank',[22],'c','quad',{legs:.6});
F('Barbelle,Thornmare,Thornqueen','Poison;Poison;Poison/Ground','bal',[16,34],'c','quad');
F('Barbuck,Thornbuck,Thornking','Poison;Poison;Poison/Ground','phys',[16,34],'c','quad');
F('Starpuff,Celestipuff','Normal','wall',[30],'u','blob');
F('Ashkit,Pyrevix','Fire','spec',[30],'u','quad');
F('Cottonpuff,Cloudram','Normal/Flying','wall',[24],'c','blob');
F('Batling,Duskwing','Poison/Flying','fast',[22],'c','bat');
F('Sproutbulb,Weedbloom,Rafflora','Grass/Poison','spec',[21,34],'c','plant');
F('Sporemite,Fungalcrab','Bug/Grass','tank',[24],'c','crab');
F('Mothfuzz,Powdermoth','Bug/Poison','spec',[31],'c','bug');
F('Moundmole,Moundking','Ground','fast',[26],'c','mole');
F('Purrcoin,Sleekat','Normal','fast',[28],'c','quad');
F('Quackle,Duckmind','Water;Water/Psychic','spec',[33],'c','biped');
F('Brawlet,Brawlord','Fighting','phys',[28],'u','biped');
F('Cinderpup,Blazehound','Fire','phys',[34],'u','quad');
F('Toadlet,Marshtoad,Bogking','Water;Water;Water/Fighting','bal',[22,38],'c','quad',{legs:.6});
F('Mindlet,Cerebrix,Psionarch','Psychic','spec',[16,36],'u','biped');
F('Grapplet,Grappler,Titangrip','Fighting','phys',[28,40],'u','biped');
F('Bellvine,Trapvine,Gulpvine','Grass/Poison','phys',[21,34],'c','plant');
F('Jellume,Glowjelly','Water/Poison','wall',[30],'c','jelly');
F('Pebblet,Cragmaw,Montusk','Rock','tank',[25,40],'c','golem');
F('Emberfoal,Blazesteed','Fire','fast',[40],'u','quad',{legs:1.3});
F('Slothtide,Slothsage','Water/Psychic','tank',[37],'c','quad',{legs:.6});
F('Coilorb,Coilcluster','Electric','spec',[30],'c','floater');
F('Sealpup,Frostseal','Water;Water/Ice','wall',[34],'c','fish');
F('Sludgling,Sludgemaw','Poison','tank',[38],'c','blob');
F('Clamlet,Spineclam','Water;Water/Ice','tank',[30],'c','blob');
F('Shadewisp,Phantomist,Nightmaw','Ghost/Poison','spec',[25,38],'u','floater');
F('Boulderwyrm','Rock/Ground','tank',[],'u','serpent');
F('Pinchlet,Krakclaw','Water','phys',[28],'c','crab');
F('Blastorb,Boomsphere','Electric','fast',[30],'c','blob');
F('Seedcluster,Palmbrain','Grass/Psychic','spec',[34],'u','plant');
F('Bonecub,Skullguard','Ground','tank',[28],'u','biped');
F('Kickstrike','Fighting','phys',[],'u','biped');
F('Smogling,Smogtwin','Poison','tank',[35],'c','floater');
F('Horncharge,Rhinoquake','Ground/Rock','phys',[42],'u','quad');
F('Nursebun','Normal','wall',[],'u','blob');
F('Drifthorse,Tidesteed','Water','spec',[32],'c','serpent');
F('Finnow,Barbfin','Water','fast',[25],'c','fish');
F('Starlet,Prismstar','Water;Water/Psychic','fast',[30],'c','star');
F('Mimelord','Psychic','wall',[],'u','biped');
F('Bladewing','Bug/Flying','sweep',[],'u','bug');
F('Frostdiva','Ice/Psychic','spec',[],'u','biped');
F('Voltbrawler','Electric','fast',[],'u','biped');
F('Magmabrute','Fire','sweep',[],'u','biped');
F('Hornpincer','Bug','phys',[],'u','crab');
F('Bullcharge','Normal','phys',[],'u','quad');
F('Flopfish,Ragewyrm','Water;Water/Flying','phys',[20],'c','fish;serpent');
F('Ferrytide','Water/Ice','tank',[],'u','turtle');
F('Mimeblob','Normal','bal',[],'r','blob');
F('Pixelon','Electric','spec',[],'r','floater');
F('Spirashell,Spiralord','Rock/Water','tank',[40],'r','turtle');
F('Trilobit,Bladelobe','Rock/Water','phys',[40],'r','crab');
F('Fossilwing','Rock/Flying','fast',[],'r','bird');
F('Slumbear','Normal','tank',[],'u','quad');
F('Zephyrion','Electric/Flying','spec',[],'L','bird');
F('Glaciaris','Ice/Flying','wall',[],'L','bird');
F('Pyraxis','Fire/Flying','sweep',[],'L','bird');
F('Wyrmlet,Drakeling,Skywyrm','Dragon;Dragon;Dragon/Flying','sweep',[30,50],'r','serpent;serpent;drake');
F('Psytron','Psychic','spec',[],'L','biped');
F('Primora','Psychic','bal',[],'M','floater');
F('Fuzzbit,Burrowbun','Normal','fast',[18],'c','quad');
F('Mossnail,Verdeshell','Grass;Grass/Rock','tank',[24],'c','turtle');
F('Mudling,Mudtitan','Ground','tank',[30],'c','golem');
F('Sparkfly','Electric/Bug','fast',[],'c','bug');
F('Gecklet,Embergecko','Fire;Fire/Ground','bal',[27],'u','quad',{legs:.7});
F('Voltmole,Dynamole','Electric/Ground','phys',[24],'u','mole');
F('Wisplet,Lanternwisp','Ghost/Fire','spec',[30],'u','floater');
// ---- Region 2: Coralmere (100, adds Dark & Steel) ----
CUR_REGION=1;
F('Budlet,Frondel,Arborex','Grass;Grass;Grass/Dragon','tank',[16,36],'s','biped');
F('Cindercub,Magmaul,Volcanox','Fire;Fire/Fighting;Fire/Fighting','phys',[16,36],'s','biped');
F('Driplet,Reefling,Coralord','Water;Water;Water/Rock','spec',[16,36],'s','fish');
F('Stripetail,Longstripe','Normal','fast',[15],'c','quad');
F('Duskhoot,Nightseer','Normal/Flying','spec',[20],'c','bird');
F('Dotbug,Dotpunch','Bug/Flying','wall',[18],'c','bug');
F('Webling,Webstalker','Bug/Poison','phys',[22],'c','bug');
F('Nightglider','Poison/Flying','fast',[],'u','bat',{from:'Duskwing',lvl:36});
F('Lumifin,Lanternfin','Water/Electric','spec',[27],'c','fish');
F('Eggling,Wishwing','Normal;Normal/Flying','wall',[25],'u','blob;bird');
F('Totemite,Totemaul','Psychic/Flying','spec',[25],'c','bird');
F('Woolspark,Fleecebolt,Ampram','Electric','spec',[15,30],'c','quad');
F('Bubbun,Aquabun','Water','tank',[18],'c','quad');
F('Mimictree','Rock','tank',[],'u','golem');
F('Puffseed,Floatleaf,Breezeblossom','Grass/Flying','fast',[18,27],'c','plant');
F('Sunseed,Sunbloom','Grass','spec',[20],'c','plant');
F('Dartfly','Bug/Flying','fast',[],'c','bug');
F('Wadeling,Swamplord','Water/Ground','tank',[20],'c','quad',{legs:.6});
F('Shadowcrow','Dark/Flying','sweep',[],'u','bird');
F('Wailwisp','Ghost','spec',[],'u','floater');
F('Mirrorblob','Psychic','wall',[],'u','blob');
F('Fawnet,Mystag','Normal/Psychic','bal',[30],'u','quad',{legs:1.3});
F('Conebug,Ironcone','Bug;Bug/Steel','tank',[31],'c','blob');
F('Burrowsnek','Normal','bal',[],'c','serpent');
F('Glidescorp','Ground/Flying','phys',[],'u','crab');
F('Ironwyrm','Steel/Ground','tank',[],'u','serpent',{from:'Boulderwyrm',lvl:40});
F('Urchip,Spikurchin','Water/Dark','tank',[30],'u','blob');
F('Steelmantis','Bug/Steel','phys',[],'u','bug',{from:'Bladewing',lvl:38});
F('Shellsip','Bug/Rock','wall',[],'u','turtle');
F('Hornbeetle','Bug/Fighting','phys',[],'u','bug');
F('Clawsneak','Dark/Ice','sweep',[],'u','biped');
F('Honeycub,Grizzlor','Normal','phys',[30],'c','quad');
F('Magmaslug,Lavashell','Fire;Fire/Rock','tank',[38],'c','serpent');
F('Coralyn','Water/Rock','wall',[],'c','plant');
F('Giftwing','Ice/Flying','fast',[],'u','bird');
F('Mantaglide','Water/Flying','wall',[],'u','fish');
F('Steelhawk','Steel/Flying','tank',[],'u','bird');
F('Duskit,Nightvixen','Dark;Dark/Fire','sweep',[24],'c','quad');
F('Tidedragon','Water/Dragon','spec',[],'u','serpent',{from:'Tidesteed',lvl:42});
F('Trunklet,Tuskroll','Ground','phys',[25],'c','quad',{legs:.8});
F('Pixelonix','Electric/Psychic','spec',[],'r','floater',{from:'Pixelon',lvl:35});
F('Antlermist','Normal','bal',[],'u','quad',{legs:1.3});
F('Carebun','Normal','wall',[],'u','blob',{from:'Nursebun',lvl:35});
F('Rubblet,Stonepupa,Tyrantrock','Rock/Ground;Rock/Ground;Rock/Dark','phys',[30,55],'r','golem');
F('Stormmane','Electric','spec',[],'L','quad',{legs:1.3});
F('Embermane','Fire','phys',[],'L','quad',{legs:1.3});
F('Rainmane','Water','wall',[],'L','quad',{legs:1.3});
F('Leviamar','Psychic/Flying','wall',[],'L','drake');
F('Solaurex','Fire/Flying','spec',[],'L','bird');
F('Timesprout','Psychic/Grass','bal',[],'M','floater');
F('Shellkin,Cragshell','Water/Rock','tank',[30],'c','turtle');
F('Gullip,Stormgull','Water/Flying','fast',[25],'c','bird');
F('Sandsnip,Dunewyrm','Ground;Ground/Dragon','sweep',[33],'u','serpent');
F('Vinemonk,Canopape','Grass/Fighting','phys',[26],'c','biped');
F('Squawklet,Plumacaw','Normal/Flying','spec',[25],'c','bird');
F('Voltail,Fulgurex','Electric','fast',[28],'u','quad');
F('Nocturna','Bug/Ghost','spec',[],'u','bug');
F('Snapjaw','Water/Dark','sweep',[],'u','fish');
F('Blossomkit,Florafox','Grass','fast',[24],'c','quad');
F('Tidalisk','Water/Dragon','sweep',[],'r','serpent');
F('Boltnut,Gearhulk','Electric/Steel','tank',[30],'u','golem');
F('Crabbit,Clawdron','Water;Water/Steel','phys',[28],'c','crab');
// ---- Region 3: Frostfell (135) ----
CUR_REGION=2;
F('Pinecub,Firbear,Timberursa','Grass;Grass;Grass/Steel','tank',[16,36],'s','quad');
F('Kindlet,Cinderowl,Pyrowl','Fire;Fire/Flying;Fire/Flying','spec',[16,36],'s','bird');
F('Floelet,Glacseal,Tusktide','Water;Water/Ice;Water/Ice','tank',[16,36],'s','quad',{legs:.6});
F('Snarlpup,Shadowolf','Dark','phys',[18],'c','quad');
F('Dashcoon,Rushcoon','Normal','fast',[20],'c','quad',{legs:.7});
F('Silkgrub,Silkpod,Silkmoth','Bug;Bug;Bug/Flying','spec',[7,10],'c','bug',{early:1});
F('Padling,Lilyhop,Lilydancer','Water/Grass','spec',[14,30],'c','plant;biped;biped');
F('Acornlet,Nutbrute,Leafshogun','Grass;Grass/Dark;Grass/Dark','phys',[14,30],'c','biped');
F('Swiftlet,Swiftail','Normal/Flying','fast',[22],'c','bird');
F('Psylet,Psychantress,Psyguardian','Psychic','spec',[20,30],'u','biped');
F('Pondskater,Eyewing','Bug/Water;Bug/Flying','spec',[22],'c','bug');
F('Shroomlet,Mycelord','Grass;Grass/Fighting','phys',[23],'c','plant;biped');
F('Lazlet,Rampsloth,Idleking','Normal','phys',[18,36],'u','quad');
F('Digbug,Ninjabug','Bug/Ground;Bug/Flying','fast',[20],'c','bug');
F('Echolet,Loudmouth,Boomvox','Normal','spec',[20,40],'c','biped');
F('Sumolet,Sumozan','Fighting','tank',[24],'c','biped');
F('Compassrock','Rock','wall',[],'c','golem');
F('Ribbonkit,Ribboncat','Normal','bal',[25],'c','quad');
F('Gemshade','Dark/Ghost','wall',[],'u','biped');
F('Jawsteel','Steel','phys',[],'u','biped');
F('Ironling,Ironplate,Ironfort','Steel/Rock','tank',[32,42],'u','quad');
F('Zenlet,Zenmaster','Fighting/Psychic','bal',[37],'c','biped');
F('Sparkpup,Stormhound','Electric','fast',[26],'c','quad');
F('Thornrose','Grass/Poison','spec',[],'u','plant');
F('Gulplet,Gorgemaw','Poison','tank',[26],'c','blob');
F('Fangfin,Razorshark','Water/Dark','sweep',[30],'c','fish');
F('Spoutlet,Leviaspout','Water','tank',[40],'c','fish');
F('Humpling,Volcamel','Fire/Ground','spec',[33],'c','quad');
F('Smoketurtle','Fire','tank',[],'u','turtle');
F('Bouncepig,Psypork','Psychic','spec',[32],'c','quad',{legs:.6});
F('Pitjaw,Sandvibe,Desertdrake','Ground;Ground/Dragon;Ground/Dragon','phys',[35,45],'u','crab;bug;drake');
F('Cactling,Cactusk','Grass;Grass/Dark','sweep',[32],'c','plant;biped');
F('Fluffwing,Cloudrake','Normal/Flying;Dragon/Flying','wall',[35],'c','bird');
F('Mongoclaw','Normal','sweep',[],'u','quad');
F('Fangviper','Poison','sweep',[],'u','serpent');
F('Lunarock','Rock/Psychic','spec',[],'u','star');
F('Solarock','Rock/Psychic','phys',[],'u','star');
F('Mudwhisker,Quakecat','Water/Ground','tank',[30],'c','fish');
F('Crawlet,Crawking','Water;Water/Dark','phys',[30],'c','crab');
F('Clayspin,Claycolossus','Ground/Psychic','wall',[36],'c','golem');
F('Fossilily,Lilytomb','Rock/Grass','wall',[40],'r','plant');
F('Clawfossil,Armorclaw','Rock/Bug','phys',[40],'r','crab');
F('Drabfin,Grandfin','Water','wall',[35],'r','fish;serpent');
F('Chamelurk','Normal','bal',[],'u','quad',{legs:.7});
F('Puppetshade,Hexdoll','Ghost','phys',[37],'c','floater');
F('Skullwisp,Gravewarden','Ghost','wall',[37],'c','floater;biped');
F('Palmwing','Grass/Flying','tank',[],'u','drake');
F('Doomclaw','Dark','sweep',[],'u','quad');
F('Frostling,Glaciron','Ice','bal',[42],'c','biped;golem');
F('Sealball,Sealroll,Walrusk','Ice/Water','tank',[32,44],'c','blob;blob;fish');
F('Relicfish','Water/Rock','tank',[],'r','fish');
F('Draglet,Shelldrake,Skydragon','Dragon;Dragon;Dragon/Flying','sweep',[30,50],'r','quad;turtle;drake');
F('Steelorb,Steelclaw,Steeltitan','Electric/Steel','phys',[20,45],'r','floater;crab;crab');
F('Granitus','Rock','wall',[],'L','golem');
F('Frostus','Ice','wall',[],'L','golem');
F('Ferrus','Steel','tank',[],'L','golem');
F('Aurawing','Dragon/Psychic','spec',[],'L','drake');
F('Azurewing','Dragon/Psychic','sweep',[],'L','drake');
F('Terravast','Ground','phys',[],'L','quad');
F('Leviathos','Water','spec',[],'L','fish');
F('Abyssion','Dragon/Flying','sweep',[],'L','serpent');
F('Wishstar','Steel/Psychic','bal',[],'M','star');
F('Cosmion','Psychic','sweep',[],'M','biped');
F('Yetling,Yetimaul','Ice/Fighting','phys',[32],'u','biped');
F('Snowpip,Frostwing','Ice/Flying','fast',[30],'c','bird');
F('Goatlet,Cragoat','Rock','phys',[28],'c','quad',{legs:1.2});
F('Hootlet,Gloomowl','Dark/Flying','spec',[26],'c','bird');
F('Pupfrost,Rimewolf','Ice','sweep',[30],'c','quad');
F('Gloomling,Wraithe','Ghost','spec',[32],'u','floater');
F('Shardlet,Prismite','Ice/Psychic','spec',[34],'u','star');
F('Tunnelpaw,Boremole','Ground/Steel','phys',[30],'c','mole');
F('Frostwyrm','Ice/Dragon','sweep',[],'r','serpent');
F('Borealux','Ice/Psychic','spec',[],'L','quad',{legs:1.3});

const SPECIES=[];const SP_BY={};
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

const HABITAT={bat:'roosts in dark caves',plant:'takes root in sunny clearings',crab:'scuttles along shores and riverbeds',jelly:'drifts with the currents',golem:'is often mistaken for a boulder',mole:'digs long tunnels underground',turtle:'carries its home on its back',star:'glows faintly on clear nights',drake:'soars over distant peaks',quad:'roams open fields',bird:'nests high in the treetops',bug:'hides among leaves and bark',blob:'rests in rocky hollows',fish:'swims in clear waters',serpent:'coils in remote places',floater:'drifts silently at dusk',biped:'wanders near settlements'};
const TYPE_LORE={Normal:'adapts to almost any home',Fire:'its body runs hot as embers',Water:'it can sense the tide',Grass:'it soaks up sunlight to grow',Electric:'static crackles in its fur',Ice:'its breath frosts the air',Fighting:'it trains from dawn to dusk',Poison:'its touch carries venom',Ground:'it burrows deep without tiring',Flying:'it rides the wind for hours',Psychic:'it reads the moods of others',Bug:'it works tirelessly with its kin',Rock:'its hide is hard as stone',Ghost:'it is said to whisper at night',Dragon:'ancient power sleeps within it',Dark:'it hunts by moonlight',Steel:'its body hums like metal'};
FAMILIES.forEach((f,fi)=>{
  const n=f.names.length;let seed=hashStr(f.names[0]);
  const pv=f.from?SP_BY[f.from]:null;
  let bst;
  if(pv)bst=[Math.min(545,pv.bst+(pv.stage===0?150:85))];
  else if(n===3) bst=f.early?[195,205,395]:f.rar==='s'?[318,405,530]:f.rar==='r'?[300,420,600]:[300,405,520];
  else if(n===2) bst=f.rar==='r'?[355,500]:f.rar==='u'?[340,490]:[320,470];
  else bst=[{c:400,u:455,r:540,L:620,M:600}[f.rar]];
  if(f.rar==='L'&&/Zephyrion|Glaciaris|Pyraxis|Stormmane|Embermane|Rainmane|Granitus|Frostus|Ferrus/.test(f.names[0]))bst=[580];
  if(/Psytron|Leviamar|Solaurex|Terravast|Leviathos|Abyssion/.test(f.names[0]))bst=[680];
  const rng=mulberry32(seed^0x9e37);
  const w=ARCH[f.arch].map(v=>v*(.88+rng()*.24));
  const plans=f.plan.split(';');
  const first=SPECIES.length;
  f.names.forEach((name,i)=>{
    const types=(f.types[i]||f.types[f.types.length-1]).split('/');
    const sw=w.reduce((a,b)=>a+b,0);
    const base=w.map(v=>Math.max(10,Math.round(bst[i]*v/sw)));
    const catchRate=f.rar==='L'||f.rar==='M'?3:f.rar==='r'||f.rar==='s'?45:pv?45:i===0?(f.rar==='u'?120:255):i===1?(f.rar==='u'?60:120):45;
    const sp={id:SPECIES.length,num:SPECIES.length+1,name,types,base,fam:fi,stage:pv?pv.stage+1:i,stages:pv?pv.stages+1:n,rar:f.rar,region:f.region,
      plan:plans[i]||plans[plans.length-1],early:!!f.early,seed:pv?pv.seed:seed,legs:f.legs||(pv?pv.legs:1),bst:bst[i],baseExp:Math.max(36,Math.round(bst[i]*bst[i]/1250)),catchRate,
      growth:(f.rar==='L'||f.rar==='M')?'slow':'mf',evo:null,prevo:pv?pv.id:(i>0?first+i-1:null)};
    if(pv&&!f.plan)sp.plan=pv.plan;
    const hab=HABITAT[sp.plan]||'lives in the wild';
    sp.desc=`${name} ${hab}. ${TYPE_LORE[types[0]][0].toUpperCase()+TYPE_LORE[types[0]].slice(1)}${types[1]?', and '+TYPE_LORE[types[1]]:''}.`;
    SPECIES.push(sp);SP_BY[name]=sp;
  });
  for(let i=0;i<n-1;i++) SPECIES[first+i].evo={to:first+i+1,lvl:f.evo[i]};
  if(pv)pv.evo={to:first,lvl:f.lvl};
});
const STARTERS=SPECIES.filter(s=>s.rar==='s'&&s.stage===0).map(s=>s.id);

// learnsets
function buildLearnset(sp){
  const r=mulberry32(sp.seed+7);const L=[];
  const add=(lv,name)=>{const m=MOVE_BY[name];if(m&&!L.some(e=>e[1]===m.id))L.push([lv,m.id]);};
  const phys=sp.base[1]>=sp.base[3];
  add(1,phys?'Bump':'Swipe');add(1,r()<.5?'Snarl Down':'Hard Stare');
  const pool=t=>t==='Normal'?['Quick Dash','Ram','Heavy Press','Rampage'].map(n=>MOVE_BY[n]):MOVES.filter(m=>m.type===t&&m.pow>0).sort((a,b)=>a.pow-b.pow);
  const stat=t=>MOVES.filter(m=>m.type===t&&m.pow===0);
  const [t1,t2]=sp.types;
  const lv1=(sp.rar==='s'||PARTNER_FAMS.has(sp.fam))?[7,11,19,30,41,52]:sp.early&&sp.stage<2?[1]:[5,11,19,30,41,52]; // starters learn their first type move at Lv7 (fair first rival battle)
  pool(t1).forEach((m,i)=>{if(i<lv1.length)add(lv1[i],m.name);});
  if(t2){[8,16,26,37,48].forEach((lv,i)=>{const p=pool(t2);if(p[i])add(lv,p[i].name);});}
  const s1=stat(t1);if(s1.length)add(sp.early&&sp.stage===1?7:14,s1[Math.floor(r()*s1.length)].name);
  if(t2){const s2=stat(t2);if(s2.length)add(23,s2[Math.floor(r()*s2.length)].name);}
  if(t1!=='Normal'&&t2!=='Normal')add(17,'Ram');
  add(27,phys?'Focus Up':'Brace');
  add(34,'Rest Up');
  L.sort((a,b)=>a[0]-b[0]);return L;
}
// The egg characters' partner Wyldkin follow the starter rule too (type move at Lv7).
const PARTNER_FAMS=new Set(['Pixelon','Boltnut','Steelorb','Batling','Bubbun','Puppetshade','Cinderpup','Duskit','Ashkit'].map(n=>(SPECIES.find(s=>s.name===n)||{}).fam));
SPECIES.forEach(sp=>sp.learn=buildLearnset(sp));

// ===================== MONSTER INSTANCES =====================
function expFor(sp,l){return sp.growth==='slow'?Math.floor(5*l*l*l/4):l*l*l;}
function calcStats(m){const sp=SPECIES[m.sid];m.stats=sp.base.map((b,i)=>i===0?Math.floor((2*b+m.ivs[i])*m.lvl/100)+m.lvl+10:Math.floor((2*b+m.ivs[i])*m.lvl/100)+5);}
let UID=Date.now()%100000;
// ---- gender: most Wyldkin are male or female; some are genderless; a few lines are one gender only (like Nidoran) ----
const SEX_LOCK=[[/^(barbelle|thornmare|thornqueen|nursebun|carebun|frostdiva|psychantress|lilydancer)$/i,'f'],[/^(barbuck|thornbuck|thornking)$/i,'m']];
function speciesSex(sp){for(const[rx,g] of SEX_LOCK)if(rx.test(sp.name))return g;
  if(sp.rar==='L'||sp.rar==='M')return'none';const pl=(typeof conceptOf==='function'&&conceptOf(sp).plan)||sp.plan;
  if(['orb','cube','crystal','star','jelly'].includes(pl)||/egg|pixel|orb$|sphere|prism|shard|compass|clay/i.test(sp.name))return'none';return null;}
function monGender(m){if(!m)return null;if(m.gender===undefined){const sx=speciesSex(SPECIES[m.sid]);m.gender=sx==='none'?null:sx||((((m.uid|0)*2654435761)>>>0)%2?'f':'m');}return m.gender;}
function makeMon(sid,lvl){
  const sp=SPECIES[sid];
  const m={uid:++UID,sid,lvl,exp:expFor(sp,lvl),ivs:[0,0,0,0,0,0].map(()=>Math.floor(Math.random()*32)),moves:[],status:null,slp:0,hp:0};
  {const sx=speciesSex(sp);m.gender=sx==='none'?null:sx||(Math.random()<.5?'f':'m');}
  const known=[];sp.learn.forEach(e=>{if(e[0]<=lvl&&!known.includes(e[1]))known.push(e[1]);});
  // pick up to 3 of the strongest attacks (favoring own types) plus the newest status move
  const sp_=SPECIES[sid];const dmg=known.filter(id=>MOVES[id].pow>0).sort((a,b)=>{const va=MOVES[a].pow*(sp_.types.includes(MOVES[a].type)?1.5:1),vb=MOVES[b].pow*(sp_.types.includes(MOVES[b].type)?1.5:1);return vb-va;});
  const pickD=[];const seenT=new Set();for(const id of dmg){if(pickD.length>=3)break;if(!seenT.has(MOVES[id].type)||dmg.length<=3){pickD.push(id);seenT.add(MOVES[id].type);}}
  for(const id of dmg){if(pickD.length>=3)break;if(!pickD.includes(id))pickD.push(id);}
  const stat=known.filter(id=>MOVES[id].pow===0);const pick=pickD.concat(stat.slice(-Math.max(1,4-pickD.length))).slice(0,4);
  m.moves=pick.map(id=>({id,pp:MOVES[id].pp}));
  calcStats(m);m.hp=m.stats[0];return m;
}
function monName(m){return m.nick||SPECIES[m.sid].name;}
function healMon(m){calcStats(m);m.hp=m.stats[0];m.status=null;m.slp=0;m.moves.forEach(s=>s.pp=MOVES[s.id].pp);}

// ===================== ITEMS =====================
const ITEMS={
  tonic:{name:'Tonic',price:200,kind:'heal',amt:20,desc:'Restores 20 HP.'},
  supertonic:{name:'Super Tonic',price:500,kind:'heal',amt:60,desc:'Restores 60 HP.'},
  cureall:{name:'Cure-All',price:350,kind:'cure',desc:'Cures any status problem.'},
  revive:{name:'Revival Herb',price:1000,kind:'revive',desc:'Revives a fainted Wyldkin to half HP.'},
  hypertonic:{name:'Hyper Tonic',price:900,kind:'heal',amt:200,desc:'Restores 200 HP.'},
  fulltonic:{name:'Full Tonic',price:1800,kind:'heal',amt:9999,desc:'Fully restores HP.'},
  repel:{name:'Repel',price:250,kind:'repel',steps:100,desc:'Keeps weaker wild Wyldkin away for 100 steps.'},
  maxrepel:{name:'Max Repel',price:500,kind:'repel',steps:250,desc:'Keeps weaker wild Wyldkin away for 250 steps.'},
  orb:{name:'Capture Orb',price:150,kind:'ball',mult:1,desc:'A device for catching wild Wyldkin.'},
  greatorb:{name:'Great Orb',price:450,kind:'ball',mult:1.5,desc:'A better orb with a higher catch rate.'},
  ultraorb:{name:'Ultra Orb',price:900,kind:'ball',mult:2,desc:'A high-performance orb with an excellent catch rate.'},
};
const ITEM_ORDER=['orb','greatorb','ultraorb','tonic','supertonic','hypertonic','fulltonic','cureall','revive','repel','maxrepel'];
const STATUS_TAG={brn:'BRN',psn:'PSN',par:'PAR',slp:'SLP',frz:'FRZ'};
const STATUS_COL={brn:'#e86030',psn:'#a050b8',par:'#d8b020',slp:'#8890a0',frz:'#60b8e0'};
