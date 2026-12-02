"use strict";
const $ = id => document.getElementById(id);
const baseEnd = 46;
const baseFields = {
  0:['start','Start'], 3:['card','Aktionskarte'], 6:['boost','+3',3], 8:['shop','Werkstatt'],
  10:['card','Aktionskarte'], 12:['skip','Panne'], 14:['shortcut','↗ 19',19], 16:['back','−2',-2],
  19:['card','Aktionskarte'], 21:['boost','+2',2], 23:['skip','Panne'], 25:['card','Aktionskarte'],
  27:['shop','Werkstatt'], 29:['back','−3',-3], 31:['card','Aktionskarte'], 33:['shortcut','↗ 38',38],
  35:['skip','Panne'], 38:['card','Aktionskarte'], 40:['shop','Werkstatt'], 42:['boost','+2',2],
  44:['card','Aktionskarte'], 46:['finish','Ziel']
};
const grammarAfter=[4,17,25,32,41];
const grammarQuestions=[
  ['She ___ to school every day.','walks','walk','is walk','Bei she bekommt das Verb im Simple Present ein -s.'],
  ['Look! The dog ___ in the garden.','is running','runs','run','Für die Tätigkeit, die gerade abläuft, passt is + running.'],
  ['Yesterday, Mia ___ her keys.','lost','loses','has lost','Yesterday bezeichnet einen abgeschlossenen Zeitpunkt in der Vergangenheit.'],
  ['___ your brother play football on Fridays?','Does','Do','Is','Für Fragen im Simple Present steht bei your brother (he) das Hilfsverb does.'],
  ['We ___ TV at the moment.','are watching','is watching','watch','Mit we heißt die Verlaufsform are watching.'],
  ['Last Saturday, we ___ to the cinema.','went','go','goed','Die Vergangenheitsform von go lautet went.'],
  ['Tom ___ like carrots.','does not','do not','is not','Im Simple Present wird bei Tom (he) mit does not + Grundform verneint.'],
  ['Listen! Someone ___ at the door.','is knocking','knock','are knocking','Someone steht im Singular. Die Handlung passiert gerade.'],
  ['___ you see the film last night?','Did','Do','Were','Für Fragen im Simple Past steht did vor dem Subjekt, gefolgt von der Grundform.'],
  ['My parents usually ___ coffee in the morning.','drink','drinks','is drinking','Usually beschreibt eine Gewohnheit. Bei my parents steht die Grundform.'],
  ['I ___ my homework right now.','am doing','are doing','does','Mit I heißt die Verlaufsform am doing.'],
  ['He ___ his bike to school yesterday.','rode','rides','rided','Die unregelmäßige Vergangenheitsform von ride ist rode.']
];
let end, fields, shops, cellNodes, grammarPositions, grammarDeck;
const upgrades = {
  motor:['Sportmotor','+1 auf deine Würfelbewegung.'],
  double:['Doppelzündung','Zwei Würfel, der höhere zählt.'],
  cruise:['Tempomat','Alternativ zum Würfeln vier Felder fahren.'],
  oil:['Ölspender','Öl auf deinem aktuellen Feld ausbringen. Die Falle wird scharf, sobald du das Feld verlässt.'],
  alarm:['Überholalarm','Einmal je Rennen einen überholenden Wagen aussetzen lassen.'],
  bumper:['Abstandshalter','Andere Wagen dürfen nicht auf deinem Feld landen.'],
  bag:['Extratasche','Drei statt zwei Aktionskarten halten.']
};
const cards = {
  turbo:['Turbo','Nach dem Würfeln zwei Felder zusätzlich fahren.'],
  extra:['Extrawürfel','Nach dem Wurf einen zusätzlichen W6 addieren.'],
  gas:['Vollgas','Nach dem Wurf Bewegung verdoppeln.'],
  skip:['Zwangspause','Ein Gegner deiner Wahl setzt aus.'],
  shell:['Roter Schildkrötenpanzer','Alle auf dem nächsten besetzten Feld vor dir setzen aus.'],
  teleport:['Teleport','Zug ersetzen und zu einem anderen Wagen springen.'],
  drift:['Drift','Zug ersetzen und mit einem Wagen auf dem nächsten besetzten Feld vor dir tauschen.'],
  pit:['Boxenstopp','Zug ersetzen und direkt zur nächsten ungenutzten Werkstatt vorfahren.'],
  wrench:['Schraubenschlüssel','Ein Upgrade eines Gegners dauerhaft entfernen.'],
  grab:['Greifarm','Einem Gegner zufällig eine Aktionskarte klauen.'],
  armor:['Panzerung','Einen negativen Effekt abwehren.'],
  chain:['Reifenkette','Einen Ölfleck ignorieren.'],
  spill:['Ölfleck','Nach der Fahrt einen Ölfleck bis zu drei Felder hinter dir legen.'],
  desperate:['Verzweiflungstat','Wenn du hinten liegst, Wurf verdreifachen und danach aussetzen.'],
  failure:['Kolbenfresser','Sofort drei Felder zurück.']
};
const vehicles=['Badewanne','Werkzeugwagen','Wurstwagen','Kofferflitzer','Postkutsche','Kaffeekanne'];
const specialNames={card:'Kartenfeld',shop:'Werkstatt',skip:'Panne',back:'Zurück',boost:'Vorwärts',shortcut:'Abkürzung',start:'Start',finish:'Ziel',grammar:'Englische Grammatik'};
const before=['skip','shell','teleport','drift','pit','wrench','grab'];
const after=['turbo','extra','gas','desperate'];
let players, current, oil, deck, phase, spent, roll, generation=0;
const driverSettings=vehicles.map((_,vehicle)=>({name:'',computer:false,vehicle}));
const active=()=>players[current];
const d6=()=>1+Math.floor(Math.random()*6);
const track=$('track');
// Tile centers measured on the 1536 × 1024 artwork, in racing order.
const roadRows = [
  { y: 274, xs: [245,345,445,545,645,745,845,945,1045,1145,1245], bend: [1350,359] },
  { y: 441, xs: [1245,1145,1045,945,845,745,645,545,445,345,245], bend: [170,525] },
  { y: 608, xs: [245,345,445,545,645,745,845,945,1045,1145,1245], bend: [1363,699] },
  { y: 783, xs: [1245,1141,1036,932,827,723,618,514,409,305,199] }
];
// The stone joints follow the inner and outer edges of the painted road.
const curveJoints=[
  'M 1195 232 L 1246 232 C 1330 232 1398 287 1398 354 C 1398 431 1342 484 1254 484 L 1195 484 L 1195 402 L 1250 402 C 1283 402 1303 383 1303 356 C 1303 333 1283 317 1247 317 L 1195 317 Z M 1339 255 L 1280 324 M 1345 452 L 1281 395',
  'M 294 401 L 250 401 C 173 401 124 450 124 522 C 124 596 179 652 252 652 L 294 652 L 294 568 L 251 568 C 229 568 217 548 217 525 C 217 502 235 483 259 483 L 294 483 Z M 164 438 L 232 495 M 165 616 L 230 557',
  'M 1195 568 L 1254 568 C 1340 568 1415 624 1415 699 C 1415 773 1343 828 1252 828 L 1195 828 L 1195 742 L 1253 742 C 1288 742 1315 725 1315 698 C 1315 672 1288 653 1254 653 L 1195 653 Z M 1351 598 L 1291 661 M 1358 798 L 1293 733'
];
const joints=document.createElement('canvas');
joints.className='curve-joints';
joints.width=1536;
joints.height=1024;
joints.setAttribute('aria-hidden','true');
const jointContext=joints.getContext('2d');
for(const outline of curveJoints){
  const path=new Path2D(outline);
  jointContext.lineJoin='round';
  jointContext.strokeStyle='#ffe3aa9e';
  jointContext.lineWidth=8;
  jointContext.stroke(path);
  jointContext.strokeStyle='#573219d9';
  jointContext.lineWidth=4;
  jointContext.stroke(path);
}
track.append(joints);
function boardPosition(pos){
  const row=roadRows[Math.floor(pos/12)],step=pos%12;
  return step===11?row.bend:[row.xs[step],row.y];
}
function buildTrack(grammar){
  const route=[], positions=[];
  for(let base=0;base<=baseEnd;base++){
    positions.push(route.length);
    const [x,y]=boardPosition(base);
    const pairStart=grammarAfter.includes(base);
    const pairEnd=grammarAfter.includes(base-1);
    if(!grammar||(!pairStart&&!pairEnd)){
      route.push({base,coordinates:[x,y]});
      continue;
    }
    // Fit three equally wide cells into the space of two painted tiles.
    const spacing=boardPosition(base+(pairStart?1:-1))[0]-x;
    const width=Math.abs(spacing)*2/3;
    route.push({base,coordinates:[x-spacing/6,y],width});
    if(pairStart)route.push({coordinates:[x+spacing/2,y],width});
  }
  end=route.length-1;
  fields={};
  grammarPositions=[];
  cellNodes=route.map(({base,coordinates:[x,y],width},pos)=>{
    const e=document.createElement('div');
    const rung=Math.floor(base/12), step=base%12;
    e.style.left=(x/15.36)+'%';
    e.style.top=(y/10.24)+'%';
    e.className='cell';
    if(width){
      e.classList.add('grammar-segment');
      e.style.setProperty('--segment-width',(width/15.36)+'%');
    }
    if(base===undefined){
      fields[pos]=['grammar','EN'];
      grammarPositions.push(pos);
    }else if(baseFields[base]){
      const [kind,label,value]=baseFields[base];
      fields[pos]=kind==='shortcut'?[kind,'↗ '+positions[value],positions[value]]:[kind,label,value];
    }
    const [kind,label]=fields[pos]??['normal',''];
    e.dataset.kind=kind;
    e.dataset.direction=step===11?'down':Math.floor((base??route[pos-1].base)/12)%2?'left':'right';
    if (step===10 && rung<3) e.dataset.corner=rung%2?'outer-tl':'outer-tr';
    if (step===0 && rung>0) e.dataset.corner=rung%2?'outer-br':'outer-bl';
    e.title=[String(pos),specialNames[kind],label].filter(Boolean).join(' · ');
    e.setAttribute('aria-label',e.title);
    return e;
  });
  shops=Object.keys(fields).map(Number).filter(pos=>fields[pos][0]==='shop');
  track.replaceChildren(joints,...cellNodes);
  track.setAttribute('aria-label','Rennstrecke mit '+route.length+' Feldern vom Start bis zum Ziel');
}
const sprites=vehicles.map((_,index)=>`race-wagon-${index+1}.png`);
const alternateHues=[110,220,55,165,280];
function wagonColor({vehicle},index){
  const earlier=driverSettings.slice(0,index).filter(driver=>driver.vehicle===vehicle).length;
  return earlier?`sepia(.35) saturate(1.7) hue-rotate(${alternateHues[earlier-1]}deg)`:'hue-rotate(0deg)';
}
function setWagonImage(image,vehicle,color){
  image.src=sprites[vehicle];
  image.style.setProperty('--wagon-color',color);
}
function names(){
  const mode=$('driver-mode').value;
  $('names').replaceChildren(...driverSettings.slice(0,Number($('count').value)).map((settings,i)=>{
    const row=document.createElement('div');
    row.className='start-slot';
    const heading=document.createElement('h2');heading.textContent='Startplatz '+(i+1);
    const label=document.createElement('label');label.textContent='Name';
    const input=document.createElement('input');input.value=settings.name;input.maxLength=24;
    input.oninput=()=>{settings.name=input.value};
    input.placeholder=vehicles[settings.vehicle];
    label.append(input);row.append(heading,label);
    const vehicleLabel=document.createElement('label');vehicleLabel.textContent='Wagen';
    const select=document.createElement('select');select.id='start-wagon-'+i;
    for(const [index,name] of vehicles.entries())select.add(new Option(name,String(index)));
    select.value=String(settings.vehicle);
    select.onchange=()=>{
      settings.vehicle=Number(select.value);
      names();
      $(select.id).focus();
    };
    const preview=new Image();preview.className='start-wagon-preview';
    setWagonImage(preview,settings.vehicle,wagonColor(settings,i));preview.alt='';
    vehicleLabel.append(select);row.append(vehicleLabel,preview);
    if(i>0&&mode==='mixed'){
      const driver=document.createElement('label');
      const checkbox=document.createElement('input');
      checkbox.type='checkbox';checkbox.checked=settings.computer;
      checkbox.onchange=()=>{settings.computer=checkbox.checked};
      driver.append(checkbox,' Computergegner');row.append(driver);
    }
    return row;
  }));
}
$('count').onchange=names;
$('driver-mode').onchange=names;
names();
function start(){
  generation++;
  buildTrack($('grammar-mode').checked);
  grammarDeck=[];
  const mode=$('driver-mode').value;
  players=driverSettings.slice(0,Number($('count').value)).map((settings,i)=>({
    id:i,name:settings.name.trim()||vehicles[settings.vehicle],vehicle:settings.vehicle,
    color:wagonColor(settings,i),
    computer:i>0&&(mode==='solo'||(mode==='mixed'&&settings.computer)),
    pos:0,hand:[],mods:new Set(),shops:new Set(),skip:false,alarm:false
  }));
  current=0;oil=new Map();deck=[];$('setup').hidden=true;$('race').hidden=false;$('restart').hidden=false;
  begin();
}
$('setup').onsubmit=e=>{e.preventDefault();start()};
$('restart').onclick=()=>{
  if(phase!=='finish'&&!confirm('Das laufende Rennen beenden?'))return;
  generation++;$('race').hidden=true;$('setup').hidden=false;$('restart').hidden=true;
};
function draw(){
  if(!deck.length){
    deck=[...Object.keys(cards),...Object.keys(cards).filter(k=>k!=='failure'),...Object.keys(upgrades).map(k=>'upgrade:'+k)];
    for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  }
  return deck.pop();
}
function render(message){
  $('status').textContent=message;
  const driver=active().name+(active().computer?' (Computer)':'');
  $('turn').textContent=phase==='finish'?driver+' gewinnt!':driver+' ist dran';
  $('standings').replaceChildren(...[...players].sort((a,b)=>b.pos-a.pos||a.id-b.id).map(player=>{
    const li=document.createElement('li');li.textContent=player.name+(player.computer?' (Computer)':'')+' · '+player.pos+'/'+end+(player.skip?' · Panne':'');
    const info=document.createElement('small');info.textContent=player.hand.length+'/'+limit(player)+' Karten'+([...player.mods].map(m=>upgrades[m][0]).length?' · '+[...player.mods].map(m=>upgrades[m][0]).join(', '):'');
    const portrait=new Image();
    setWagonImage(portrait,player.vehicle,player.color);portrait.alt='';
    li.prepend(portrait);
    li.classList.toggle('leading-turn',player===active());
    li.append(info);return li;
  }));
  for(let pos=0;pos<=end;pos++){
    const el=cellNodes[pos], group=document.createElement('span');
    const present=players.filter(p=>p.pos===pos);
    el.classList.toggle('active',active().pos===pos);
    group.className='wagons'+(present.length>1?' many':'');
    const [,label]=fields[pos]??['normal',''];
    const number=document.createElement('span');
    number.className='field-number';number.textContent=pos;
    const sign=document.createElement('span');
    sign.className='field-sign';
    const kind=el.dataset.kind;
    if(fieldMotifs[kind]){
      const icon=document.createElement('span');
      icon.className='field-motif';
      icon.style.backgroundImage='url('+motifImage(fieldMotifs[kind])+')';
      sign.append(icon);
    }
    if(['boost','back','shortcut','grammar'].includes(kind))sign.append(label);
    sign.setAttribute('aria-hidden','true');
    const slick=document.createElement('span');
    const oilPending=present.some(player=>player.pendingOil===pos);
    slick.className='slick';slick.hidden=!oil.has(pos)&&!oilPending;
    slick.style.opacity=oilPending&&!oil.has(pos)?'.45':'';
    slick.title=oilPending&&!oil.has(pos)?'Öl vorbereitet · wird nach der Abfahrt aktiv':'Ölfleck';
    el.replaceChildren(number,sign,slick);
    for(const player of present){
      const img=new Image();img.className='wagon';img.dataset.player=player.id;setWagonImage(img,player.vehicle,player.color);img.alt=player.name+' · '+vehicles[player.vehicle];img.title=img.alt;img.classList.toggle('driver-turn',player===active());group.append(img);
    }
    el.append(group);
  }
}
const cardArt={
  turbo:['rocket','boost'],extra:['dice','workshop'],gas:['flame','boost'],
  skip:['stop','hazard'],shell:['shell','hazard'],teleport:['portal','warp'],drift:['swap','warp'],
  pit:['wrench','workshop'],wrench:['wrench','workshop'],grab:['claw','warp'],
  armor:['shield','guard'],chain:['chain','guard'],spill:['oil','hazard'],desperate:['flame','hazard'],
  failure:['stop','hazard'],'upgrade:motor':['rocket','workshop'],'upgrade:double':['dice','workshop'],
  'upgrade:cruise':['arrow','workshop'],'upgrade:oil':['oil','workshop'],'upgrade:alarm':['stop','workshop'],
  'upgrade:bumper':['shield','workshop'],'upgrade:bag':['deck','workshop']
};
// Eight-pixel silhouettes share an outline and two highlight shades.
const motifs={
  rocket:['.....11.','....1331','...13331','..13321.','.13321..','11321...','.1211...','21......'],
  dice:['.111111.','13333331','13233321','13333331','13323331','13233321','12222221','.111111.'],
  flame:['...1....','..131.1.','..133131','.1333331','13322331','13222231','.122221.','..1111..'],
  stop:['..1111..','.133331.','13322331','13322331','13322331','13333331','.132231.','..1111..'],
  shell:['...11...','..1331..','.132231.','13322331','13222231','12322321','.133331.','..1111..'],
  portal:['..1111..','.133331.','13211231','13133131','13123131','13211331','.133231.','..1111..'],
  swap:['....1...','.11131..','1333331.','.11131..','..13111.','.1333331','..13111.','...1....'],
  wrench:['.1....1.','131..131','13311331','.133331.','..1331..','..1331..','..1221..','...11...'],
  claw:['...11...','..1331..','..1331..','.132231.','131..131','13....31','131..131','.11..11.'],
  shield:['.111111.','13323331','13323331','13323331','13222331','.132231.','..1331..','...11...'],
  chain:['..111...','.13331..','1321131.','1311331.','.1331131','.1311231','..13331.','...111..'],
  oil:['..111...','.13321..','132221..','.122221.','13222221','12222221','.122221.','..1111..'],
  arrow:['....1...','....31..','.111331.','13333331','12222221','.111221.','....21..','....1...'],
  deck:['..1111..','.133331.','.132331.','1133331.','1313331.','1311111.','.13331..','..111...']
};
const motifImages={};
function motifImage(id){
  if(motifImages[id])return motifImages[id];
  const tile=document.createElement('canvas');
  tile.width=tile.height=8;
  const ctx=tile.getContext('2d'),ink=['','#2c2339','#d48d56','#fff0b1'];
  motifs[id].forEach((row,y)=>Array.from(row).forEach((pixel,x)=>{
    if(pixel==='.')return;
    ctx.fillStyle=ink[Number(pixel)];
    ctx.fillRect(x,y,1,1);
  }));
  return motifImages[id]=tile.toDataURL();
}
const fieldMotifs={card:'deck',shop:'wrench',skip:'stop',boost:'arrow',back:'arrow',shortcut:'swap',start:'arrow'};
const revealLabels={draw:'Karte gezogen',play:'Karte ausgespielt',guard:'Abwehrkarte ausgespielt',receive:'Karte erhalten'};
// Each card pairs its own colors with a foreground object and a smaller effect or tool.
const cardScenes={
  turbo:['#164746','#60dcb1','flame'],extra:['#27486a','#a3e4ff','dice'],
  gas:['#632b25','#ff9d50','arrow'],skip:['#593649','#ff88a0','shield'],
  shell:['#69242e','#ff6956','arrow'],teleport:['#34205e','#cf9bff','portal'],
  drift:['#27365f','#83b6ff','arrow'],pit:['#704021','#ffd68a','deck'],
  wrench:['#443648','#f4ad91','stop'],grab:['#28465a','#a4e4de','deck'],
  armor:['#233d70','#b9dcff','shield'],chain:['#374558','#9baccb','oil'],
  spill:['#3a273e','#d5a3e5','oil'],desperate:['#5e223f','#ff9d80','rocket'],
  failure:['#462329','#ffb16c','flame'],
  'upgrade:motor':['#20594b','#f3c66c','wrench'],'upgrade:double':['#1d4750','#8ae2bd','dice'],
  'upgrade:cruise':['#245345','#c9ea8f','shield'],'upgrade:oil':['#214841','#b5d393','deck'],
  'upgrade:alarm':['#27534c','#ffa866','arrow'],'upgrade:bumper':['#215c56','#d0ece3','wrench'],
  'upgrade:bag':['#314e3d','#f6cc8b','deck']
};
const sceneImages={};
function cardScene(id,symbol){
  if(sceneImages[id])return sceneImages[id];
  const [base,highlight,detail]=cardScenes[id];
  const canvas=document.createElement('canvas');
  canvas.width=48;canvas.height=30;
  const ctx=canvas.getContext('2d');
  const block=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  block(base,0,0,48,30);
  block('#171729',0,23,48,7);
  for(let inset=0;inset<5;inset++){
    block('#ffffff0a',5+inset*2,2+inset,38-inset*4,24-inset*2);
  }
  for(const [x,y] of [[5,5],[36,4],[40,13],[9,17],[31,24],[4,25]]){
    block(highlight,x,y,3,1);block(highlight,x+1,y-1,1,3);
  }
  block('#151324',13,25,24,2);
  function paint(key,left,top,scale){
    const ink=['','#161527',highlight,'#fff0c4'];
    motifs[key].forEach((row,y)=>Array.from(row).forEach((pixel,x)=>{
      if(pixel!=='.')block(ink[Number(pixel)],left+x*scale,top+y*scale,scale,scale);
    }));
  }
  paint(detail,33,18,1);
  paint(symbol,12,2,3);
  return sceneImages[id]=canvas.toDataURL();
}
function cardIllustration(id){
  const [symbol,theme]=cardArt[id];
  const illustration=document.createElement('span');
  illustration.className='card-art';
  illustration.dataset.theme=theme;
  illustration.style.backgroundImage='url('+cardScene(id,symbol)+')';
  illustration.setAttribute('aria-hidden','true');
  return illustration;
}
function revealCard(id,mode,caption,buttonLabel='Weiter',player=active()){
  const dialog=$('card-reveal');
  const [label,description]=id.startsWith('upgrade:')?upgrades[id.slice(8)]:cards[id];
  render(caption);
  $('reveal-caption').textContent=caption;
  $('reveal-mode').textContent=revealLabels[mode];
  dialog.dataset.mode=mode;
  $('reveal-kind').textContent=cardKind(id);
  $('reveal-kind').parentElement.dataset.kind=cardKind(id);
  $('reveal-name').textContent=label;
  $('reveal-description').textContent=description;
  $('reveal-icon').replaceChildren(cardIllustration(id));
  $('reveal-continue').textContent=buttonLabel;
  return new Promise(resolve=>{
    let timer;
    dialog.addEventListener('close',()=>{
      clearTimeout(timer);
      resolve();
    },{once:true});
    dialog.showModal();
    if(player.computer)timer=setTimeout(()=>dialog.close(),850);
  });
}
function cardKind(id){
  if(id.startsWith('upgrade:'))return 'Dauerupgrade';
  if(id==='failure')return 'Soforteffekt';
  if(id==='armor'||id==='chain')return 'Abwehrkarte';
  return 'Aktionskarte';
}
function control(parent,label,fn,description='',primary=false,cardId){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  if(primary)b.className='primary';
  if(fn&&(label==='Weiter'||label==='Zug beenden'))b.dataset.raceContinue='';
  if(cardId){
    b.classList.add('race-card');
    b.dataset.kind=cardKind(cardId);
    const kind=document.createElement('span');
    kind.className='card-kind';kind.textContent=b.dataset.kind;
    b.prepend(kind,cardIllustration(cardId));
  }
  if(label==='Würfeln')b.classList.add('roll-button');
  if(description){const small=document.createElement('small');small.textContent=description;b.append(small)}
  if(fn)b.onclick=fn;else b.disabled=true;
  $(parent).append(b);
}
const parkedActions=['skip','shell','wrench','grab','spill'];
function cardAvailability(id){
  if(id==='armor')return 'Reaktion auf einen negativen Effekt';
  if(id==='chain')return 'Reaktion auf einen Ölfleck';
  if(spent)return 'In diesem Zug wurde schon eine Aktion gespielt';
  if(phase==='rolled'&&after.includes(id)){
    if(id==='desperate'&&players.some(p=>p.pos<active().pos))return 'Nur auf dem letzten Platz';
    return '';
  }
  if((phase==='before'&&before.includes(id))||(phase==='parked'&&parkedActions.includes(id))){
    return targets(id).length?'':'Kein gültiges Ziel';
  }
  if(after.includes(id))return phase==='before'?'Nach dem Würfeln spielbar':'Beim nächsten Wurf spielbar';
  if(id==='spill')return 'Nach deiner Fahrt spielbar';
  if(['teleport','drift','pit'].includes(id))return 'Vor der Fahrt · ersetzt den Zug';
  return 'Vor oder nach deiner Fahrt spielbar';
}
function computerLater(action){
  const token=generation, expectedPhase=phase, player=active();
  setTimeout(()=>{
    if(token===generation&&phase===expectedPhase&&active()===player)action();
  },550);
}
function screen(message,choices,automatic){
  render(message);
  $('choices').replaceChildren();
  $('hand').replaceChildren();
  $('dice-actions').replaceChildren();
  if(automatic){
    computerLater(automatic);
    return;
  }
  for(const [label,fn,description,primary,cardId] of choices){
    const diceAction=fn===throwDice||(phase==='rolled'&&primary);
    control(diceAction?'dice-actions':'choices',label,fn,description,primary,cardId);
  }
  active().hand.forEach((id,i)=>{
    const reason=cardAvailability(id);
    const allowed=reason==='';
    control('hand',cards[id][0],allowed?()=>play(id,i):null,cards[id][1],false,id);
    const card=$('hand').lastElementChild;
    const state=document.createElement('span');
    state.className='hand-state';
    state.textContent=allowed?'Jetzt ausspielen':reason;
    card.append(state);
  });
}
function choose(message,options,{player=active(),workshop=false,computerChoice=options[0][0]}={}){
  phase='prompt';
  const token=generation;
  return new Promise(resolve=>{
    $('choices').dataset.workshop=String(workshop);
    const select=key=>{
      if(token!==generation||phase!=='prompt')return;
      phase='busy';$('dice-actions').replaceChildren();$('choices').replaceChildren();resolve(key);
    };
    screen(message,options.map(([key,label,description,cardId])=>[
      label,()=>select(key),description,false,cardId
    ]),player.computer?()=>select(computerChoice):undefined);
    if(workshop)$('choices').querySelector('button')?.focus();
  });
}
function begin(){
  spent=false;roll=0;
  $('dice-tray').classList.remove('is-rolling');
  $('dice-tray').hidden=true;
  $('dice-result').textContent='';
  $('dice-tray').replaceChildren();
  if(active().skip){
    active().skip=false;phase='skip';
    screen('Dieser Wagen setzt einen Zug aus.',[['Weiter',next,'',true]],active().computer?next:undefined);
  }else beginBefore();
  cellNodes[active().pos].querySelector('.driver-turn')?.classList.add('turn-pulse');
}
const pipLayouts=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
function showDice(faces){
  const tray=$('dice-tray');
  tray.hidden=false;
  tray.replaceChildren(...faces.map(face=>{
    const die=document.createElement('span');
    die.className='race-die';
    die.setAttribute('aria-hidden','true');
    for(const index of pipLayouts[face]){
      const pip=document.createElement('i');
      pip.style.gridArea=Math.ceil(index/3)+' / '+((index-1)%3+1);
      die.append(pip);
    }
    return die;
  }));
}
async function animateDice(values){
  phase='rolling';
  $('dice-actions').replaceChildren();
  $('dice-result').textContent='Würfelt …';
  $('choices').replaceChildren();$('hand').replaceChildren();
  const token=generation,tray=$('dice-tray');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    tray.classList.add('is-rolling');
    for(let frame=0;frame<7;frame++){
      showDice(values.map((value,index)=>(value+frame*2+index)%6+1));
      await new Promise(resolve=>setTimeout(resolve,55+frame*6));
      if(token!==generation)return false;
    }
  }
  tray.classList.remove('is-rolling');
  showDice(values);
  $('dice-result').textContent=values.length===1?'Augenzahl: '+values[0]:'Höherer Würfel: '+Math.max(...values);
  return true;
}
async function throwDice(){
  if(phase!=='before')return;
  const values=[d6()];
  if(active().mods.has('double'))values.push(d6());
  if(!(await animateDice(values)))return;
  const bonus=Number(active().mods.has('motor'));
  roll=Math.max(...values)+bonus;
  if(bonus)$('dice-result').textContent+=' · Sportmotor +1';
  phase='rolled';
  const driveRoll=()=>drive(roll);
  screen('Gewürfelt: '+values.join(' / ')+(bonus?' · Sportmotor +1':'')+' → '+roll+' Felder',
    [['Fahren · '+roll,driveRoll,'',true]],active().computer?computerRoll(driveRoll):undefined);
}
function computerRoll(driveRoll){
  const scores={turbo:2,extra:3.5,gas:roll,desperate:2*roll-4};
  let best=0, action=driveRoll;
  active().hand.forEach((id,index)=>{
    if(!after.includes(id)||cardAvailability(id))return;
    const score=scores[id];
    if(score>best){best=score;action=()=>play(id,index)}
  });
  return roll>=end-active().pos?driveRoll:action;
}
function next(){current=(current+1)%players.length;begin()}
const limit=p=>p.mods.has('bag')?3:2;
async function trim(p){
  while(p.hand.length>limit(p)){
    const discard=p.hand.indexOf('chain');
    const i=await choose(p.name+' wirft eine Karte ab.',p.hand.map((k,i)=>[i,cards[k][0],cards[k][1],k]),
      {player:p,computerChoice:Math.max(0,discard)});
    p.hand.splice(i,1);
  }
}
async function shield(p,message,kind){
  const options=p.hand.flatMap((id,i)=>id==='armor'||(kind==='oil'&&id==='chain')?[[i,cards[id][0],cards[id][1],id]]:[]);
  if(!options.length)return false;
  const answer=await choose(p.name+': '+message,[...options,[-1,'Hinnehmen']],{player:p});
  if(answer<0)return false;
  const [id]=p.hand.splice(answer,1);
  await revealCard(id,'guard',p.name+' wehrt den Effekt ab.','Weiter',p);return true;
}
async function pause(p,message){
  if(!p.skip&&!(await shield(p,message)))p.skip=true;
}
function nearest(){
  const position=Math.min(...players.filter(p=>p.pos>active().pos).map(p=>p.pos));
  return players.filter(p=>p.pos===position);
}
function targets(id){
  const p=active(), rivals=players.filter(q=>q!==p);
  if(id==='shell')return nearest();
  if(id==='drift')return nearest().filter(q=>!q.mods.has('bumper'));
  if(id==='teleport')return rivals.filter(q=>q.pos!==p.pos&&!players.some(r=>r.pos===q.pos&&r.mods.has('bumper')));
  if(id==='wrench')return rivals.flatMap(q=>[...q.mods].map(mod=>({q,mod})));
  if(id==='grab')return rivals.filter(q=>q.hand.length);
  if(id==='pit')return shops.filter(pos=>pos>p.pos&&!p.shops.has(pos)&&!players.some(q=>q.pos===pos&&q.mods.has('bumper'))).slice(0,1);
  if(id==='spill')return [1,2,3].map(n=>p.pos-n).filter(pos=>pos>0&&!oil.has(pos)&&!players.some(q=>q.pos===pos));
  return rivals;
}
function armOil(resume,options){
  const p=active(),pos=p.pos;
  if(p.mods.has('oil')&&p.pendingOil!==pos&&!oil.has(pos)){
    options.unshift(['Ölspender nutzen',()=>{
      p.pendingOil=pos;
      resume('Öl auf Feld '+pos+' vorbereitet. Die Falle wird bei der Abfahrt aktiv.');
    }]);
  }
}
function activateOil(p,to){
  if(to===p.pos||p.pendingOil!==p.pos)return;
  delete p.pendingOil;
  if(p.mods.has('oil')&&!oil.has(p.pos))putOil(p,p.pos);
}
function putOil(p,pos){for(const [key,owner] of oil)if(owner===p.id)oil.delete(key);oil.set(pos,p.id)}
async function play(id,i){
  const token=generation,p=active(),oldPhase=phase;
  const options=targets(id);
  let target;
  if(['skip','wrench','grab','teleport','drift','spill'].includes(id)){
    const position=q=>typeof q==='number'?q:(q.q??q).pos;
    const best=options.reduce((index,q,i)=>position(q)>position(options[index])?i:index,0);
    target=await choose('Ziel für '+cards[id][0]+' wählen.',[...options.map((q,index)=>[
      index,typeof q==='number'?'Feld '+q:q.q?q.q.name+' · '+upgrades[q.mod][0]:q.name]),[-1,'Abbrechen']],
      {computerChoice:best});
    if(target===-1){if(oldPhase==='parked')park();else beginBefore();return}
  }
  if(token!==generation)return;
  p.hand.splice(i,1);spent=true;phase='busy';
  $('dice-actions').replaceChildren();
  $('choices').replaceChildren();$('hand').replaceChildren();
  await revealCard(id,'play',p.name+' spielt eine Karte.','Karte ausführen');
  if(token!==generation)return;
  const q=options[target];
  if(id==='turbo')return drive(roll+2);
  if(id==='extra'){
    const bonus=d6();
    if(!(await animateDice([bonus])))return;
    $('dice-result').textContent='Extrawürfel: '+bonus+' · '+(roll+bonus)+' Felder';
    return drive(roll+bonus);
  }
  if(id==='gas')return drive(roll*2);
  if(id==='desperate'){p.skip=true;return drive(roll*3)}
  if(id==='teleport')return driveTo(q.pos,false);
  if(id==='pit')return driveTo(options[0],false);
  if(id==='drift'){
    if(!(await shield(q,'Platztausch durch Drift'))){
      if(token!==generation)return;
      await Promise.all([animateTravel(p,q.pos,false),animateTravel(q,p.pos,false)]);
      if(token!==generation)return;
      activateOil(p,q.pos);activateOil(q,p.pos);
      [p.pos,q.pos]=[q.pos,p.pos];
    }
    return park('Drift ausgeführt.');
  }
  if(id==='spill'){putOil(p,q);return park('Ölfleck auf Feld '+q+' gelegt.')}
  if(id==='skip')await pause(q,'Zwangspause');
  if(id==='shell')for(const rival of options)await pause(rival,'Roter Schildkrötenpanzer');
  if(id==='wrench'&&!(await shield(q.q,'Schraubenschlüssel'))){q.q.mods.delete(q.mod);if(q.mod==='oil')delete q.q.pendingOil;await trim(q.q)}
  if(id==='grab'&&!(await shield(q,'Greifarm'))){
    const stolen=q.hand.splice(Math.floor(Math.random()*q.hand.length),1)[0];
    await revealCard(stolen,'receive',p.name+' übernimmt eine Karte.');
    p.hand.push(stolen);await trim(p);
  }
  if(oldPhase==='parked')return park(cards[id][0]+' gespielt.');
  beginBefore(cards[id][0]+' gespielt.');
}
function beginBefore(message='Würfle oder spiele eine verfügbare Karte.'){
  phase='before';
  const options=[['Würfeln',throwDice,'',true]];
  if(active().mods.has('cruise'))options.push(['Tempomat · 4 Felder',()=>drive(4)]);
  armOil(beginBefore,options);
  const p=active();
  const canAdvance=id=>targets(id).some(q=>(typeof q==='number'?q:q.pos)>=p.pos+5);
  const card=p.hand.findIndex(id=>['teleport','drift','pit'].includes(id)&&!cardAvailability(id)&&canAdvance(id));
  const oilAction=options.find(([label])=>label==='Ölspender nutzen');
  let action=card<0?throwDice:()=>play(p.hand[card],card);
  if(oilAction&&players.some(rival=>rival.pos<p.pos))action=oilAction[1];
  screen(message,options,p.computer?action:undefined);
}
async function garage(p,pos){
  if(p.shops.has(pos))return;
  p.shops.add(pos);
  const available=Object.entries(upgrades).filter(([id])=>!p.mods.has(id));
  if(!available.length)return;
  const count=Math.min(3,available.length);
  for(let i=0;i<count;i++){
    const pick=i+Math.floor(Math.random()*(available.length-i));
    [available[i],available[pick]]=[available[pick],available[i]];
  }
  const offered=available.slice(0,count);
  const priority=['double','motor','alarm','bumper','bag','cruise','oil'];
  const preferred=priority.find(id=>offered.some(([key])=>key===id));
  p.mods.add(await choose(p.name+' wählt ein Upgrade.',offered.map(([id,[name,desc]])=>[id,name,desc,'upgrade:'+id]),
    {player:p,workshop:true,computerChoice:preferred}));
}
function landing(p,pos,from){
  const direction=Math.sign(pos-from);
  while(pos!==from&&players.some(q=>q!==p&&q.pos===pos&&q.mods.has('bumper')))pos-=direction;
  return pos;
}
function travelFrames(from,to,continuous){
  const distance=Math.abs(to-from);
  const route=continuous?Array.from({length:distance+1},(_,i)=>from+Math.sign(to-from)*i):[from,to];
  const position=pos=>({left:cellNodes[pos].style.left,top:cellNodes[pos].style.top});
  if(continuous)return route.map(position);
  return [
    {...position(from),opacity:1,offset:0},
    {...position(from),opacity:0,offset:.45},
    {...position(to),opacity:0,offset:.55},
    {...position(to),opacity:1,offset:1}
  ];
}
async function animateTravel(p,to,continuous){
  const from=p.pos;
  if(from===to||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const original=cellNodes[from].querySelector('[data-player="'+p.id+'"]');
  const sprite=new Image();
  sprite.className='travel-wagon';
  sprite.alt='';
  setWagonImage(sprite,p.vehicle,p.color);
  track.append(sprite);
  const frames=travelFrames(from,to,continuous);
  if(!sprite.animate){sprite.remove();return;}
  if(original)original.style.visibility='hidden';
  const duration=continuous?Math.min(1350,Math.max(240,Math.abs(to-from)*135)):430;
  const direction=continuous&&parseFloat(frames[1].left)<parseFloat(frames[0].left)?-1:1;
  sprite.style.scale=direction+' 1';
  try{
    await sprite.animate(frames,{duration,fill:'both'}).finished;
  }finally{
    sprite.remove();
    if(original)original.style.visibility='';
  }
}
function shuffled(items){
  const result=[...items];
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
async function grammarStep(p){
  if(p.computer)return 0;
  if(!grammarDeck.length)grammarDeck=shuffled(grammarQuestions);
  const [sentence,answer,wrongA,wrongB,reason]=grammarDeck.pop();
  const options=shuffled([answer,wrongA,wrongB]).map(text=>[text,text]);
  const correct=await choose('Grammatik · '+sentence,options)===answer;
  const feedback=correct?'Richtig · ein Feld vor.':'Falsch · ein Feld zurück.';
  await choose(feedback+' '+answer+' — '+reason,[[true,'Weiterfahren']]);
  return correct?1:-1;
}
async function move(pos,continuous,seen){
  const p=active(),from=p.pos,token=generation;
  const target=landing(p,Math.max(0,Math.min(end,pos)),from);
  const direction=Math.sign(target-from);
  const candidates=direction<0?[...grammarPositions].reverse():grammarPositions;
  const grammar=candidates.find(field=>!seen.has('grammar:'+field)&&field!==from&&
    (field===target||(continuous&&(field-from)*direction>0&&(target-field)*direction>0)));
  const destination=grammar??target;
  await animateTravel(p,destination,continuous);
  if(token!==generation)return;
  activateOil(p,destination);
  p.pos=destination;
  render('Feld '+p.pos+' erreicht.');
  if(p.pos===end)return;
  if(continuous&&p.pos>from){
    for(const rival of players.filter(q=>q!==p&&q.pos>=from&&q.pos<p.pos&&q.mods.has('alarm')&&!q.alarm)){
      if(p.skip)break;
      const use=await choose(rival.name+': Überholalarm einsetzen?',[[true,'Auslösen'],[false,'Aufheben']],{player:rival});
      if(token!==generation)return;
      if(use){rival.alarm=true;await pause(p,'Überholalarm')}
    }
    for(const shop of shops)if(shop>from&&shop<p.pos)await garage(p,shop);
  }
  if(grammar!==undefined){
    seen.add('grammar:'+grammar);
    const adjustment=await grammarStep(p);
    if(token!==generation)return;
    const remaining=grammar===target?0:pos-grammar;
    if(adjustment){
      const adjusted=p.pos+adjustment;
      await animateTravel(p,adjusted,true);
      if(token!==generation)return;
      activateOil(p,adjusted);
      p.pos=adjusted;
      render('Feld '+p.pos+' erreicht.');
    }
    if(remaining&&p.pos!==end){
      if(remaining>0&&fields[p.pos]?.[0]==='shop')await garage(p,p.pos);
      if(token!==generation)return;
      return move(p.pos+remaining,true,seen);
    }
    return resolveField(p,seen);
  }
  if(p.pos!==from)return resolveField(p,seen);
}
async function resolveField(p,seen){
  if(p.pos===end||seen.has(p.pos))return;
  seen.add(p.pos);
  if(oil.has(p.pos)&&oil.get(p.pos)!==p.id){
    oil.delete(p.pos);
    if(!(await shield(p,'Ölfleck: zwei Felder zurück','oil')))return move(p.pos-2,true,seen);
  }
  const [kind,,value]=fields[p.pos]??[];
  if(kind==='skip')await pause(p,'Panne');
  if(kind==='shop')await garage(p,p.pos);
  if(kind==='boost')return move(p.pos+value,true,seen);
  if(kind==='back'&&!(await shield(p,'Rutschfeld')))return move(p.pos+value,true,seen);
  if(kind==='shortcut'&&await choose('Abkürzung zu Feld '+value+' nehmen?',[[true,'Abkürzung'],[false,'Hier bleiben']]))return move(value,false,seen);
  if(kind==='card'){
    const card=draw();
    await revealCard(card,'draw',p.name+' zieht eine Karte.',card==='failure'?'Effekt auflösen':'Weiter');
    if(card==='failure'){
      if(!(await shield(p,'Kolbenfresser: drei Felder zurück')))return move(p.pos-3,true,seen);
    }else if(card.startsWith('upgrade:')){
      const mod=card.slice(8);
      if(!p.mods.has(mod)){
        p.mods.add(mod);
      }else{
        await revealCard('turbo','receive',p.name+' hat das Upgrade schon und erhält einen Turbo.');
        p.hand.push('turbo');await trim(p);
      }
    }else{
      p.hand.push(card);await trim(p);

    }
  }
}
function drive(distance){return driveTo(active().pos+distance,true)}
async function driveTo(pos,continuous){
  phase='busy';$('dice-actions').replaceChildren();$('choices').replaceChildren();$('hand').replaceChildren();
  const token=generation;
  await move(pos,continuous,new Set());
  if(token!==generation)return;
  if(active().pos===end){phase='finish';screen('Ziellinie erreicht.',[['Revanche',start,'',true]]);return}
  park();
}
function park(message='Fahrt beendet.'){
  phase='parked';
  const options=[['Zug beenden',next,'',true]];
  armOil(park,options);
  const p=active();
  const card=p.hand.findIndex(id=>parkedActions.includes(id)&&!cardAvailability(id));
  const action=card<0?options[0][1]:()=>play(p.hand[card],card);
  screen(message,options,p.computer?action:undefined);
}


function raceContinuation(){
  if($('race').hidden)return null;
  if($('card-reveal').open)return $('reveal-continue');
  if(phase==='before')return $('dice-actions').querySelector('.roll-button:not(:disabled)');
  return $('choices').querySelector('[data-race-continue]:not(:disabled)');
}
const raceInteractive='button, a, input, select, textarea, label, summary, [contenteditable], [role="button"]';
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||
    event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(!$('race').hidden&&phase==='prompt'&&$('choices').dataset.workshop==='true'){
    const buttons=Array.from($('choices').querySelectorAll('button:not(:disabled)'));
    if(!buttons.length)return;
    const index=buttons.indexOf(document.activeElement);
    if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(event.key)){
      event.preventDefault();
      const direction=['ArrowLeft','ArrowUp'].includes(event.key)?-1:1;
      buttons[index<0?(direction>0?0:buttons.length-1):(index+direction+buttons.length)%buttons.length].focus();
      return;
    }
    if(event.key==='Enter'&&(index>=0||!event.target.closest?.(raceInteractive))){
      event.preventDefault();
      if(!event.repeat)buttons[Math.max(0,index)].click();
      return;
    }
  }
  if(event.key!=='Enter')return;
  const button=raceContinuation();
  if(!button)return;
  if(event.repeat){event.preventDefault();return;}
  if(event.target.closest?.(raceInteractive))return;
  event.preventDefault();
  button.click();
});
document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.target.closest?.(raceInteractive)||
    window.getSelection()?.type==='Range')return;
  raceContinuation()?.click();
});
