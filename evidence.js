// Case generator and character powers, identical in the browser and on the server.
const POWERS=[
 {n:'Visão de Éter',k:'none',d:'Mostra as cidades que o assassino investigou em segredo nesta rodada.'},
 {n:'Chama Azul',k:'none',d:'Você joga outro turno logo depois deste.'},
 {n:'Âncora',k:'agent',d:'Um agente perde o próximo turno.'},
 {n:'Portal',k:'city',d:'Você viaja na hora para qualquer cidade.'},
 {n:'Memória Verde',k:'none',d:'Você recebe uma carta verdadeira que descarta algo.'},
 {n:'Teia de Éter',k:'agent',d:'Protege um agente em segredo até a próxima reunião.'},
 {n:'Supressão',k:'none',d:'O assassino precisa esperar de novo para eliminar alguém.'},
 {n:'Proteção Real',k:'none',d:'Protege você da próxima eliminação até a reunião.'},
 {n:'Brasa Real',k:'none',d:'Seu dado vale 6 neste turno.'},
 {n:'Vigilância',k:'agent',d:'Você vê uma carta de outro agente.'},
 {n:'Arquivo Drakon',k:'none',d:'Você recebe uma carta verdadeira que descarta uma arma.'}];
const killCap=players=>players<=6?1:2;
function orList(a){return a.join(', ').replace(/, ([^,]*)$/,' ou $1')}
function caseCards(ids,killer,weapon,crimeCity,names,weapons,cities,shuffle){
 const card=(kind,ids,text)=>({kind,ids,text,false:false}),all=n=>Array.from({length:n},(_,i)=>i);
 const among=(truth,list,n)=>shuffle([truth,...shuffle(list.filter(i=>i!==truth)).slice(0,n-1)]);
 const seats=Math.max(2,Math.ceil((ids.length-1)/2)+1);
 const testimony=(where,list)=>'Um depoimento colhido em '+where+' aponta para '+orList(list.map(i=>names[i]))+'.';
 return {
  pool:[...ids.filter(i=>i!==killer).map(i=>card('exclude',[i],'O personagem '+names[i]+' não é o assassino.')),
   ...all(weapons.length).filter(i=>i!==weapon).map(i=>card('weaponExclude',[i],'A arma do crime não foi '+weapons[i]+'.')),
   ...all(cities.length).filter(i=>i!==crimeCity).map(i=>card('cityExclude',[i],'O crime original não aconteceu em '+cities[i]+(cities[i].endsWith('.')?'':'.')))],
  suspects:c=>{const list=among(killer,ids,seats);return card('possible',list,testimony(cities[c],list))},
  // Same wording and size as a real testimony, but the killer is never on it.
  lie:(c,target)=>{const list=shuffle([target,...shuffle(ids.filter(i=>i!==target&&i!==killer)).slice(0,seats-1)]);return {...card('possible',list,testimony(cities[c],list)),false:true,slot:0,city:c,target}},
  weapon:(c,n)=>{const list=among(weapon,all(weapons.length),n);return card('weaponPossible',list,'Marcas encontradas em '+cities[c]+' combinam com '+orList(list.map(i=>weapons[i]))+'.')},
  place:(c,n)=>{const list=among(crimeCity,all(cities.length),n);return card('cityPossible',list,'Um relatório achado em '+cities[c]+' situa o crime original em '+orList(list.map(i=>cities[i]))+'.')},
  scene:(c,victim)=>{const list=among(killer,ids.filter(i=>i!==victim),Math.min(3,seats));return card('possible',list,'Na cena da eliminação de '+names[victim]+', os rastros apontam para '+orList(list.map(i=>names[i]))+'.')}
 };
}
function caseSolved(cards,ids,weaponCount,cityCount){
 const left={possible:new Set(ids),weaponPossible:new Set(Array.from({length:weaponCount},(_,i)=>i)),cityPossible:new Set(Array.from({length:cityCount},(_,i)=>i))},no={exclude:'possible',weaponExclude:'weaponPossible',cityExclude:'cityPossible'};
 for(const c of cards){if(c.false)continue;if(no[c.kind])c.ids.forEach(i=>left[no[c.kind]].delete(i));else if(left[c.kind])for(const i of [...left[c.kind]])if(!c.ids.includes(i))left[c.kind].delete(i)}
 return Object.values(left).every(s=>s.size===1);
}
// Every case can be solved: hands and city reports, put together, leave one answer of each kind.
function evidenceCase(ids,killer,weapon,crimeCity,names,weapons,cities,shuffle,handSize=3){
 const make=caseCards(ids,killer,weapon,crimeCity,names,weapons,cities,shuffle);let result;
 for(let attempt=0;attempt<80;attempt++){
  const size=attempt<40?4:attempt<60?3:2,hands=ids.map(()=>[]);let deck=[];
  hands.forEach((hand,o)=>{while(hand.length<handSize){if(!deck.length)deck=shuffle(make.pool);const c=deck.pop();if(c.kind==='exclude'&&c.ids[0]===ids[o]||hand.some(x=>x.text===c.text))continue;hand.push({...c,source:'Carta inicial '+(hand.length+1)})}});
  const reports=cities.map((_,c)=>c%3===0?[make.suspects(c),make.weapon(c,size)]:c%3===1?[make.suspects(c),make.place(c,size)]:[make.weapon(c,size),make.place(c,size)]);result={hands,reports};
  if(caseSolved([...hands.flat(),...reports.flat()],ids,weapons.length,cities.length))break;
 }
 return result;
}
// Between rounds, half of the searched cities get new reports; crime scenes always do.
function refreshCities(claimed,scenes,make,shuffle,cityCount){
 const pick=[...new Set([...scenes.map(s=>s.city),...shuffle(claimed).slice(0,Math.ceil(cityCount/2))])].filter(c=>claimed.includes(c));
 return pick.map((c,i)=>{const s=scenes.find(s=>s.city===c);return {city:c,scene:!!s,cards:[s?make.scene(c,s.victim):i%2?make.place(c,3):make.suspects(c),make.weapon(c,3)]}});
}
// One short public line per bot. The killer uses the same sentences, but may lie.
function botLine(names,cities,me,hints,living,killer,rnd){
 const others=living.filter(i=>i!==me),say=a=>a[rnd(a.length)],list=ids=>ids.map(i=>names[i].split(' ')[0]).join(', ').replace(/, ([^,]*)$/,' ou $1');
 if(!others.length)return 'Sobrou pouca gente. Cuidado.';
 if(killer){const a=others[rnd(others.length)],b=others.filter(i=>i!==a)[0];
  return say(['Tenho um depoimento que aponta para '+list(b===undefined?[a]:[a,b])+'.','Minhas pistas pesam contra '+list([a])+'.','Ainda não tenho certeza, mas '+list([a])+' me preocupa.','Passei por '+say(cities)+' e não achei nada útil.'])}
 const reports=hints.filter(h=>h.kind==='possible'),out=hints.filter(h=>h.kind==='exclude'&&living.includes(h.ids[0])&&h.ids[0]!==me);
 const score=others.map(i=>({i,s:reports.reduce((n,h)=>n+(h.ids.includes(i)?1:-2),0)-(out.some(h=>h.ids[0]===i)?9:0)})).sort((a,b)=>b.s-a.s);
 if(reports.length&&score[0].s>0&&(score.length===1||score[0].s>score[1].s))return 'Minhas pistas pesam contra '+list([score[0].i])+'.';
 if(reports.length&&rnd(3)){const ids=reports[reports.length-1].ids.filter(i=>others.includes(i));if(ids.length)return 'Tenho um depoimento que aponta para '+list(ids)+'.'}
 if(out.length)return list([out[0].ids[0]])+' é inocente. Tenho uma carta que prova.';
 return say(['Ainda não encontrei nada decisivo.','Alguém tem uma pista para trocar comigo?','Reparem em quem quase nunca encontra pistas novas.']);
}
