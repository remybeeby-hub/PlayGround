const $ = (s) => document.querySelector(s);
const promptInput = $('#prompt-input');
const traitDefs = [
  ['identity','◇','IDENTITY'],['age','◷','AGE'],['hair','✿','HAIR'],['eyes','◉','EYES'],['outfit','♧','SIGNATURE LOOK'],['vibe','✧','OVERALL VIBE']
];
const palettes = {
  hair:[['#56466f','#382f53','midnight plum'],['#e7d2a4','#c7a96d','honey blonde'],['#d98d9a','#b96279','rose pink'],['#8eaf9e','#608877','sage green'],['#394c73','#27334f','ocean blue'],['#d6d4e5','#aaa7c5','moon silver'],['#c86d50','#9f493b','copper'],['#433a3a','#2d282f','espresso']],
  eyes:[['#78a994','#4a7c72','moss green'],['#8a77c5','#604ea0','amethyst'],['#5482b0','#365e91','rainy blue'],['#c98764','#a45f46','amber'],['#b57488','#8d526e','rose'],['#53666a','#344c55','storm grey']],
  outfit:[['#bba8e9','#8068c1','starlight layers'],['#a9c8b3','#698e79','garden cottagecore'],['#f1c0c3','#cf8898','soft pink streetwear'],['#7c85ad','#4d557b','midnight academy'],['#e8c996','#bd9662','sunny vintage'],['#9bcad0','#61a3af','sky sailor uniform'],['#738096','#44505f','hoodie streetwear'],['#9b7462','#66483e','fantasy armor'],['#d2b8d5','#907598','formal elegance']],
  vibes:['dreamy & a little mischievous','gentle, with hidden courage','quietly magnetic','sunshine with a secret','curious about everything','chaotic good, obviously','soft-hearted daydreamer','cool as a midnight breeze']
};
const names=['Lumi Starling','Mika Sol','Nori Bell','Ari Moon','Yuna Vale','Kiko Bloom','Sora Finch','Mina Reverie','Hana Wisp','Rumi Day'];
const secrets=['Keeps a tiny constellation map folded inside their sleeve.','Has a secret stash of caramel sweets for rainy days.','Talks to the moon when nobody else is listening.','Once befriended a ghost. They still send postcards.','Can remember every dream they have ever had.','Leaves little notes of encouragement in library books.','Collects shiny things that remind them of home.'];
const accessories=['✦','♡','☾','❀','✧','♧'];
let character, revision=0, toastTimer;
let manualOverrides={};

function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let n=seed>>>0;return()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function pick(arr,r){return arr[Math.floor(r()*arr.length)]}
function chooseColor(kind,r){const p=pick(palettes[kind],r);return {main:p[0],shade:p[1],label:p[2]}}
function contains(text,words){return words.some(w=>new RegExp(`(^|[^a-z])${w}([^a-z]|$)`,'i').test(text))}
function lastMatch(text,entries){let result=null,position=-1,length=-1;for(const [terms,value] of entries)for(const term of terms){const match=new RegExp(`(^|[^a-z])${term}([^a-z]|$)`,'gi');let found;while((found=match.exec(text))){const start=found.index+found[1].length;if(start>position||(start===position&&term.length>length)){position=start;length=term.length;result=value}}}return result}
function colorFromPalette(kind,label){const found=palettes[kind].find(x=>x[2]===label);return found?{main:found[0],shade:found[1],label:found[2]}:null}
function colorTerms(text,entries,features){const matches=[];for(const [terms,label] of entries)for(const term of terms){const escaped=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');for(const feature of features){const re=new RegExp(`\\b${escaped}(?:[- ](?:colored|colour|haired|eyed))?(?:\\s+[a-z-]+){0,3}\\s+(?:${feature})\\b|\\b${feature}\\s+(?:is\\s+|of\\s+)?${escaped}\\b`,'gi');let found;while((found=re.exec(text)))matches.push({label,position:found.index+found[0].length})}}matches.sort((a,b)=>a.position-b.position);return matches.length?matches[matches.length-1].label:null}
function makeCharacter(text,seedOffset=0){
  const seed=hash(text.toLowerCase()+':'+seedOffset),r=rng(seed),t=text.toLowerCase();
  let hair=chooseColor('hair',r),eyes=chooseColor('eyes',r),outfit=chooseColor('outfit',r);
  const hairColors=[[['silver','white','gray','grey'],'moon silver'],[['pink','rose'],'rose pink'],[['blue','navy','cyan'],'ocean blue'],[['green','sage'],'sage green'],[['blonde','blond','golden','honey'],'honey blonde'],[['red','ginger','copper'],'copper'],[['black','dark','brown','brunette','espresso'],'espresso']];
  const eyeColors=[[['green','emerald'],'moss green'],[['purple','violet'],'amethyst'],[['blue','azure'],'rainy blue'],[['brown','amber','gold'],'amber'],[['pink','rose'],'rose'],[['grey','gray','silver'],'storm grey']];
  const explicitHair=colorTerms(t,hairColors,['hair','locks','curls','braids','locs','dreadlocks','ponytail','mohawk','afro']);
  const explicitEyes=colorTerms(t,eyeColors,['eyes','irises','gaze']);
  const explicitFacialHair=colorTerms(t,hairColors,['beard','moustache','mustache','facial hair']);
  if(explicitHair)hair=colorFromPalette('hair',explicitHair);
  if(explicitEyes)eyes=colorFromPalette('eyes',explicitEyes);
  const outfitMap=[[['witch','wizard','magic','spell'],'starlight layers'],[['forest','flower','garden','plant'],'garden cottagecore'],[['cyberpunk','cyber','neon city','punk'],'midnight academy'],[['pink outfit','pink clothes','pink jacket','pink dress','cute','kawaii'],'soft pink streetwear'],[['ocean outfit','sailor','sea','mermaid'],'sky sailor uniform'],[['vintage','retro','record'],'sunny vintage'],[['hoodie','sweatshirt','streetwear'],'hoodie streetwear'],[['armor','armour','knight','paladin','fantasy warrior'],'fantasy armor'],[['formal','ball gown','evening gown','tuxedo','diplomat'],'formal elegance']];
  const outfitLabel=lastMatch(t,outfitMap);
  if(outfitLabel)outfit=colorFromPalette('outfit',outfitLabel);
  const clothingColors=[[['green','sage'],'#789d79','#547456'],[['pink','rose'],'#e58eaa','#bd587e'],[['red','crimson','scarlet'],'#c9575d','#923b48'],[['blue','navy','cyan'],'#6498c7','#41688f'],[['black','charcoal'],'#45434f','#292832'],[['purple','violet'],'#9a77bb','#6e508e'],[['yellow','gold','cream','beige'],'#e8c879','#bd9850'],[['white','silver'],'#eee9e4','#b9b4c0'],[['brown','chocolate'],'#9a674e','#684431'],[['orange','coral'],'#e88d56','#b95d38'],[['teal','turquoise'],'#55aaa4','#367b7c']];
  const explicitOutfitColor=colorTerms(t,clothingColors.map(([terms])=>[terms,terms[0]]),['clothes','clothing','outfit','jacket','dress','coat','shirt','uniform','sweater','robe','wear','hoodie','armor','armour']);
  const outfitColor=clothingColors.find(([terms])=>terms.includes(explicitOutfitColor));
  if(outfitColor)outfit={...outfit,main:outfitColor[1],shade:outfitColor[2]};
  const promptedHairStyle=lastMatch(t,[[['dreadlocks','dreadlocked','locs'],'dreadlocks'],[['braids','braided'],'braided hair'],[['twin-tail','twin tail','pigtails','pigtail'],'twin tails'],[['afro'],'afro'],[['curly','curls'],'curly hair'],[['ponytail','pony tail'],'ponytail'],[['bun','topknot'],'bun'],[['mohawk'],'mohawk'],[['bald','shaved head','shaved'],'bald'],[['short hair','pixie','buzz cut','boyish','undercut'],'short crop'],[['long hair','flowing'],'long flowing hair'],[['bob','chin-length'],'neat little bob']]);
  const hairStyle=promptedHairStyle||pick(['soft wavy bob','long flowing hair','neat little bob','playful twin tails','wind-tousled layers'],r);
  const mood=contains(t,['sleepy','shy','quiet','gentle'])?'softly thoughtful':contains(t,['fearless','brave','bold','warrior'])?'fearlessly kind':contains(t,['mysterious','secret','mystery'])?'delightfully mysterious':contains(t,['chaos','mischief','clever','comeback'])?'mischief in human form':pick(palettes.vibes,r);
  const named=text.match(/\b(?:named|called|name is)\s+([\p{L}][\p{L}'-]*(?:\s+[\p{L}][\p{L}'-]*)?)/iu);
  const first=pick(names,r).split(' ')[0];
  const name=named?named[1].trim().slice(0,30):contains(t,['witch'])?'Lumi Starling':contains(t,['cloud'])?'Momo Nimbus':contains(t,['courier'])?'Mika Rush':contains(t,['forest'])?'Hana Fern':`${first} ${pick(['Starling','Moon','Vale','Bloom','Wisp','Sol'],r)}`;
  const secret=contains(t,['cat'])?'Has a rotating cast of neighborhood cats who think they are the boss.':contains(t,['star','space','moon','stargaz'])?pick(['Knows the names of all 88 constellations. Only tells the stars.','Keeps a jar of fallen stars under the bed. One still twinkles.'],r):contains(t,['tea'])?'Has a secret blend of tea that tastes like your happiest memory.':pick(secrets,r);
  const identityControl=$('#identity-control')?.value||'';
  const ageControl=$('#age-control')?.value||'';
  const promptIdentity=lastMatch(t,[[['nonbinary','non-binary','genderfluid','enby','they/them'],'nonbinary'],[['female','woman','girl','sister','she/her'],'female'],[['male','man','boy','brother','he/him'],'male']]);
  const promptAge=contains(t,['young adult','college student','twenties'])?'young adult':lastMatch(t,[[['middle-aged','middle aged'],'middle-aged'],[['teenager','teen','high school'],'teen'],[['elder','elderly','old'],'elder'],[['adult','grown'],'adult']]);
  const identity=identityControl||promptIdentity||pick(['female','male','nonbinary'],r);
  const age=ageControl==='middle aged'?'middle-aged':ageControl||promptAge||pick(['teen','young adult','adult'],r);
  const skinChoice=lastMatch(t,[[['deep brown skin','dark skin','dark-skinned'],'#7f4d38'],[['warm brown skin','brown skin','tan skin','bronze skin'],'#a96f50'],[['olive skin'],'#b98461'],[['pale skin','light skin','fair skin'],'#efd2bd']]);
  const skin=skinChoice||pick(['#f4cbb8','#e5b29b','#f2d5bd','#c88f77','#d9a68e','#a96f50','#7f4d38'],r);
  const build=lastMatch(t,[[['muscular','athletic','strong','broad'],'athletic'],[['slim','slender','thin','petite'],'slender'],[['heavy','curvy','stocky'],'stocky']])||pick(['balanced','slender','athletic'],r);
  const expression=lastMatch(t,[[['smile','happy','cheerful','joyful'],'smiling'],[['sad','melancholy','tired'],'soft'],[['angry','serious','stern'],'focused'],[['mischief','smirk','comeback','clever'],'smirking']])||pick(['calm','smiling','smirking','soft'],r);
  const realism=contains(t,['realistic','lifelike','human','photorealistic','photo realistic'])||identity==='male';
  const locks={identity:!!(identityControl||promptIdentity),age:!!(ageControl||promptAge),hair:!!explicitHair||!!promptedHairStyle,eyes:!!explicitEyes||contains(t,['eyes']),outfit:!!outfitLabel||!!explicitOutfitColor,vibe:contains(t,['vibe','personality','temperament'])};
  return {seed,name,story:'',promptText:text,tagline:pick(['Little magic, big opinions.','A tiny universe of their own.','Definitely up to something lovely.','The plot twist you needed.','A heart full of side quests.'],r),identity,age,build,expression,realism,hair,eyes,outfit,vibe:mood,secret,hairStyle,accessory:pick(accessories,r),skin,features:{freckles:contains(t,['freckles','freckled']),glasses:contains(t,['glasses','spectacles']),scar:contains(t,['scar','scarred']),beautyMark:contains(t,['beauty mark','mole']),beard:contains(t,['beard','bearded','facial hair']),moustache:contains(t,['moustache','mustache','moustached','mustached']),facialHairColor:explicitFacialHair?colorFromPalette('hair',explicitFacialHair):hair,earrings:contains(t,['earrings','ear rings','pierced'])},background:pick([['#eee9ff','#f8e9ef'],['#e2eff1','#f5ede3'],['#f7e9de','#f2e7fa'],['#e9efe5','#f8eedf']],r),locks}
}
function generateStory(){
  const c=character;
  const version=(c.storyVersion||0)+1;
  const r=rng((c.seed+version*2654435761)>>>0);
  const prompt=(c.promptText||promptInput.value).toLowerCase();
  const worlds=[
    {match:['star','space','moon','stargaz'],place:'the quiet observatory',scene:'night sky',habits:['maps constellations on any scrap of paper','collects tiny things that fell from the sky','stays up late to make wishes for strangers']},
    {match:['forest','flower','garden','plant'],place:'the old forest',scene:'morning garden',habits:['knows which flowers bloom before sunrise','leaves small gifts for the forest animals','can find a path home by following the moss']},
    {match:['tea','cafe','coffee'],place:'a tucked-away little teashop',scene:'tea break',habits:['remembers everyone’s favorite tea','turns quiet afternoons into tiny celebrations','keeps a warm cup ready for a friend']},
    {match:['cyber','neon','courier','city'],place:'the neon-lit city',scene:'late-night errand',habits:['takes the scenic route, even when they are in a hurry','knows every shortcut between rooftops','makes time to help every stray cat they meet']},
    {match:['sea','ocean','sailor','mermaid'],place:'the harbor',scene:'changing tide',habits:['collects stories from people coming ashore','can tell the weather by the color of the waves','leaves a little good-luck charm on every boat']},
    {match:['witch','wizard','magic','spell'],place:'a crooked little tower',scene:'moonlit spell',habits:['keeps a notebook of spells that almost worked','turns everyday chores into small enchantments','saves their gentlest magic for helping friends']}
  ];
  const world=worlds.find(item=>contains(prompt,item.match))||{place:'their favorite corner of town',scene:'ordinary day',habits:['finds wonder in the smallest details','always has a clever answer and a kind heart','turns unexpected detours into the best stories']};
  const name=c.name;
  const first=pick([
    `In ${world.place}, ${name} is known for the way they ${pick(world.habits,r)}.`,
    `Every good story in ${world.place} seems to begin with ${name} and an idea that was just a little too bold.`,
    `${name} never planned to become a local legend; they only meant to ${pick(world.habits,r)}.`
  ],r);
  const second=pick([
    `With ${c.hair.label} hair and a ${c.outfit.label} look, they bring their ${c.vibe} spirit to every ${world.scene}.`,
    `People come for the ${c.hair.label} hair and memorable ${c.outfit.label} style, but stay for that ${c.vibe} way of seeing the world.`,
    `A ${c.outfit.label} outfit, ${c.hair.label} hair, and a ${c.vibe} heart make ${name} hard to forget.`
  ],r);
  const secret=c.secret.charAt(0).toLowerCase()+c.secret.slice(1);
  const third=pick([`Their little secret: ${secret}`,`After all the adventures, ${name} still treasures one thing most: ${secret}`,`And when the day is done, ${secret}`],r);
  c.storyVersion=version;
  c.story=[first,second,third].join(' ');
  $('#character-story').textContent=c.story;
  $('#story-btn').textContent='Dream up another story';
  notify('A new little story, made just for them ✨');
}

function hairBack(c){
 const h=c.hair.main,hs=c.hair.shade,style=c.hairStyle;
 let back=style==='bald'||style==='mohawk'?'<path d=""/>':style==='short crop'?`<path d="M97 162Q82 76 157 64Q233 63 233 162L222 207Q210 180 204 146Q159 165 108 145L103 203Z" fill="${hs}" stroke="#403647" stroke-width="3"/>`:style==='afro'?`<path d="M87 176Q65 144 77 110Q76 73 111 71Q129 50 158 63Q187 49 207 72Q243 72 242 110Q259 145 234 178L229 254Q214 276 195 257L122 260Q99 276 88 250Z" fill="${hs}" stroke="#403647" stroke-width="3"/>`:`<path d="M91 166Q76 75 157 64Q243 63 237 165L231 270Q210 294 194 265L119 271Q93 252 91 166Z" fill="${hs}" stroke="#403647" stroke-width="3" stroke-linejoin="round"/>`;
 if(style.includes('twin'))back+=`<path d="M105 107 Q62 86 55 144 Q56 196 95 207 L115 179Z M218 105 Q266 83 274 144 Q272 196 231 208 L211 176Z" fill="${h}" stroke="#403647" stroke-width="3"/><path d="M67 146Q74 166 94 176 M260 145Q251 166 232 177" fill="none" stroke="${hs}" stroke-width="5" stroke-linecap="round"/>`;
 if(style.includes('long')||style==='dreadlocks'||style==='braided hair')back+=`<path d="M100 138 Q75 221 98 292 Q110 309 122 287 L131 204 M215 136 Q246 221 226 291 Q215 307 202 286 L191 205" fill="${h}" stroke="#403647" stroke-width="3"/>`;
 if(style==='dreadlocks')back+=`<path d="M107 126Q88 173 104 235M124 111Q108 168 124 237M143 100Q131 160 145 237M163 99Q156 164 164 239M183 104Q186 170 181 238M204 118Q218 171 201 235" fill="none" stroke="${hs}" stroke-width="7" stroke-linecap="round"/><path d="M107 126Q88 173 104 235M124 111Q108 168 124 237M143 100Q131 160 145 237M163 99Q156 164 164 239M183 104Q186 170 181 238M204 118Q218 171 201 235" fill="none" stroke="${h}" stroke-width="3" stroke-linecap="round"/>`;
  if(style==='braided hair')back+=`<path d="M104 136Q82 188 105 247Q113 272 103 292M216 136Q238 188 215 247Q207 272 217 292M124 128Q111 176 127 224Q140 263 127 310M196 128Q209 176 193 224Q180 263 193 310" fill="none" stroke="${hs}" stroke-width="10" stroke-linecap="round"/><path d="M104 136Q82 188 105 247Q113 272 103 292M216 136Q238 188 215 247Q207 272 217 292M124 128Q111 176 127 224Q140 263 127 310M196 128Q209 176 193 224Q180 263 193 310" fill="none" stroke="${h}" stroke-width="6" stroke-linecap="round"/><path d="M104 148L114 158L104 168L114 178M216 148L206 158L216 168L206 178M124 140L134 150L124 160L134 170M196 140L186 150L196 160L186 170" fill="none" stroke="#f9edf0" stroke-opacity=".45" stroke-width="2"/>`;
  return back;
}
function hairFront(c){
 const h=c.hair.main,hs=c.hair.shade,style=c.hairStyle;
 let shape=style==='bald'?'<path d=""/>':style==='mohawk'?`<path d="M119 117Q119 73 137 52Q160 27 183 52Q201 73 201 117Q180 104 160 113Q140 104 119 117Z" fill="${h}" stroke="#403647" stroke-width="3"/><path d="M137 108L145 61M160 103L160 43M183 108L175 61" fill="none" stroke="${hs}" stroke-width="4" stroke-linecap="round"/>`:style==='short crop'?`<path d="M93 130Q86 76 160 72Q227 72 230 130Q205 108 184 125Q159 99 143 128Q116 109 93 143Z" fill="${h}" stroke="#403647" stroke-width="3"/>`:style==='afro'?`<path d="M91 142Q76 102 101 82Q121 60 146 73Q168 55 193 75Q223 73 233 105Q242 125 229 147Q211 126 197 126Q179 144 168 124Q146 107 130 134Q110 114 91 148Z" fill="${h}" stroke="#403647" stroke-width="3"/>`:`<path d="M91 137Q81 70 157 67Q233 66 237 138Q215 111 195 125Q179 143 168 124Q146 107 130 134Q110 114 91 148Z" fill="${h}" stroke="#403647" stroke-width="3"/>`;
 const curlDetails=style==='curly hair'||style==='afro'?`<path d="M98 108Q103 94 111 106M117 88Q124 77 132 91M145 83Q152 70 159 84M173 85Q181 73 188 89M200 94Q209 83 216 101" fill="none" stroke="${hs}" stroke-width="4" stroke-linecap="round"/>`:'';
 if(style==='bald')return '';
 return shape+curlDetails+`<path d="M105 94Q128 75 151 77" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="5" stroke-linecap="round"/>`;
}
function outfitSvg(c){
 const col=c.outfit.main,shade=c.outfit.shade,label=c.outfit.label;
 const base=`<path d="M120 262Q132 249 145 247L160 261L176 247Q191 250 202 262L227 290Q216 303 198 296L194 372L124 372L120 296Q103 304 92 290Z" fill="${col}" stroke="#443849" stroke-width="3"/><path d="M145 249L160 270L176 249L187 259L173 286L160 277L148 286L134 259Z" fill="#fff5ed" stroke="#443849" stroke-width="2.5"/>`;
 const details=label==='sky sailor uniform'?`<path d="M139 251L160 281L181 251L198 271L177 291L160 282L143 291L122 271Z" fill="#52628e" stroke="#443849" stroke-width="2"/><path d="M160 282L149 296L160 307L171 296Z" fill="#ef91a5" stroke="#443849" stroke-width="1.5"/><circle cx="160" cy="315" r="3" fill="#fff4d7"/><path d="M131 329Q160 339 188 329" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>`:label==='midnight academy'?`<path d="M145 250L160 270L176 250L183 261L174 288L160 277L146 288L137 261Z" fill="#f7f1e8" stroke="#443849" stroke-width="2"/><path d="M160 278L154 296L160 303L166 296Z" fill="#d5b66e"/><path d="M127 280L145 291L140 343M193 280L175 291L180 343" fill="none" stroke="${shade}" stroke-width="3"/><circle cx="177" cy="315" r="2.5" fill="#f7e3a8"/>`:label==='garden cottagecore'?`<path d="M145 251L160 272L176 251L185 260L172 286L160 278L148 286L135 260Z" fill="#f6eedb" stroke="#443849" stroke-width="2"/><path d="M133 319Q142 307 150 318Q144 327 133 319ZM187 340Q176 328 168 339Q175 348 187 340Z" fill="none" stroke="#527c66" stroke-width="3"/><path d="M137 319L148 331M182 338L171 350" stroke="#527c66" stroke-width="2"/>`:label==='soft pink streetwear'?`<path d="M145 250L160 272L176 250L185 260L173 286L160 278L148 286L136 260Z" fill="#fff2f3" stroke="#443849" stroke-width="2"/><path d="M160 280L160 365M131 321Q160 329 189 321" fill="none" stroke="${shade}" stroke-width="3"/><circle cx="160" cy="307" r="3" fill="#fff5e8"/><circle cx="160" cy="337" r="2.5" fill="#fff5e8"/>`:label==='sunny vintage'?`<path d="M145 249L160 267L176 249L186 260L173 282L160 276L147 282L134 260Z" fill="#f4dfbb" stroke="#443849" stroke-width="2"/><path d="M143 289Q160 300 177 289" fill="none" stroke="#b96e5c" stroke-width="4"/><path d="M129 329Q160 337 191 329" fill="none" stroke="#fff4dd" stroke-width="3"/>`:label==='hoodie streetwear'?`<path d="M138 248Q160 265 182 248L195 266L176 284L160 275L144 284L125 266Z" fill="#657184" stroke="#443849" stroke-width="2.5"/><path d="M160 284L160 365M137 314Q160 323 183 314" fill="none" stroke="#3f4a5a" stroke-width="3"/><circle cx="160" cy="298" r="2.5" fill="#dbe4ef"/>`:label==='fantasy armor'?`<path d="M127 259L145 247L160 270L175 247L193 259L183 282L160 273L137 282Z" fill="#b79a78" stroke="#443849" stroke-width="2.5"/><path d="M119 286L142 296L137 354M201 286L178 296L183 354" fill="#8f7a65" stroke="#443849" stroke-width="2"/><path d="M130 320L190 320M160 292L160 363" fill="none" stroke="#dfc28e" stroke-width="3"/><circle cx="160" cy="315" r="5" fill="#6d5e67"/>`:label==='formal elegance'?`<path d="M145 250L160 272L176 250L187 261L173 290L160 279L147 290L133 261Z" fill="#f8f2e8" stroke="#443849" stroke-width="2.2"/><path d="M160 279L154 296L160 304L166 296Z" fill="#806b8c"/><path d="M126 294L160 284L194 294L181 372L139 372Z" fill="none" stroke="#fff" stroke-opacity=".72" stroke-width="3"/>`:`<path d="M160 277L154 293L160 300L166 293Z" fill="${shade}"/><path d="M125 319Q160 329 194 318" fill="none" stroke="#fff" stroke-opacity=".48" stroke-width="4"/><path d="M130 347Q160 356 190 347" fill="none" stroke="${shade}" stroke-opacity=".5" stroke-width="3"/><circle cx="160" cy="311" r="3" fill="#fff4d7"/>`;
 return base+details+`<path d="M103 286L119 278M217 286L201 278" stroke="${shade}" stroke-width="5" stroke-linecap="round"/>`;
}
function renderArt(c){
  const h=c.hair.main,eye=c.eyes.main;
  const male=c.identity==='male';
  const realism=c.realism?1:0;
  const jaw=c.build==='stocky'?'M103 142Q103 111 160 111Q218 111 217 146L213 204Q205 239 160 247Q115 239 107 204Z':male?'M103 142Q103 111 160 111Q218 111 217 146L210 205Q202 237 160 247Q118 237 110 205Z':'M103 142Q103 111 160 111Q218 111 217 146L211 199Q204 241 160 247Q116 240 109 199Z';
  const mouth=c.expression==='smiling'?'M150 218Q160 228 171 217':c.expression==='smirking'?'M151 218Q165 228 173 214':c.expression==='soft'?'M154 220Q160 223 166 220':'M153 219Q160 224 167 218';
  const brow=male?'M109 164Q128 156 149 164M171 164Q193 155 211 165':'M111 168Q128 154 148 166M171 166Q191 154 209 168';
  const ageMarks=c.age==='elder'?'<path d="M119 189Q126 194 133 190M187 190Q194 194 201 189" fill="none" stroke="#9a7d72" stroke-width="1.5"/><path d="M125 136Q132 132 139 136M181 136Q188 132 195 136" fill="none" stroke="#9a7d72" stroke-width="2"/>':c.age==='middle-aged'?'<path d="M124 195Q130 197 136 194M184 194Q190 197 196 195" fill="none" stroke="#b18d7c" stroke-width="1.5"/>':'';
  const stubble=male&&(c.age==='adult'||c.age==='middle-aged'||c.age==='elder')?'<path d="M115 204Q126 238 160 248Q194 238 205 204Q196 246 160 254Q124 246 115 204Z" fill="#594450" opacity=".10"/>':'';
  const facialDetails=`${c.features?.freckles?'<g fill="#9d6559" opacity=".78"><circle cx="117" cy="198" r="1.8"/><circle cx="124" cy="201" r="1.5"/><circle cx="131" cy="199" r="1.7"/><circle cx="139" cy="202" r="1.3"/><circle cx="181" cy="202" r="1.4"/><circle cx="189" cy="199" r="1.7"/><circle cx="197" cy="201" r="1.5"/><circle cx="204" cy="198" r="1.8"/></g>':''}${c.features?.scar?'<path d="M193 185L205 195" fill="none" stroke="#a95e5c" stroke-width="2.5"/><path d="M194 184L205 194" fill="none" stroke="#f2b9a8" stroke-width="1"/>':''}${c.features?.beautyMark?'<circle cx="197" cy="207" r="2.2" fill="#704346"/>':''}${c.features?.glasses?'<g fill="none" stroke="#493946" stroke-width="3"><path d="M108 166Q130 158 151 168L148 187Q145 197 131 197Q117 196 114 185Z"/><path d="M169 168Q190 158 212 166L206 185Q203 196 189 197Q175 197 172 187Z"/><path d="M150 172Q160 168 170 172"/></g>':''}${c.features?.moustache?`<path d="M153 211Q160 205 167 211Q164 218 160 216Q156 218 153 211Z" fill="${c.features.facialHairColor?.main||h}" stroke="#493946" stroke-width="1.5"/>`:''}${c.features?.beard?`<path d="M119 205Q126 238 160 248Q194 238 201 205Q194 252 160 260Q126 252 119 205Z" fill="${c.features.facialHairColor?.main||h}" opacity=".82" stroke="#493946" stroke-width="2"/><path d="M145 216Q160 224 175 216" fill="none" stroke="#594450" stroke-width="2"/>`:''}${c.features?.earrings?'<g fill="#e8c96d" stroke="#7c6545" stroke-width="1"><circle cx="96" cy="189" r="5"/><circle cx="224" cy="189" r="5"/></g>':''}`;
  return `<svg viewBox="0 0 320 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Portrait of ${c.name}, ${c.identity}, ${c.age}"><g stroke-linecap="round" stroke-linejoin="round">${outfitSvg(c)}<path d="M144 224L143 259Q160 276 177 258L176 223Z" fill="${c.skin}" stroke="#594450" stroke-width="2.5"/><ellipse cx="96" cy="174" rx="12" ry="17" fill="${c.skin}" stroke="#594450" stroke-width="2.5"/><ellipse cx="224" cy="174" rx="12" ry="17" fill="${c.skin}" stroke="#594450" stroke-width="2.5"/>${hairBack(c)}<path d="${jaw}" fill="${c.skin}" stroke="#594450" stroke-width="${realism?2.3:3}"/><path d="M113 172Q130 158 148 172Q145 190 131 191Q116 189 113 172Z" fill="#fffdf8"/><path d="M171 172Q189 158 207 172Q204 190 189 191Q174 189 171 172Z" fill="#fffdf8"/><ellipse cx="132" cy="178" rx="${male?6.5:7}" ry="${male?9:11}" fill="${eye}"/><ellipse cx="190" cy="178" rx="${male?6.5:7}" ry="${male?9:11}" fill="${eye}"/><ellipse cx="134" cy="174" rx="2.8" ry="4" fill="white"/><ellipse cx="192" cy="174" rx="2.8" ry="4" fill="white"/><path d="${brow}" fill="none" stroke="#493946" stroke-width="${male?4.5:4}"/><path d="M153 200Q160 204 165 200" fill="none" stroke="#b67a79" stroke-width="${realism?1.7:2}"/><path d="${mouth}Q163 213 157 215Q153 215 150 218Z" fill="#bd6f78"/>${ageMarks}${stubble}<path d="M119 202Q130 207 141 202M180 202Q191 207 201 202" fill="none" stroke="#df9298" stroke-opacity=".65" stroke-width="5"/>${hairFront(c)}${facialDetails}<circle cx="223" cy="126" r="11" fill="#fff1d2" stroke="#594450" stroke-width="2.5"/><text x="223" y="130" text-anchor="middle" font-size="12" fill="#b98b52">${c.accessory}</text><path d="M117 247Q124 260 137 264M203 246Q196 259 184 264" fill="none" stroke="${h}" stroke-width="8"/></g></svg>`;
}

function render(){
 const c=character;$('#character-art').innerHTML=renderArt(c);$('#character-name').textContent=c.name;$('#character-tagline').textContent=c.tagline;$('#character-secret').textContent=c.secret;$('#persona-number').textContent=String(c.seed%9000+1000);
 const stage=$('#portrait-stage');stage.style.background=`linear-gradient(145deg,${c.background[0]},${c.background[1]})`;
 $('#traits-list').innerHTML=traitDefs.map(([key,icon,label])=>`<div class="trait-row"><span class="trait-icon">${icon}</span><div class="trait-copy"><span class="trait-label">${label}</span><span class="trait-value">${({identity:c.identity,age:c.age,hair:`${c.hair.label} · ${c.hairStyle}`,eyes:c.eyes.label,outfit:c.outfit.label,vibe:c.vibe})[key]}</span></div><button class="trait-reroll" data-trait="${key}" title="Try another ${label.toLowerCase()}" aria-label="Try another ${label.toLowerCase()}">↻</button></div>`).join('');
 $('#save-btn').classList.toggle('saved',loadCollection().some(x=>x.seed===c.seed&&x.name===c.name));$('#save-btn').innerHTML=$('#save-btn').classList.contains('saved')?'<span>♥</span> Saved':'<span>♡</span> Save';
}
function loadCollection(){try{return JSON.parse(localStorage.getItem('persona-collection')||'[]')}catch{return[]}}
function saveCollection(items){localStorage.setItem('persona-collection',JSON.stringify(items));renderCollection()}
function renderCollection(){const items=loadCollection();$('#collection-count').textContent=items.length;$('#saved-total').textContent=items.length;const list=$('#collection-list');if(!items.length){list.innerHTML='<div class="collection-empty"><span>✧</span><div><b>A universe starts with one.</b><p>Save a character to see them here.</p></div></div>';return}list.innerHTML=items.map((c,i)=>`<button class="saved-card" data-load="${i}"><span class="saved-thumb" style="background:linear-gradient(145deg,${c.background[0]},${c.background[1]})">${renderArt(c)}</span><span><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.hair.label)} hair · ${escapeHtml(c.vibe)}</small></span><span class="remove-saved" data-remove="${i}" title="Remove character">×</span></button>`).join('')}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function notify(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
async function generate(offset=0){
  const text=promptInput.value.trim();
  if(!text){notify('Give your character a little spark first ✨');promptInput.focus();return}
  if(!offset)manualOverrides={};
  revision+=offset||1;

  const local=makeCharacter(text,revision);
  if(offset){
    if($('#identity-control')?.value)delete manualOverrides.identity;
    if($('#age-control')?.value)delete manualOverrides.age;
    Object.assign(local,manualOverrides);
  }
  character=local;
  render();
  $('#canvas-status').textContent='YOUR CHARACTER';

  const button=$('#generate-btn');
  const previous=button.innerHTML;
  button.disabled=true;
  button.innerHTML='<span class="btn-sparkle">✦</span><span>Dreaming with AI…</span><span class="btn-arrow">↗</span>';
  $('#canvas-status').textContent='AI DREAMING';
  try{
    const response=await fetch('/api/generate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:text})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'The AI could not finish this character.');

    const ai=makeCharacter(data.visualPrompt||text,revision);
    ai.name=(data.name||ai.name).trim().slice(0,30);
    ai.tagline=(data.tagline||ai.tagline).trim().slice(0,120);
    ai.secret=(data.secret||ai.secret).trim().slice(0,300);
    ai.story=(data.story||'').trim();
    ai.promptText=text;
    ai.storyVersion=1;
    ai.seed=revision?hash(text+':'+revision):ai.seed;
    character=ai;
    render();
    if(ai.story)$('#character-story').textContent=ai.story;
    $('#story-btn').textContent='Dream up another story';
    $('#canvas-status').textContent='AI-CRAFTED CHARACTER';
    notify(offset?'A new AI take, just for you ✧':'Your AI-crafted character is here ✨');
  }catch(error){
    if(error.message&&/API_KEY|503|not configured/i.test(error.message)){
      $('#canvas-status').textContent='LOCAL CHARACTER';
      notify('AI is not configured yet — using local magic ✨');
    }else{
      $('#canvas-status').textContent='LOCAL FALLBACK';
      notify(error.message||'AI unavailable — using local magic ✨');
    }
  }finally{
    button.disabled=false;
    button.innerHTML=previous;
  }
}
function randomizeTrait(key){const r=rng((character.seed+Math.floor(Math.random()*999999))>>>0);if(key==='hair'){character.hair=chooseColor('hair',r);character.hairStyle=pick(['soft wavy bob','long flowing hair','neat little bob','playful twin tails','wind-tousled layers','short crop'],r);manualOverrides.hair=character.hair;manualOverrides.hairStyle=character.hairStyle}else if(key==='eyes'){character.eyes=chooseColor('eyes',r);manualOverrides.eyes=character.eyes}else if(key==='outfit'){character.outfit=chooseColor('outfit',r);manualOverrides.outfit=character.outfit}else if(key==='identity'){character.identity=pick(['male','female','nonbinary'],r);manualOverrides.identity=character.identity;$('#identity-control').value=''}else if(key==='age'){character.age=pick(['teen','young adult','adult','middle-aged','elder'],r);manualOverrides.age=character.age;$('#age-control').value=''}else{character.vibe=pick(palettes.vibes,r);manualOverrides.vibe=character.vibe}character.seed=Math.floor(Math.random()*1e9);render();notify(`${key[0].toUpperCase()+key.slice(1)} remixed ✦`)}

promptInput.addEventListener('input',()=>$('#char-count').textContent=`${promptInput.value.length} / 260`);
$('#char-count').textContent=`${promptInput.value.length} / 260`;
$('#generate-btn').addEventListener('click',()=>generate());$('#reroll-btn').addEventListener('click',()=>generate(1));$('#remix-btn').addEventListener('click',()=>generate(1));
$('#story-btn').addEventListener('click',generateStory);
promptInput.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter')generate()});
document.querySelectorAll('.prompt-chip').forEach(b=>b.addEventListener('click',()=>{promptInput.value=b.dataset.prompt;promptInput.dispatchEvent(new Event('input'));generate()}));
$('#traits-list').addEventListener('click',e=>{const b=e.target.closest('[data-trait]');if(b)randomizeTrait(b.dataset.trait)});
$('#save-btn').addEventListener('click',()=>{const items=loadCollection();if(items.some(x=>x.seed===character.seed&&x.name===character.name)){notify('Already saved to your universe ♥');return}items.unshift(JSON.parse(JSON.stringify(character)));saveCollection(items);render();notify(`${character.name} joined your universe ♥`)});
$('#collection-list').addEventListener('click',e=>{const remove=e.target.closest('[data-remove]');if(remove){e.stopPropagation();const items=loadCollection();items.splice(Number(remove.dataset.remove),1);saveCollection(items);render();notify('Character removed');return}const card=e.target.closest('[data-load]');if(card){const item=loadCollection()[Number(card.dataset.load)];if(item){character=item;render();$('#create').scrollIntoView({behavior:'smooth'});notify(`${character.name} is back ✨`)}}});
$('#rename-btn').addEventListener('click',()=>{const n=window.prompt('Give your character a name:',character.name);if(n&&n.trim()){character.name=n.trim().slice(0,30);render();notify('A perfect name ✧')}});
$('#download-btn').addEventListener('click',()=>{const svg=renderArt(character);const blob=new Blob([svg],{type:'image/svg+xml'});const url=URL.createObjectURL(blob);const img=new Image();img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=640;canvas.height=800;const ctx=canvas.getContext('2d');const grad=ctx.createLinearGradient(0,0,640,800);grad.addColorStop(0,character.background[0]);grad.addColorStop(1,character.background[1]);ctx.fillStyle=grad;ctx.fillRect(0,0,640,800);ctx.drawImage(img,40,0,560,800);canvas.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`${character.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-persona.png`;a.click();URL.revokeObjectURL(a.href);URL.revokeObjectURL(url);notify('Portrait downloaded ✦')},'image/png')};img.src=url});
character=makeCharacter(promptInput.value,48);render();renderCollection();