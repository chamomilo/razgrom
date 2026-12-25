// Разгром • правила забега. Работает без браузера и без игрового движка.
const Dungeon = ((A) => {
  "use strict";
  // Первые 36 залов и арены 37–39 сохраняют номера из старых забегов.
  const depths = [
    ["Каменный бастион","Зал каменного стража","Каменный страж","Удар молота",0x998473,0x762420,0xffa041],
    ["Королевские катакомбы","Двор костяного короля","Костяной король","Костяные пики",0x637b75,0x123f41,0x63ffe1],
    ["Монастырь безмолвия","Собор безмолвия","Владыка безмолвия","Шаг сквозь тень",0x74648b,0x491a68,0xe68aff],
    ["Пепельная кузня","Плавильный зал","Кузнец пепла","Прыжок кузнеца",0x734738,0x49170e,0xff5924],
    ["Ледяные пещеры","Хрустальный трон","Князь инея","Метель",0x628ba9,0x153872,0x86eeff],
    ["Зачумлённые сады","Чумная оранжерея","Чумной жнец","Ядовитая роща",0x58683f,0x24432b,0xb0f54b],
    ["Затонувший храм","Алтарь прилива","Страж прилива","Гнев прилива",0x426e83,0x163d50,0x2ccfff],
    ["Обсерватория","Звёздный купол","Великий архимаг","Звездопад",0x575485,0x231e67,0xffda73],
    ["Багровая цитадель","Эшафот","Алый палач","Багровый таран",0x794449,0x700c1b,0xff3446],
    ["Сердце бездны","Врата затмения","Владыка бездны","Затмение",0x503959,0x27142f,0xff6acc]
  ].map(([name,arena,boss,attack,stone,cloth,light])=>({name,arena,boss,attack,stone,cloth,light}));
  const bosses = depths.map((_,i)=>37+i);
  const library = Array.from({length:depths.length*17},(_,i)=>i<36?i+1:i+1+bosses.length);
  const turns = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
  const supplies = ["Сундук","Бочки","Ящики","Амфоры","Мешки","Дорожный ранец",
    "Плетёная корзина","Ларец лекаря","Железный сейф","Котёл",
    "Сумка путника","Стол алхимика","Оружейная стойка"];
  const ornaments = ["Знамёна", "Щиты", "Цепи", "Подвесные чаши"];
  const contents = ["Лечебное зелье", "Руна огня", "Руна защиты"];
  // Доля залов с припасами. В каждом тайнике только один вид патронов.
  const modes = {
    casual:    {name:"Казуальная",chance:95,player:1,enemy:.5},
    normal:    {name:"Обычная",chance:65,player:1,enemy:1},
    hard:      {name:"Сложная",chance:40,player:.5,enemy:1},
    nightmare: {name:"Кошмарная",chance:35,player:.5,enemy:2},
    endless:   {name:"Бесконечный",chance:65,player:1,enemy:1}
  };
  const healing = 55;
  const prices = [15,45,35,12,12];
  const packs = [40,8];
  const wares = [...contents,"Патроны для пулемёта","Патроны для дробовика"];
  const upgrades=[
    ["Железная кожа","−10% входящего урона"],
    ["Вампиризм","+2 HP за убийство"],
    ["Объём магазинов","+10 пулемёт · +1 дробовик"],
    ["Дополнительное здоровье","+25 HP сейчас и к максимуму"],
    ["Скорость передвижения","+8% к скорости"],
    ["Огневая мощь","+20% к урону оружия"],
    ["Усиление зачарований","+30% к эффектам рун"]
  ];
  const endless=g=>g.mode==="endless";
  const maxHealth=g=>100+25*(g.boosts?.[3]||0);
  const level=(g,index=floorOf(g,g.current))=>(g.base||0)+index+1;
  const theme=(g,index)=>bosses.indexOf(g.floors[index]?.boss??g.carry?.boss);
  function rules(g){
    if(!endless(g))return modes[g.mode];
    const [skin,leech,,,speed,power,magic]=g.boosts;
    return {...modes.endless,enemy:.9**skin,leech:2*leech,speed:1+.08*speed,
      player:1+.2*power,magic:1+.3*magic,hpScale:1+.1*(level(g)-1)};
  }
  function upgrade(g,index){
    if(!g.reward||!endless(g)||!Number.isInteger(index)||!upgrades[index])return g;
    const boosts=g.boosts.slice();
    boosts[index]++;
    const ammo=index===2?{...g.ammo,bonus:boosts[2]}:g.ammo;
    return {...g,boosts,ammo,reward:false,health:g.health+(index===3?25:0)};
  }
  const runes=[
    {name:"Пламенная руна",label:"Пламя",color:0xff6a23,description:"Поджигает цель на 2 секунды, сохраняя урон удара."},
    {name:"Руна заморозки",label:"Заморозка",color:0x5ad9ff,description:"Вдвое замедляет движение врага на 2 секунды."},
    {name:"Руна отравления",label:"Яд",color:0xa8ed42,description:"Отравляет цель на 4 секунды и постепенно наносит урон."},
    {name:"Руна зачарования",label:"Световой клинок",color:0xffef98,description:"Только для меча. Каждый взмах выпускает световой клинок."},
    {name:"Руна урона",label:"Урон +5%",color:0xff375e,description:"Увеличивает урон этого оружия на 5%. Выпадает с мини-боссов."}
  ];
  const lifeCost=35;
  const travelState=()=>({camp:false,checkpoint:null,revivals:0,health:100,gold:0,drops:[],purchases:[0,0,0],sales:{},
    base:0,carry:null,boosts:upgrades.map(()=>0),reward:false,defeated:[],sentries:[],returns:[],explored:{},marks:[],
    runes:runes.map(()=>0),enchant:[null,null,null,null,null]});
  const emptyBag = () => ({inventory:contents.map(()=>0),active:[]});
  const names = ["Склеп", "Бастион", "Часовня", "Ротонда", "Галерея", "Арсенал"];

  function template(id) {
    if(id>=337&&id<=346)return {id,tunnel:true,boss:false,name:"Лабиринт"};
    if(id<0)return {id,secret:true,boss:false,name:"Тайная комната"};
    if(id>=201&&id<=240)return {id,maze:true,boss:false,name:"Перекрёсток"};
    const tier=bosses.indexOf(id), boss=tier!==-1;
    const index=boss?tier:id>=241?library.length+id-241:id-1-(id>36?bosses.length:0);
    const shape=boss?[0,1,2,4,3,5,1,3,2,0][tier]:index%6;
    return {id,boss,shape,columns:Math.floor(index/6),name:boss?depths[tier].arena:names[shape]};
  }

  function random(seed) {
    let word = seed >>> 0;
    return size => {
      word = (word + 0x6D2B79F5) >>> 0;
      let n = Math.imul(word ^ (word >>> 15), word | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return Math.floor(((n ^ (n >>> 14)) >>> 0) * size / 4294967296);
    };
  }

  function shuffle(list, pick) {
    const copy = [...list];
    for (let i=copy.length-1; i>0; --i) {
      const j = pick(i+1);
      [copy[i],copy[j]] = [copy[j],copy[i]];
    }
    return copy;
  }

  // Крайние размеры принадлежат только гоблинам и оркам.
  const heights={goblin:.8,orc:1.3};
  const regularSizes=[.92,1,1.15];
  function sizes(game){
    const pick=random(game.seed^Math.imul(game.current,0x535cab49));
    if(!endless(game)){
      // Основной маршрут и свита стражей сохраняют состав своего этажа.
      // В дополнительных комнатах лабиринта живёт только один вид.
      if(template(game.current).maze)return [level(game)<6?heights.goblin:heights.orc];
      return shuffle(regularSizes,pick);
    }
    // У каждой полной волны есть стая, копейщик и бойцы текущего этажа.
    const {goblin,orc}=heights;
    return [...shuffle([goblin,goblin,goblin,goblin,orc],pick),
      ...shuffle(regularSizes,pick),goblin,goblin];
  }
  function sizeAt(scene,index,count){
    // Если в последнем подкреплении мало мест, не дробим стаю.
    if(scene.rules.hpScale&&count<5)return regularSizes[index%regularSizes.length];
    return scene.sizes[index%scene.sizes.length];
  }
  const species=size=>size===heights.goblin?"goblin":size===heights.orc?"orc":null;

  function interior(last, pick) {
    // Постоянные места под реквизит находятся вне дверей и линии прохода.
    // При повторном использовании меняем содержимое и две детали из пяти.
    const other = (previous,size) => previous === undefined ? pick(size) :
      (previous + 1 + pick(size-1)) % size;
    return {
      stock: other(last?.stock, supplies.length),
      wall: other(last?.wall, ornaments.length),
      item: other(last?.item, contents.length),
      rug: last?.rug ?? pick(3),
      lamp: last?.lamp ?? pick(3),
      relic: last?.relic ?? pick(3)
    };
  }

  const approach=ids=>ids.map((id,i)=>({x:4+i,y:1,id}));
  const beforeBoss=(game,id=game.current)=>game.floors.some(f=>f.main.at(-1).id===id);
  // Запоминаем шаблоны, а не случайные попытки построить непересекающийся путь.
  // В подсчёт прямых включаем вход на арену. Подход к мини-боссу тоже поворачивает.
  const routes=[[],[]];
  for(const [turn,back] of turns)for(const bend of [0,2])for(const h of [0,2]){
    const first=[];
    for(let x=0,y=1;x<4;x++){
      first.push({x,y});
      if(x===turn||x===back){
        y=x===turn?bend:1;
        first.push({x,y});
      }
    }
    for(const tail of [[[3,h],[4,h],[4,1]],[[4,1],[4,h],[5,h]]]){
      const points=first.concat(tail.map(([x,y])=>({x,y})),{x:5,y:1});
      if(new Set(points.map(c=>c.x+6*c.y)).size!==10)continue;
      const lines=points.filter((c,i)=>i>1&&(points[i-2].x===c.x||points[i-2].y===c.y)).length;
      if(lines<=1)routes[lines].push(points.slice(0,9));
    }
  }
  const paths=routes.flat();
  // Шаг сетки равен расстоянию между центрами соседних залов. С запада
  // оставляем место для входа с привала, с востока арены — для лестницы.
  const windingBase=1000,layouts=[],groups=[[],[]];
  const dirs=[[1,0],[0,1],[0,-1],[-1,0]];
  const adjacent=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
  function branchPlan(main,pick){
    const used=main.map((c,i)=>({...c,depth:i})),side=[],extra=[],loops=[];
    const low=Math.min(...main.map(c=>c.y)),high=Math.max(...main.map(c=>c.y));
    const top=low-pick(5-(high-low));
    const free=[];
    for(let x=0;x<=5;x++)for(let y=top;y<top+5;y++){
      if(x===main[9].x+1&&y===main[9].y||used.some(c=>c.x===x&&c.y===y))continue;
      free.push({x,y});
    }
    const parents=new Set();
    function add(q,from,to){
      const index=used.length;
      const c={...q,from,depth:used[from].depth+1};
      (index<14?side:extra).push(c);
      if(to!==undefined)loops.push([index,to]);
      used.push(c);parents.add(from);if(to!==undefined)parents.add(to);
      free.splice(free.indexOf(q),1);
    }
    // Замыкаем поворот с другой стороны. Оба пути ведут через бой,
    // поэтому на пути к арене остаётся девять залов.
    const corners=[];
    for(let i=1;i<=5;i++)for(const q of free)if(adjacent(main[i],q)&&adjacent(main[i+2],q))corners.push([q,i]);
    if(!corners.length)return;
    const [cell,start]=corners[pick(corners.length)];
    add(cell,start,start+2);
    // Раскладываем три боковых зала по разным развилкам.
    for(let i=0;i<3;i++){
      const options=[];
      for(let j=1;j<=7;j++)if(!parents.has(j))for(const q of free)if(adjacent(q,main[j]))options.push([q,j]);
      if(!options.length)return;
      add(...options[pick(options.length)]);
    }
    // На этажах-лабиринтах продлеваем боковые ветки. Переход между
    // соседями с близкой глубиной не сокращает путь до арены.
    for(let i=0;i<4;i++){
      const spans=[],ends=[];
      for(const q of free){
        const adj=[];
        for(let j=1;j<used.length;j++)if(j!==8&&j!==9&&adjacent(used[j],q))adj.push(j);
        for(const a of adj){
          if(a>=10)ends.push([q,a]);
          if(loops.length>=3)continue;
          for(const b of adj)if(a!==b&&(a>=10||b>=10)&&Math.abs(used[a].depth+1-used[b].depth)===1)
            spans.push([q,a,b]);
        }
      }
      const pool=spans.length?spans:ends;
      if(!pool.length)return;
      add(...pool[pick(pool.length)]);
    }
    if(loops.length!==3)return;
    return {main,side,extra,loops};
  }
  function traceRoute(cells,straight=0){
    const last=cells.at(-1),prev=cells.at(-2);
    if(cells.length===10){
      if(last.x<3||cells.some(p=>p.x>last.x))return;
      const pick=random(cells.reduce((h,c)=>Math.imul(h,31)+c.x*11+c.y,719));
      const variants=[];
      for(let i=0;i<4;i++){
        const layout=branchPlan(cells,pick);
        if(!layout)continue;
        variants.push(windingBase+layouts.length);layouts.push(layout);
      }
      if(variants.length)groups[straight].push(variants);
      return;
    }
    for(const [dx,dy] of dirs){
      const x=last.x+dx,y=last.y+dy;
      if(x<0||x>5||cells.some(p=>p.x===x&&p.y===y||Math.abs(p.y-y)>4))continue;
      const lines=straight+Number(!!prev&&(x===prev.x||y===prev.y));
      if(lines<=1)traceRoute([...cells,{x,y}],lines);
    }
  }
  traceRoute([{x:0,y:1}]);
  const design=f=>layouts[f?.path-windingBase];
  function windingFloor(ids,boss,previous,pick,lastPath){
    const choices=groups[Number(pick(100)<6)];
    const prior=design(previous)?.main,last=layouts[lastPath-windingBase]?.main;
    let index=pick(choices.length);
    while([prior,last].includes(layouts[choices[index][0]-windingBase].main))index=(index+1)%choices.length;
    const pool=choices[index],path=pool[pick(pool.length)],plan=layouts[path-windingBase];
    const main=plan.main.slice(0,9).map((c,i)=>({...c,id:ids[i]}));
    const side=plan.side.map(({x,y,from},i)=>({x,y,id:ids[i+9],from:main[from].id}));
    return {path,main,side,boss};
  }
  function arena(f){
    if(design(f))return {...design(f).main[9],id:f.boss};
    return {id:f.boss,x:f.path>=12?5:f.main.at(-1).x+1,y:1};
  }
  function mapBounds(cells){
    const xs=cells.map(c=>c.x),ys=cells.map(c=>c.y);
    return {left:Math.min(...xs),top:Math.min(...ys),
      width:Math.max(...xs)-Math.min(...xs)+1,height:Math.max(...ys)-Math.min(...ys)+1};
  }
  function mapCells(f){
    return [...f.main,arena(f),...f.side,...(f.maze?.cells??[])];
  }
  function makeFloor(ids,boss,previous,pick,lastPath){
    if(ids.length===8)return legacyFloor(ids,boss,pick);
    const roll=pick(100000),pool=routes[Number(roll%5===0)].filter(a=>paths[previous?.path-12]!==a&&paths[lastPath-12]!==a);
    const plan=pool[Math.floor(roll/5)%pool.length],path=12+paths.indexOf(plan);
    const main=plan.map((c,i)=>({...c,id:ids[i<6?i:i+2]})),side=[];
    for(let i=0;i<2;i++){
      const options=[];
      for(const p of main.slice(0,6))for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
        const x=p.x+dx,y=p.y+dy;
        if(x<0||x>3||y<0||y>2||[...main,...side].some(c=>c.x===x&&c.y===y))continue;
        options.push({x,y,id:ids[6+i],from:p.id});
      }
      side.push(options[pick(options.length)]);
    }
    return {path,main,side,boss};
  }
  // Достройка старых сохранений, где было шесть залов.
  function legacyFloor(ids,boss,pick){
    const path=pick(12);
    const [turn, back] = turns[path % 6], bend = path < 6 ? 0 : 2;
    const main = [], side = [];
    let y = 1;
    for (let x=0; x<4; x++) {
      main.push({x,y,id:ids[main.length]});
      if (x === turn || x === back) {
        y = x === turn ? bend : 1;
        main.push({x,y,id:ids[main.length]});
      }
    }
    for (const x of [pick(turn+1),back+pick(4-back)]) {
      const from = main.find(room => room.x === x && room.y === 1).id;
      side.push({x,y:2-bend,id:ids[6+side.length],from});
    }
    return {path,main:main.concat(approach(ids.slice(8))),side,boss};
  }

  // Девять основных и четыре боковых зала. В старых забегах два боковых.
  const rooms = f => [...f.main,...f.side].map(r=>r.id);
  const all = game => game.floors.flatMap(rooms);
  // Отдельные номера не сдвигают идентификаторы старых комнат и их добычи.
  const outskirts=f=>f.rim?Array.from({length:4},(_,i)=>241+4*(f.boss-37)+i):[];
  const halls = f => [...rooms(f),...(f.maze?.cells.map(c=>c.id)??[]),...outskirts(f),f.boss];
  const floorOf = (game,id) => game.floors.findIndex(f => f.boss===-id || tunnel(f)===id || halls(f).includes(id));
  const freshSeed = () => Math.floor(Math.random()*4294967296);

  // Вершины с номерами от 1000 принадлежат дорожкам, а не боевым залам.
  // Между центрами соседних залов 60 м. Даже крупнейшая арена помещается
  // внутри зарезервированного квадрата и не перекрывает внешние ходы.
  const tunnel=f=>300+f.boss;
  // Рост от абсолютной глубины, включая новые десятки бесконечного режима.
  // Округление только один раз, чтобы дробные прибавки не терялись.
  const patrolCount=(game,index=floorOf(game,game.current))=>
    Math.min(Number.MAX_SAFE_INTEGER,Math.round(12*1.125**(level(game,index)-1)));
  const patrolLimit=64;
  const sentryId=(room,spawn)=>room+"/"+spawn;
  const networks=new WeakMap();
  function network(game,f){
    const seed=(game.seed^Math.imul(f.boss,0x21f0aaad)^Math.imul(f.path,0x735a2d97)^(endless(game)?0x762d8ad1:0))>>>0;
    const population=patrolCount(game,game.floors.findIndex(other=>other.boss===f.boss));
    const cached=networks.get(f);
    if(cached?.seed===seed&&cached.population===population)return cached;
    const pick=random(seed),width=29,height=21;
    const mini={id:f.main.at(-1).id,x:width-7,y:height-3},boss={id:f.boss,x:width-3,y:height-3};
    // Восемь залов по ходу движения с северо-запада на юго-восток.
    // Одна пара шагов образует поворот без промежуточного зала.
    const turns=[],skip=pick(4),east=[1,0],south=[0,1];
    let x=2,y=2;
    for(let i=0;i<4;i++){
      if(i===skip)turns.push([east,south]);
      else if(i===0||pick(2))turns.push([east],[south]);
      else turns.push([south],[east]);
    }
    turns.push([east]);
    const rooms=[],spine=[],preferred=new Map();
    function line(dx,dy,n){
      for(let j=0;j<n;j++){
        spine.push([(y-2)*width+x-2,(y-2+dy)*width+x-2+dx]);
        x+=dx;y+=dy;
      }
    }
    for(const [i,steps] of turns.entries()){
      const id=f.main[i].id;
      rooms.push({id,x,y});
      preferred.set(id,steps[0]===east?[0,-1]:[-1,0]);
      for(const [dx,dy] of steps)line(dx,dy,4);
    }
    line(1,0,2);x-=2;line(0,1,2);
    rooms.push(mini,boss);
    // Распределяем необязательные залы по обе стороны от основного хода.
    const free=[];
    for(let x=2;x<width;x+=4)for(let y=2;y<height;y+=4)
      if(!rooms.some(c=>c.x===x&&c.y===y))free.push({x,y});
    const sides=[q=>q.x===2,q=>q.y===2,q=>q.x===width-3,q=>q.y===height-3];
    const optional=[...f.side,...(f.maze?.cells??[])].map(c=>c.id);
    for(const id of [...optional,...outskirts(f)]){
      const needs=f.rim?sides.filter(test=>rooms.filter(test).length<3):[];
      let best=-1,place;
      for(const q of free){
        let score=Infinity;
        for(const c of rooms)score=Math.min(score,(q.x-c.x)**2+(q.y-c.y)**2);
        // Сначала заполняем недостающие стороны. Угол учитывается на обеих.
        score+=2000*needs.filter(test=>test(q)).length;
        score+=pick(31);
        if(score>best){best=score;place=q}
      }
      rooms.push({...place,id});free.splice(free.indexOf(place),1);
    }
    // Единственный коридор за спиной командира. В нём нет перекрёстков.
    const passage={id:2001,x:(mini.x+boss.x)/2,y:(mini.y+boss.y)/2};
    const grid=new Map(),candidates=[];
    let edges=[],points=[];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      if(x===passage.x&&y===passage.y)continue;
      if(rooms.some(c=>Math.abs(x-c.x)<2&&Math.abs(y-c.y)<2))continue;
      const key=y*width+x;
      const q={x,y,id:1000+key,near:[]};
      for(const other of [x&&grid.get(key-1),grid.get(key-width)])if(other)candidates.push([other,q]);
      grid.set(key,q);points.push(q);
    }
    const parent=new Map(points.map(q=>[q,q]));
    function root(v){
      while(parent.get(v)!==v){
        parent.set(v,parent.get(parent.get(v)));
        v=parent.get(v);
      }
      return v;
    }
    function join(a,b){
      edges.push([a.id,b.id]);a.near.push(b);b.near.push(a);
    }
    // Сначала связное дерево по всей площади, затем отдельные перемычки.
    // Комнаты в этом обходе не участвуют. Ни один зал не разрывает лабиринт.
    // У старых сохранений оставляем прежние проходы и координаты игрока.
    // На новых этажах нет обязательной короткой дороги через все залы.
    if(f.twisted)spine.length=0;
    for(const [from,to] of spine){
      const a=grid.get(from),b=grid.get(to);
      parent.set(root(a),root(b));join(a,b);
    }
    const extra=[],deferred=[];
    function connectEdge(a,b){
      const u=root(a),v=root(b);
      if(u===v){extra.push([a,b]);return}
      parent.set(u,v);join(a,b);
    }
    // Сначала прокладываем повороты. Длинные прямые достраиваем там,
    // где без них не соединить две ветки.
    const straight=(a,b)=>a.near.some(q=>q.x+b.x===2*a.x&&q.y+b.y===2*a.y);
    for(const [a,b] of shuffle(candidates,pick)){
      if(a.near.includes(b))continue;
      if(f.twisted&&(straight(a,b)||straight(b,a))&&pick(5))deferred.push([a,b]);
      else connectEdge(a,b);
    }
    for(const [a,b] of deferred)connectEdge(a,b);
    const shortcuts=Math.max(5,Math.round(extra.length*((f.twisted ? .20 : .16)+pick(10)/100)));
    const loops=shuffle(extra,pick);
    if(f.twisted){
      // Перемычки в первую очередь образуют большие петли, а не обход одного столба.
      const big=[],small=[];
      for(const edge of loops){
        const [a,b]=edge,seen=new Set([a]);
        let front=[a];
        for(let i=0;i<7&&!seen.has(b);i++){
          const next=[];
          for(const q of front)for(const p of q.near)if(!seen.has(p)){seen.add(p);next.push(p)}
          front=next;
        }
        (seen.has(b)?small:big).push(edge);
      }
      loops.splice(0,loops.length,...big,...small);
    }
    for(const [a,b] of loops.slice(0,shortcuts))join(a,b);
    const mouths=[],assigned=new Map(),more=[];
    function connect(choices,seen){
      for(const m of choices){
        if(seen.has(m.point))continue;
        seen.add(m.point);
        const other=assigned.get(m.point);
        if(!other||connect(other,seen)){
          assigned.set(m.point,choices);
          return true;
        }
      }
      return false;
    }
    for(const cell of rooms){
      if(cell===boss)continue;
      const possible=cell===mini?[[-1,0],[0,-1]]:!f.twisted&&preferred.has(cell.id)?[preferred.get(cell.id)]:dirs;
      const options=possible
        .map(([dx,dy])=>({dx,dy,cell,point:grid.get((cell.y+dy*2)*width+cell.x+dx*2)})).filter(m=>m.point);
      if(!connect(shuffle(options,pick),new Set()))throw Error("Нет места для входа в зал");
      if(cell.id===f.main.at(-1).id&&!connect(shuffle(options,pick),new Set()))throw Error("Нет второго входа");
      if(f.twisted&&cell!==mini)more.push(options);
    }
    // Каждому обычному залу два разных выхода, части залов — третий.
    // Соседние залы не занимают одну и ту же развилку.
    for(const options of more)if(!connect(shuffle(options,pick),new Set()))throw Error("Нет второго выхода из зала");
    for(const options of shuffle(more,pick))if(pick(2))connect(shuffle(options,pick),new Set());
    for(const [point,choices] of assigned){
      const m=choices.find(o=>o.point===point);
      mouths.push(m);edges.push([m.cell.id,point.id]);
    }
    // Внешний тупик оставляет за треснувшей стеной место для целого тайника.
    const rim=points.filter(p=>p.x===0||p.y===0||p.x===width-1||p.y===height-1);
    const port=rim[pick(rim.length)];
    const vault={x:port.x+(port.x===0?-1:port.x===width-1?1:0),y:port.y,id:2000,near:[]};
    if(port.x===vault.x)vault.y+=port.y===0?-1:1;
    join(port,vault);points.push(vault);
    const protectedPoints=new Set([vault,...mouths.map(m=>m.point)]);
    const tips=shuffle(points.filter(p=>p.near.length===1&&!protectedPoints.has(p)),pick);
    const ends=tips.slice(0,f.twisted?8:3);
    for(const tip of ends)protectedPoints.add(tip);
    // Срезаем пустые ветки до ближайшей развилки, не затрагивая кольца и тайники.
    const removed=new Set();
    for(let tip of tips){
      while(tip.near.length===1&&!protectedPoints.has(tip)){
        const next=tip.near[0];
        removed.add(tip.id);
        next.near.splice(next.near.indexOf(tip),1);
        tip=next;
      }
    }
    points=points.filter(p=>!removed.has(p.id));
    edges=edges.filter(([a,b])=>!removed.has(a)&&!removed.has(b));
    edges.push([mini.id,passage.id],[passage.id,boss.id]);
    const byId=new Map([...points,...rooms,passage].map(p=>[p.id,p]));
    if(f.twisted){
      // Фактический путь нужен только для расстановки патрулей и дальних складов.
      const route=trail({edges,mini,boss},rooms[0].id,mini.id).slice(1,-1);
      for(let j=1;j<route.length;j++)spine.push([route[j-1]-1000,route[j]-1000]);
    }
    // Учитываем реальную длину обхода по коридорам от основного маршрута.
    const distance=new Map();
    for(const [a,b] of spine)for(const key of [a,b])distance.set(grid.get(key),0);
    for(const [point,n] of distance)for(const q of point.near)if(!distance.has(q))distance.set(q,n+1);
    const detours=new Map();
    for(const {cell,point} of mouths)if(!preferred.has(cell.id)&&cell!==mini)
      detours.set(cell.id,Math.min(detours.get(cell.id)??Infinity,distance.get(point)));
    const stores=new Set([...detours.keys()].sort((a,b)=>detours.get(b)-detours.get(a)).slice(0,2));
    // Сохраняем первые 12 мест. Каждый четвёртый новый пост ближе к основной дороге.
    const patrol=random(seed^0x7d125ce);
    const road=spine.map(([a])=>grid.get(a)).filter(q=>!removed.has(q.id)&&!protectedPoints.has(q));
    const sample=list=>list[patrol(list.length)];
    const middle=Math.floor(road.length/2);
    const posts=[sample(road.slice(3,7)),sample(road.slice(middle-1,middle+2)),sample(road.slice(-7,-3))];
    const offRoad=points.filter(q=>!protectedPoints.has(q)&&distance.get(q)>=2);
    const distance2=(p,q)=>(p.x-q.x)**2+(p.y-q.y)**2;
    const spread=offRoad.map(q=>({q,d:Math.min(...posts.map(p=>distance2(p,q)))}));
    const main=road.slice(2,-2).map(q=>({q,d:Math.min(...posts.map(p=>distance2(p,q)))}));
    while(posts.length<Math.min(patrolLimit,population)){
      let best=-1,post;
      const onRoad=posts.length>=12&&posts.length%4===0&&main.some(e=>e.d>0);
      for(const {q,d} of onRoad?main:spread){
        if(!d)continue;
        const score=d+patrol(posts.length<12?9:2);
        if(score>best){best=score;post=q}
      }
      if(!post)break;
      posts.push(post);
      for(const entry of spread)entry.d=Math.min(entry.d,distance2(post,entry.q));
      for(const entry of main)entry.d=Math.min(entry.d,distance2(post,entry.q));
    }
    // Независимый бросок. Добавление сумок не меняет план или позиции врагов.
    const lootPick=random(seed^0x2d1f4a61);
    const spots=shuffle(points.filter(q=>!protectedPoints.has(q)&&q.near.length===2),lootPick);
    const caches=[],count=1+lootPick(3);
    for(const q of spots){
      if(caches.some(c=>distance2(c.point,q)<36))continue;
      caches.push({point:q,next:q.near[lootPick(2)],side:lootPick(2)?1:-1,stock:caches.length===0?10:lootPick(2)?5:11});
      if(caches.length===count)break;
    }
    const result={seed,width,height,step:15,points,rooms,mouths,edges,byId,ends,vault,passage,mini,boss,stores,posts,population,caches};
    networks.set(f,result);
    return result;
  }
  // Маршрут идёт по ходам, даже если у зала мини-босса открыты обе двери.
  function trail(layout,start,goal){
    const graph=new Map();
    for(const [a,b] of layout.edges){
      if(!graph.has(a))graph.set(a,[]);
      if(!graph.has(b))graph.set(b,[]);
      graph.get(a).push(b);graph.get(b).push(a);
    }
    const parent=new Map([[start,null]]);
    for(const id of parent.keys()){
      if(id===goal)break;
      if(id!==start&&id<1000&&!(id===layout.mini.id&&(goal===layout.boss.id||start===layout.boss.id)))continue;
      for(const to of graph.get(id)??[])if(!parent.has(to))parent.set(to,id);
    }
    const path=[];
    if(parent.has(goal))for(let id=goal;id!==null;id=parent.get(id))path.push(id);
    return path.reverse();
  }
  function progress(game,f){
    const mini=f.main.at(-1).id;
    const done=halls(f).filter(id=>id!==mini&&id!==f.boss&&game.cleared.includes(id)).length;
    // Отдельный бросок для этажа, чтобы не менять план, добычу или старые сохранения.
    const need=3+random(game.seed^Math.imul(f.boss,0x51426f37))(2);
    return {mini,done,need,won:game.cleared.includes(mini)};
  }
  function accessible(game,f){
    const {mini,done,need,won}=progress(game,f);
    const list=halls(f).filter(id=>id!==f.boss&&(id!==mini||done>=need||won));
    if(opened(game,-f.boss))list.push(-f.boss);
    return list;
  }
  function maze(f,seed){
    const pick=random(seed^Math.imul(f.boss,0x62a9d9ed));
    const plan=design(f);
    if(plan){
      const ids=mapCells({...f,maze:null}).map(c=>c.id);
      const base=201+4*bosses.indexOf(f.boss);
      ids.push(...shuffle([base,base+1,base+2,base+3],pick));
      const cells=plan.extra.map(({x,y,from},j)=>({x,y,from:ids[from],id:ids[14+j]}));
      return {cells,links:plan.loops.slice(1).map(([a,b])=>[ids[a],ids[b]])};
    }
    // Старые лабиринты занимали прямоугольник 4×3.
    // Петли не могут обойти три последних зала и мини-босса.
    const used=[...f.main.slice(0,6),...f.side],cells=[],links=[];
    const entry=f.main[6]??paths[f.path-12]?.[6];
    const reserved=entry?.x===3?entry:null;
    const free=Array.from({length:12},(_,i)=>({x:i%4,y:Math.floor(i/4)}))
      .filter(c=>!used.some(r=>r.x===c.x&&r.y===c.y));
    if(reserved){
      // Оставляем независимую ветку вместо петли через обязательные три зала.
      const index=free.findIndex(c=>c.x===reserved.x&&c.y===reserved.y);
      free[index]={x:4,y:2-reserved.y};
    }
    const ids=shuffle([0,1,2,3],pick);
    while(free.length){
      // Продлеваем боковые ходы, пока есть соседние пустые клетки.
      const options=used.flatMap(a=>free.filter(b=>adjacent(a,b)).map(b=>[a,b]));
      const branches=options.filter(([a])=>a.from);
      const pool=branches.length?branches:options;
      const [a,b]=pool[pick(pool.length)];
      const cell={...b,id:201+4*bosses.indexOf(f.boss)+ids.pop(),from:a.id};
      free.splice(free.indexOf(b),1);
      cells.push(cell);used.push(cell);
    }
    const pairs=[];
    for(let i=0;i<used.length;i++)for(let j=Math.max(i+1,6);j<used.length;j++){
      const a=used[i],b=used[j];
      if(adjacent(a,b)&&b.from!==a.id)pairs.push([a.id,b.id]);
    }
    links.push(...shuffle(pairs,pick).slice(0,2));
    return {cells,links};
  }
  function addMazes(game){
    const floors=game.floors.slice(),history={...game.history};
    for(const f of floors)history[tunnel(f)]??=interior(undefined,random(game.seed^Math.imul(f.boss,0x263342CD)));
    for(let i=1;i<floors.length;i+=2){
      const f=floors[i];
      if(!endless(game)&&i!==1&&i!==7){
        // Сохраняем старые лабиринты, если в них уже побывали или оставили добычу.
        if(f.maze&&!f.maze.cells.some(({id})=>game.current===id||game.cleared.includes(id)||
            game.taken.some(key=>key%1000===id)||game.drops.some(d=>d.room===id))){
          const {maze:old,...base}=f;
          floors[i]=base;
        }
        continue;
      }
      if(f.maze)continue;
      const layout=maze(f,game.seed);
      floors[i]={...f,maze:layout};
      for(const {id} of layout.cells)history[id]=interior(history[id],random(game.seed^Math.imul(id,0x345627bd)));
    }
    for(const [i,f] of floors.entries()){
      if(f.rim!==undefined)continue;
      // Сохранённые координаты и уже начатые склады привязаны к прежней сети.
      if((game.current===tunnel(f)&&game.position)||game.taken.some(k=>k>=1000&&halls(f).includes(k%1000))){
        floors[i]={...f,rim:false};
        continue;
      }
      floors[i]={...f,rim:true};
      for(const id of outskirts(floors[i]))history[id]=interior(history[id],random(game.seed^Math.imul(id,0x345627bd)));
    }
    for(const [i,f] of floors.entries()){
      if(f.twisted!==undefined)continue;
      const hub=tunnel(f),rooms=halls(f);
      const visited=game.current===hub||game.explored[hub]||game.sentries.some(key=>key.startsWith(hub+"/"))||
        game.taken.some(key=>key%1000===hub||rooms.includes(key%1000))||rooms.some(id=>game.cleared.includes(id));
      floors[i]={...f,twisted:!visited};
    }
    return {...game,floors,history};
  }
  // Треснувшую стену ищем в тупике общей сети. Содержимое прежних тайников сохраняется.
  // Единственная кучка в этой комнате хранит и факт открытия, и факт подбора.
  const vaultCenter=6.5;
  const vaultAmmo=[20,5,0];
  const opened=(game,id)=>game.drops.some(c=>c.room===id);
  function secret(game,f){
    const pick=random(game.seed^Math.imul(f.boss,0x69f2cba1));
    if(pick(100)>=30)return null;
    pick(1); // Бросок позиции в старых сохранениях.
    return {id:-f.boss,from:tunnel(f),rune:pick(4),amount:100+pick(31)};
  }
  function breach(game){
    if(game.camp||game.finished||game.reward)return game;
    const f=game.floors[floorOf(game,game.current)],s=secret(game,f);
    if(!s||game.current!==s.from||opened(game,s.id))return game;
    const look={stock:0,wall:1,item:0,rug:1,lamp:0,relic:2};
    const pile={room:s.id,spawn:0,x:vaultCenter,y:vaultCenter,amount:s.amount,rune:s.rune,taken:false};
    return {...game,drops:[...game.drops,pile],history:{...game.history,[s.id]:look}};
  }

  function start(seed = freshSeed(), previous = null, mode=previous?.mode??"normal") {
    seed = seed >>> 0;
    const pick = random(seed);
    const seen = previous ? all(previous) : [];
    const unused = shuffle(library.filter(id => !seen.includes(id)), pick);
    // По четыре новых зала на этаж. Знакомые переносим с другого этажа.
    // В каждом таком наборе сохраняем первый зал, чтобы можно было сравнить его обстановку.
    const shift = 1+pick(bosses.length-1);
    const order=mode==="endless"?shuffle(bosses,pick):bosses;
    if(mode==="endless"&&order[0]===previous?.floors.at(-1).boss){
      const swap=1+pick(order.length-1);
      [order[0],order[swap]]=[order[swap],order[0]];
    }
    let lastPath=previous?.floors.at(-1)?.path;
    const floors = order.map((boss,i) => {
      let ids;
      if (previous) {
        const [first, ...rest] = rooms(previous.floors[(i+shift)%bosses.length]);
        const familiar = [first, ...shuffle(rest,pick).slice(0,8)];
        const next = unused.splice(0,4);
        ids = [next[0],...shuffle([...next.slice(1),...familiar],pick)];
      } else {
        ids = unused.splice(0,13);
      }
      const floor=windingFloor(ids,boss,previous?.floors[i],pick,lastPath);
      floor.twisted=true;
      lastPath=floor.path;
      return floor;
    });
    const history = {...previous?.history}, before = {};
    for(const f of floors)history[tunnel(f)]=interior(history[tunnel(f)],random(seed^Math.imul(f.boss,0x263342CD)));
    for (const id of [...floors.flatMap(rooms),...bosses]) {
      if (previous && (seen.includes(id) || bosses.includes(id))) before[id] = history[id];
      history[id] = interior(history[id],pick);
    }
    return addMazes({
      version:2, number:(previous?.number || 0)+1, seed, deaths:0, floors, mode,
      current:floors[0].main[0].id, cleared:[], taken:[], ...emptyBag(), ...travelState(),
      ammo:{...A.fresh(),reserve:A.startingReserve()}, history, before, finished:false
    });
  }

  function die(game,seed) {
    if (game.finished) return game;
    if (game.deaths === 2) return start(seed,game);
    const {position,...rest}=game;
    return {...rest, deaths:game.deaths+1, health:maxHealth(game), active:[], ammo:{...A.fresh(game.boosts[2]),reserve:game.ammo.reserve.slice()},
      ...(game.checkpoint===null?{}:{current:game.checkpoint,camp:true})};
  }

  function clear(game) {
    if (game.finished || game.current<0 || game.current>=337 || game.cleared.includes(game.current)) return game;
    return {...game, cleared:[...game.cleared,game.current]};
  }

  // Ключ равен номеру зала или тоннеля плюс 1000 за каждое дополнительное место.
  function extraSlots(game,id){
    const floor=game.floors[floorOf(game,id)];
    if(!floor||id<=0||id===floor.boss)return 0;
    const layout=network(game,floor);
    if(id===tunnel(floor))return layout.caches.length;
    if(layout.stores.has(id))return 2;
    return (hasSupplies(game,id,true)||game.taken.includes(id+1000))&&random(game.seed^Math.imul(id,0x2979ace3))(5)===0?1:0;
  }
  function extraKey(game,key){
    return Number.isInteger(key)&&key>=1000&&key<4000&&Math.floor(key/1000)<=extraSlots(game,key%1000);
  }
  function stockAt(game,key){
    const id=key%1000,slot=Math.floor(key/1000),look=game.history[id];
    if(slot===0)return look;
    const pick=random(game.seed^Math.imul(id,0x4692231));
    const stock=id>=337?network(game,game.floors[floorOf(game,id)]).caches[slot-1].stock:
      (look.stock+1+pick(supplies.length-2)+slot-1)%supplies.length;
    const item=(look.item+slot)%contents.length;
    return {...look,stock,item};
  }
  function suppliesIn(game,id=game.current,includeTaken=false){
    if(id<=0)return [];
    const list=[],count=extraSlots(game,id);
    for(let slot=0;slot<=count;slot++){
      const key=id+slot*1000;
      if((slot||hasSupplies(game,id,true))&&(includeTaken||!game.taken.includes(key)))
        list.push({key,slot,...stockAt(game,key)});
    }
    return list;
  }
  // Результат закреплён за залом. Заходить повторно ради нового броска бесполезно.
  function hasSupplies(game,id=game.current,includeTaken=false) {
    if(id<=0||!includeTaken&&game.taken.includes(id))return false;
    if(id>=1000)return extraKey(game,id);
    const roll=random(game.seed^Math.imul(id,0x71b4ad87));
    return id>=337||roll(100)<modes[game.mode].chance;
  }
  // Отдельная последовательность для добычи не влияет на план этажей.
  // Не повторяем количество патронов одного вида в двух соседних тайниках.
  function loot(game,key=game.current) {
    if(key%1000!==game.current||!hasSupplies(game,key))return [0,0,0];
    const pick=random(game.seed^0x7d394e51);
    let belt=pick(61),shells=pick(26);
    for(let i=0;i<game.taken.length;i++){
      belt=(belt+1+pick(60))%61;
      shells=(shells+1+pick(25))%26;
    }
    const type=pick(100)<60?0:1;
    // Бензин — отдельный запас. Раз в четыре тайника выдаём полную канистру.
    const fuel=Number((game.taken.length+game.seed)%4===3);
    return [type===0?20+belt:0,type===1?5+shells:0,fuel];
  }

  function take(game,key=game.current) {
    if (game.finished || game.camp || key%1000!==game.current || !hasSupplies(game,key)) return game;
    const inventory=game.inventory.slice();
    inventory[stockAt(game,key).item]++;
    const reserve=loot(game,key).map((count,i)=>game.ammo.reserve[i]+count);
    const ammo={...game.ammo,loaded:game.ammo.loaded.slice(),reserve};
    return {...game,inventory,ammo,taken:[...game.taken,key]};
  }

  function canUse(game,item,hp) {
    return !game.finished && hp>0 && Number.isInteger(item) && game.inventory[item]>0 &&
      (item===0 ? hp<maxHealth(game) : !game.active.includes(item));
  }

  // Зелье восстанавливает здоровье сразу. Два разных усиления могут действовать вместе.
  function use(game,item,hp) {
    if (!canUse(game,item,hp)) return null;
    const inventory=game.inventory.slice();
    inventory[item]--;
    const active=item===0 ? game.active : [...game.active,item];
    const health=item===0 ? Math.min(maxHealth(game),hp+healing) : hp;
    return {game:{...game,inventory,active,health},hp:health};
  }

  // За каждым противником закреплён один бросок на весь забег, в том числе после смерти.
  function coinRoll(seed,room,spawn){
    const pick=random(seed^Math.imul(room,0x19660d)^Math.imul(spawn+1,0x85ebca6b));
    return pick(100)<8 ? 10+pick(37) : 0;
  }
  function runeRoll(seed,room,spawn,mini=false){
    const pick=random(seed^Math.imul(room,0x632be5ab)^Math.imul(spawn+1,0x27d4eb2d));
    if(pick(100)>=10)return null;
    return mini?4:pick(4);
  }
  function bossGold(seed,room){
    const pick=random(seed^Math.imul(room,0x126ad39));
    return 20+(pick(2)?10+pick(31):0);
  }
  function drop(game,{spawn,x,y,role,boss,mini}){
    const room=game.current;
    if(room<0||game.camp||game.finished)return game;
    if(template(room).tunnel){
      const id=sentryId(room,spawn);
      if(!Number.isInteger(spawn)||spawn<0||spawn>=patrolCount(game)||!Number.isFinite(x)||!Number.isFinite(y))return game;
      const old=game.returns.find(q=>q.room===room&&q.spawn===spawn);
      if(old?.left>0)return game;
      const pending={room,spawn,x,y,left:60};
      game={...game,returns:[...game.returns.filter(q=>q!==old),pending]};
      // Противник возрождается, его первоначальный бросок добычи остаётся единственным.
      if(game.sentries.includes(id))return game;
      game={...game,sentries:[...game.sentries,id]};
    }
    if(game.drops.some(c=>c.room===room&&c.spawn===spawn))return game;
    if(boss){
      if(!bosses.includes(room)||spawn!==0||game.defeated.includes(room))return game;
      game={...game,defeated:[...game.defeated,room],reward:endless(game)};
    }
    const amount=boss?bossGold(game.seed,room):coinRoll(game.seed,room,spawn);
    const rune=mini&&beforeBoss(game)?runeRoll(game.seed,room,spawn,true):
      role==="mage"?runeRoll(game.seed,room,spawn):null;
    if(!amount&&rune===null)return game;
    return {...game,drops:[...game.drops,{room,spawn,x,y,amount,rune,taken:false}]};
  }
  const piles=game=>game.camp?[]:game.drops.filter(c=>c.room===game.current&&!c.taken);
  function collect(game,p){
    const near=piles(game).filter(c=>Math.hypot(p.x-c.x,p.y-c.y)<1.55);
    if(!near.length)return game;
    const gold=game.gold+near.reduce((sum,c)=>sum+c.amount,0);
    const stock=game.runes.slice();
    for(const c of near)if(c.rune!==null)stock[c.rune]++;
    const ammo=game.current<0?{...game.ammo,reserve:game.ammo.reserve.map((n,i)=>n+vaultAmmo[i])}:game.ammo;
    return {...game,gold,runes:stock,ammo,drops:game.drops.map(c=>near.includes(c)?{...c,taken:true}:c)};
  }
  function enchant(game,slot,rune){
    if(!game.camp||!Number.isInteger(slot)||slot<0||slot>=game.enchant.length)return game;
    if(rune!==null&&(!Number.isInteger(rune)||!game.runes[rune]||rune===3&&slot!==3))return game;
    const old=game.enchant[slot];
    if(old===rune)return game;
    const stock=game.runes.slice(),equipped=game.enchant.slice();
    if(old!==null)stock[old]++;
    if(rune!==null)stock[rune]--;
    equipped[slot]=rune;
    return {...game,runes:stock,enchant:equipped};
  }
  // Запас привязан к привалу. Открытие лавки, смерть и загрузка не меняют бросок.
  function shipment(game,id){
    if(id===0)return game.carry.remaining;
    const pick=random(game.seed^Math.imul(id,0x2ceb93a7));
    return prices.map(()=>1+pick(10));
  }
  function remaining(game){
    return shipment(game,game.current).map((count,i)=>count-(game.sales[game.current]?.[i]||0));
  }
  function buy(game,item){
    if(!game.camp||!Number.isInteger(item)||!prices[item]||game.gold<prices[item]||!remaining(game)[item])return game;
    const sold=game.sales[game.current]?.slice()??prices.map(()=>0);
    sold[item]++;
    const sales={...game.sales,[game.current]:sold};
    const next={...game,sales,gold:game.gold-prices[item]};
    if(item<contents.length){
      next.inventory=game.inventory.slice();
      next.inventory[item]++;
    }else{
      const slot=item-contents.length;
      next.ammo={...game.ammo,reserve:game.ammo.reserve.slice()};
      next.ammo.reserve[slot]+=packs[slot];
    }
    return next;
  }
  function rest(game){
    return game.camp?{...game,health:maxHealth(game)}:game;
  }
  function checkpoint(game,health){
    if(!game.camp||game.finished)return game;
    return {...game,checkpoint:game.current,health};
  }
  function restoreLives(game){
    if(!game.camp||game.finished||game.checkpoint!==game.current||!game.deaths||game.gold<lifeCost)return game;
    return {...game,deaths:0,gold:game.gold-lifeCost,revivals:game.revivals+1};
  }
  function exits(game) {
    if (game.finished || game.reward) return [];
    if(game.camp&&game.current===0)return [game.floors[0].main[0].id];
    const n = floorOf(game,game.current), f = game.floors[n];
    if(game.current<0)return [tunnel(f)];
    if(game.current===tunnel(f))return accessible(game,f);
    if (!game.cleared.includes(game.current)) return [];
    if(game.camp)return [game.floors[n+1]?.main[0].id??0,f.boss];
    if (game.current === f.boss) return [game.floors[n+1]?.main[0].id ?? 0,f.main.at(-1).id];
    if (game.current === f.main.at(-1).id)return [f.boss,tunnel(f)];
    const back=[];
    if(game.current===f.main[0].id){
      if(n>0)back.push(game.floors[n-1].boss);
      else if(game.base)back.push(0);
    }
    return [tunnel(f),...back];
  }

  // Сохраняем баланс и последний привал, чтобы размер сохранения не рос с числом десяток.
  function nextCycle(game){
    const seed=random(game.seed^0x73c1e457)(4294967296);
    const next=start(seed,game);
    const earned=game.runes.slice();
    for(const rune of game.enchant)if(rune!==null)earned[rune]++;
    const carry={boss:game.current,remaining:remaining(game),
      inventory:game.inventory.map((n,i)=>n+Number(game.active.includes(i))),
      reserve:game.ammo.reserve.slice(),gold:game.gold,runes:earned};
    return {...next,base:game.base+bosses.length,carry,number:game.number,deaths:game.deaths,
      checkpoint:game.checkpoint===null?null:0,boosts:game.boosts,health:game.health,gold:game.gold,
      runes:game.runes,enchant:game.enchant,inventory:game.inventory,active:game.active,ammo:refuel(game)};
  }
  const refuel=g=>({...g.ammo,loaded:[g.ammo.loaded[0],g.ammo.loaded[1],A.capacity[2]]});
  function enter(game,id) {
    if (!exits(game).includes(id)) return game;
    if (id===0){
      if(!endless(game))return {...game,finished:true};
      if(game.current===game.floors.at(-1).boss)return nextCycle(game);
      return {...game,current:0,camp:true,active:[]};
    }
    const from=floorOf(game,game.current),to=floorOf(game,id);
    // Назад можно выйти только после зачистки. Снова зайти за бесплатной заправкой нельзя.
    const replenish=to>from&&!game.cleared.includes(id);
    const ammo=replenish?refuel(game):game.ammo;
    const {position,...rest}=game;
    return {...rest,current:id,camp:false,ammo,active:from===to||game.camp?game.active:[]};
  }

  // Межэтажный проход связан с ареной верхнего этажа. В сам зал ведёт отдельный выход из пещеры.
  function travel(game,id,health){
    if(!exits(game).includes(id))return game;
    if(endless(game)&&id===0&&!game.camp){
      const current=game.current===game.floors.at(-1).boss?game.current:0;
      return {...game,current,camp:true,health,active:[]};
    }
    const from=floorOf(game,game.current),to=floorOf(game,id);
    if(!game.camp&&id&&from!==to){
      return {...game,current:game.floors[Math.min(from,to)].boss,camp:true,health,active:[]};
    }
    return {...enter(game,id),health};
  }

  // В старых сохранениях все взятые припасы уже применены.
  function restore(saved) {
    if(saved)saved={...travelState(),...saved};
    if(Array.isArray(saved?.enchant)&&saved.enchant.length===4)saved.enchant=[...saved.enchant,null];
    // В 0.19.0 номер врага занимал две последние цифры. Новые номера могут быть больше 99.
    if(Array.isArray(saved?.sentries))saved.sentries=saved.sentries.map(id=>
      Number.isInteger(id)&&id%100<12?sentryId(Math.floor(id/100),id%100):id);
    if(Array.isArray(saved?.runes)&&saved.runes.length===4)saved.runes=[...saved.runes,0];
    if(Array.isArray(saved?.carry?.runes)&&saved.carry.runes.length===4)
      saved.carry={...saved.carry,runes:[...saved.carry.runes,0]};
    if (saved && saved.mode===undefined) saved={...saved,mode:"normal"};
    if (saved && saved.inventory===undefined && saved.active===undefined) saved={...saved,...emptyBag()};
    if (saved && saved.ammo===undefined) saved={...saved,ammo:A.fresh()};
    if(saved?.version===1){
      // Достраиваем нижние этажи на месте. Посещённые залы и добыча не меняются.
      if(!valid(saved,true))return null;
      const pick=random(saved.seed^0x4917fa03),seen=new Set(all(saved));
      const pool=shuffle(library.filter(id=>!seen.has(id)),pick);
      const floors=saved.floors.slice(),history={...saved.history};
      for(const boss of bosses.slice(3)){
        const f=makeFloor(pool.splice(0,floors[0].main.length+2),boss,null,pick);
        floors.push(f);
        for(const id of [...rooms(f),boss])history[id]=interior(history[id],pick);
      }
      saved={...saved,version:2,floors,history,finished:false};
    }
    if(!valid(saved))return null;
    if(saved.floors[0].main.length===6){
      // Достраиваем старый маршрут с тем же зерном, не сбрасывая открытые арки.
      const pick=random(saved.seed^0x735910ab),used=new Set(all(saved));
      const pool=shuffle(library.filter(id=>!used.has(id)),pick);
      const history={...saved.history},cleared=saved.cleared.slice();
      const floors=saved.floors.map(f=>{
        const ids=pool.splice(0,3);
        const tail=f.path>=12?paths[f.path-12].slice(6).map((c,i)=>({...c,id:ids[i]})):approach(ids);
        for(const {id} of tail){
          history[id]=interior(history[id],pick);
          if(saved.current===f.boss||saved.cleared.includes(f.boss))cleared.push(id);
        }
        return {...f,main:f.main.concat(tail)};
      });
      saved={...saved,floors,history,cleared};
    }
    return addMazes(saved);
  }

  function validPlan(f,i,seed){
    if(f.twisted!==undefined&&typeof f.twisted!=="boolean")return false;
    if(f.rim!==undefined&&typeof f.rim!=="boolean")return false;
    if(f.path>=windingBase){
      const plan=design(f);
      if(!Number.isInteger(f.path)||!plan||f.main.length!==9||f.side.length!==4||
        !f.main.every((c,i)=>!c.from&&c.x===plan.main[i].x&&c.y===plan.main[i].y)||
        !f.side.every((c,i)=>c.x===plan.side[i].x&&c.y===plan.side[i].y&&c.from===f.main[plan.side[i].from].id))return false;
      if(f.maze===undefined)return true;
      if(i%2!==1)return false;
      const expected=maze(f,seed);
      return f.maze.cells.length===4&&expected.cells.every(({id,x,y,from},j)=>{
        const c=f.maze.cells[j];
        return id===c.id&&x===c.x&&y===c.y&&from===c.from;
      })&&JSON.stringify(f.maze.links)===JSON.stringify(expected.links);
    }
    const cells=[...f.main.slice(0,6),...f.side];
    if(f.path>=12){
      const route=paths[f.path-12];
      if(!route||![6,9].includes(f.main.length)||!route.slice(0,f.main.length).every(({x,y},j)=>x===f.main[j].x&&y===f.main[j].y)||
         f.side.some(c=>!f.main.slice(0,6).some(p=>p.id===c.from)||
           route.slice(6).some(p=>p.x===c.x&&p.y===c.y)))return false;
    }else if(![6,9].includes(f.main.length)||f.main.slice(6).some((c,j)=>c.x!==4+j||c.y!==1))return false;
    if(f.side.length!==2||f.main[0].x!==0||f.main[0].y!==1||
       f.main[5].x!==3||f.main[5].y!==1||!cells.every(c=>Number.isInteger(c.x)&&c.x>=0&&c.x<4&&
       Number.isInteger(c.y)&&c.y>=0&&c.y<3)||new Set(cells.map(c=>c.x+4*c.y)).size!==8||
       !f.main.every((c,j)=>!c.from&&(!j||adjacent(c,f.main[j-1])))||
       !f.side.every(c=>f.main.some(parent=>parent.id===c.from&&adjacent(c,parent))))return false;
    // У старых забегов ещё нет дополнительных перекрёстков.
    if(f.maze===undefined)return true;
    if(i%2!==1)return false;
    const expected=maze(f,seed);
    return f.maze.cells.length===4&&expected.cells.every(({id,x,y,from},j)=>{
      const cell=f.maze.cells[j];
      return id===cell.id&&x===cell.x&&y===cell.y&&from===cell.from;
    })&&JSON.stringify(f.maze.links)===JSON.stringify(expected.links);
  }

  // Сохранение не содержит ссылок на объекты сцены. Проверяем его перед загрузкой.
  function valid(game,legacy=false) {
    try {
      const arenas=legacy?bosses.slice(0,3):bosses;
      const natural=n=>Number.isSafeInteger(n)&&n>=0;
      const counts=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(natural);
      const loop=endless(game),carry=game.carry;
      if(!natural(game.base)||game.base%bosses.length||!counts(game.boosts,upgrades.length)||
        typeof game.reward!=="boolean"||!Array.isArray(game.defeated)||
        new Set(game.defeated).size!==game.defeated.length||!game.defeated.every(id=>arenas.includes(id)))return false;
      const spent=game.boosts.reduce((sum,n)=>sum+n,0);
      if(loop){
        if(legacy||game.finished||spent+Number(game.reward)!==game.base+game.defeated.length||
           game.reward&&(game.camp||!game.defeated.includes(game.current)))return false;
      }else if(game.base||spent||game.reward)return false;
      if(game.base){
        if(!arenas.includes(carry.boss)||carry.boss===game.floors[0].boss||!natural(carry.gold)||
           !counts(carry.inventory,3)||!counts(carry.reserve,3)||!counts(carry.runes,runes.length)||
           !counts(carry.remaining,prices.length)||carry.remaining.some(n=>n>10))return false;
      }else if(carry!==null)return false;
      if (game?.version !== (legacy?1:2) || typeof game.mode!=="string" || !Object.hasOwn(modes,game.mode) ||
          !Number.isSafeInteger(game.number) || game.number<1 ||
          ![0,1,2].includes(game.deaths) || game.floors.length !== arenas.length ||
          typeof game.finished !== "boolean" || !Array.isArray(game.cleared) ||
          !Array.isArray(game.taken) || new Set(game.taken).size!==game.taken.length ||
          !Array.isArray(game.inventory) || game.inventory.length!==contents.length ||
          !Array.isArray(game.active) || new Set(game.active).size!==game.active.length ||
          !game.active.every(i=>i===1 || i===2)) return false;
      const ids = all(game);
      if (!game.floors.every(f=>f.main.length===game.floors[0].main.length)||new Set(ids).size!==ids.length ||
          !ids.every(id=>library.includes(id)&&(!legacy||id<=36))) return false;
      if(new Set(game.floors.map(f=>f.boss)).size!==arenas.length)return false;
      if (!game.floors.every((f,i)=>(loop?arenas.includes(f.boss):f.boss===bosses[i])&&validPlan(f,i,game.seed)))return false;
      const present = game.floors.flatMap(halls);
      const tunnels=game.floors.map(tunnel);
      if(!Array.isArray(game.marks)||!game.marks.every(m=>
        (present.includes(m.room)||tunnels.includes(m.room)||m.room<0&&opened(game,m.room))&&
        natural(m.kind)&&m.kind<5&&[m.x,m.y,m.a].every(Number.isFinite)&&m.x>=0&&m.x<500&&m.y>=0&&m.y<400))return false;
      if(!game.explored||typeof game.explored!=="object"||Array.isArray(game.explored))return false;
      for(const [key,ids] of Object.entries(game.explored)){
        const i=tunnels.indexOf(Number(key));
        if(i<0||String(tunnels[i])!==key||!Array.isArray(ids)||new Set(ids).size!==ids.length)return false;
        const {byId,points}=network(game,game.floors[i]);
        if(ids.length>points.length||!ids.every(id=>byId.get(id)?.near))return false;
      }
      const sentries=new Set(game.sentries);
      if(!Array.isArray(game.sentries)||sentries.size!==game.sentries.length)return false;
      if(!Array.isArray(game.returns))return false;
      const returning=new Set();
      for(const q of game.returns){
        const key=sentryId(q.room,q.spawn);
        if(!natural(q.room)||!natural(q.spawn)||!sentries.has(key)||returning.has(key)||
          ![q.x,q.y,q.left].every(Number.isFinite)||q.x<0||q.y<0||q.x>=481||q.y>=361||q.left<0||q.left>60)return false;
        returning.add(key);
      }
      for(const id of sentries){
        if(typeof id!=="string")return false;
        const [room,spawn]=id.split("/").map(Number),i=tunnels.indexOf(room);
        if(i<0||!natural(spawn)||spawn>=patrolCount(game,i)||sentryId(room,spawn)!==id)return false;
      }
      const campId=id=>id===0?!!carry:(loop?arenas:arenas.slice(0,-1)).includes(id)&&game.cleared.includes(id);
      if(typeof game.camp!=="boolean"||game.camp&&(game.finished||!campId(game.current))||
        !Number.isFinite(game.health)||game.health<=0||game.health>maxHealth(game)||
        !Number.isSafeInteger(game.gold)||game.gold<0||!Array.isArray(game.drops)||
        !counts(game.purchases,3)||!game.sales||typeof game.sales!=="object"||Array.isArray(game.sales))return false;
      // purchases — покупки в сохранениях до 0.13. Новые продажи учитываем по привалам.
      const bought=[...game.purchases,0,0];
      for(const [key,sold] of Object.entries(game.sales)){
        const id=Number(key);
        if(String(id)!==key||!campId(id)||!counts(sold,prices.length))return false;
        const limits=shipment(game,id);
        for(const [i,n] of sold.entries()){
          if(n>limits[i])return false;
          bought[i]+=n;
        }
      }
      const extra=carry?.reserve.slice()??A.startingReserve();
      packs.forEach((size,i)=>extra[i]+=size*bought[i+contents.length]);
      const drops=new Set();
      let total=carry?.gold??0;
      const stock=carry?.runes.slice()??runes.map(()=>0);
      for(const c of game.drops){
        const key=c.room+"/"+c.spawn;
        const boss=c.spawn===0&&game.defeated.includes(c.room);
        if(drops.has(key)||!Number.isSafeInteger(c.spawn)||c.spawn<0||
          !Number.isFinite(c.x)||!Number.isFinite(c.y)||typeof c.taken!=="boolean")return false;
        if(c.room<0){
          const f=game.floors.find(f=>-f.boss===c.room),s=f&&secret(game,f);
          if(!s||c.spawn!==0||c.amount!==s.amount||c.rune!==s.rune||!game.history[c.room]||
             c.x!==vaultCenter||c.y!==vaultCenter||
             (c.taken||game.current===c.room)&&!halls(f).some(id=>game.cleared.includes(id)))return false;
          if(c.taken)vaultAmmo.forEach((n,i)=>extra[i]+=n);
        }else if(!(present.includes(c.room)||tunnels.includes(c.room)&&c.rune===null&&sentries.has(key))||!c.amount&&c.rune===null||
          (boss?bossGold(game.seed,c.room):coinRoll(game.seed,c.room,c.spawn))!==c.amount||
          c.rune===4&&!beforeBoss(game,c.room)||
          c.rune!==null&&runeRoll(game.seed,c.room,c.spawn,c.rune===4)!==c.rune)return false;
        drops.add(key);
        if(c.taken){total+=c.amount;if(c.rune!==null)stock[c.rune]++}
      }
      if(!A.valid(game.ammo,game.taken.length,game.boosts[2],extra))return false;
      if(!Array.isArray(game.enchant)||game.enchant.length!==5||!counts(game.runes,runes.length))return false;
      for(const [slot,rune] of game.enchant.entries()){
        if(rune===null)continue;
        if(!Number.isInteger(rune)||!stock[rune]||rune===3&&slot!==3)return false;
        stock[rune]--;
      }
      if(!stock.every((count,i)=>game.runes[i]===count))return false;
      if(!game.defeated.every(id=>drops.has(id+"/0")))return false;
      if(game.checkpoint!==null&&!campId(game.checkpoint))return false;
      if(!Number.isSafeInteger(game.revivals)||game.revivals<0||
        game.gold+game.revivals*lifeCost+bought.reduce((sum,n,i)=>sum+n*prices[i],0)!==total)return false;
      const validLook = v => v && [supplies.length,4,3,3,3,3].every((limit,j)=>{
        const n = v[["stock","wall","item","rug","lamp","relic"][j]];
        return Number.isInteger(n) && n>=0 && n<limit;
      });
      return (present.includes(game.current)||tunnels.includes(game.current)||game.camp&&game.current===0||game.current<0&&opened(game,game.current)) &&
        present.every(id=>validLook(game.history[id])) &&
        Object.values(game.history).every(validLook) && Object.values(game.before).every(validLook) &&
        game.cleared.every(id=>present.includes(id)) &&
        game.taken.every(id=>present.includes(id)||tunnels.includes(id)&&validLook(game.history[id])||
          extraKey(game,id)) &&
        game.inventory.every((count,i)=>Number.isInteger(count) && count>=0 &&
          count+Number(game.active.includes(i))<=bought[i]+(carry?.inventory[i]??0)+game.taken.filter(id=>stockAt(game,id).item===i).length);
    } catch { return false; }
  }
  return {start,die,clear,enter,travel,exits,take,loot,hasSupplies,canUse,use,restore,valid,template,rooms,all,floorOf,supplies,ornaments,contents,healing,modes,depths,bosses,library,
    prices,wares,packs,remaining,drop,piles,collect,buy,rest,runes,enchant,lifeCost,checkpoint,restoreLives,
    level,theme,endless,maxHealth,rules,upgrades,upgrade,sizes,sizeAt,species,regularSizes,
    halls,arena,mapBounds,mapCells,beforeBoss,secret,breach,opened,vaultCenter,vaultAmmo,
    network,tunnel,progress,accessible,trail,suppliesIn,patrolCount,sentryId};
})(typeof module!=="undefined"&&module.exports?require("./ammo"):Ammo);
if (typeof module !== "undefined" && module.exports) module.exports = Dungeon;
