(()=>{
  "use strict";
  const $=id=>document.getElementById(id);
  const viewer=$("viewer"),film=$("film"),photo=$("photo");
  const startFilm=$("startFilm");
  function showControls(){
    startFilm.hidden=true;
    film.controls=true;
  }
  function playFilm(){
    showControls();
    film.play().catch(showControls);
    film.focus({preventScroll:true});
  }
  function filmFailed(){
    showControls();
    $("filmError").hidden=false;
  }
  film.addEventListener("error",filmFailed);
  film.addEventListener("play",showControls);
  if(film.error)filmFailed();
  else {
    film.controls=false;
    startFilm.hidden=false;
  }
  startFilm.onclick=playFilm;
  for(const link of document.querySelectorAll(".watch")){
    link.addEventListener("click",event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      $("trailer").scrollIntoView({block:"center"});
      playFilm();
    });
  }
  for(const opener of document.querySelectorAll(".still")){
    opener.setAttribute("aria-haspopup","dialog");
    opener.onclick=()=>{
      film.pause();
      $("modalHeading").textContent=opener.innerText;
      $("caption").textContent=opener.dataset.desc||"";
      const src=opener.querySelector("img");
      photo.src=src.src;photo.alt=src.alt;
      viewer.showModal();
      viewer.scrollTop=0;
    };
  }
  $("close").onclick=()=>viewer.close();
  viewer.onclick=e=>{
    if(e.target!==viewer)return;
    const rect=viewer.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)viewer.close();
  };
  const map=$("map"),seed=$("seed"),floors=document.querySelectorAll("[data-floor]");
  let level=1;
  function build(){
    if(!seed.reportValidity())return;
    const floor=Dungeon.start(Number(seed.value)).floors[level];
    const nodes=Dungeon.mapCells(floor),bounds=Dungeon.mapBounds(nodes);
    const links=Dungeon.links(floor),start=nodes[0].id;
    const point=id=>nodes.find(n=>n.id===id);
    const x=id=>(point(id).x-bounds.left+.5)*500/bounds.width;
    const y=id=>(point(id).y-bounds.top+.5)*300/bounds.height;
    map.style.aspectRatio="5 / "+Math.max(3,Math.min(4,bounds.height));
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 500 300");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("aria-hidden","true");
    map.replaceChildren(svg);
    const lines=links.map(([a,b])=>{
      const line=document.createElementNS(svg.namespaceURI,"line");
      for(const [k,v] of Object.entries({x1:x(a),y1:y(a),x2:x(b),y2:y(b)}))line.setAttribute(k,v);
      svg.append(line);return line;
    });
    const parent=new Map([[start,null]]),queue=[start];
    for(const node of queue){
      for(const [a,b] of links){
        const next=a===node?b:b===node?a:null;
        if(next===null||parent.has(next))continue;
        parent.set(next,node);queue.push(next);
      }
    }
    const buttons=new Map();
    const label=id=>id===start?"Вход":id===floor.boss?"Страж":id===floor.main.at(-1).id?"Мини-босс":"Зал № "+id;
    function trace(id){
      const path=[];
      for(let current=id;current!=null;current=parent.get(current))path.unshift(current);
      for(const [room,button] of buttons){
        button.classList.toggle("on",path.includes(room));
        button.setAttribute("aria-pressed",String(id===room));
      }
      links.forEach(([a,b],i)=>{
        const from=path.indexOf(a),to=path.indexOf(b);
        const on=from>=0&&to>=0&&Math.abs(from-to)===1;
        const line=lines[i];
        line.setAttribute("stroke",on?"#efb361":"#715849");
        line.setAttribute("stroke-width",on?"4":"2");
        for(const animation of line.getAnimations())animation.cancel();
        if(on&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
          line.animate([{strokeDasharray:"100 100",strokeDashoffset:from<to?100:-100},
            {strokeDasharray:"100 100",strokeDashoffset:0}],
            {duration:105,delay:Math.min(from,to)*100,fill:"backwards"});
        }
      });
      $("result").textContent=label(id)+"  ·  Переходов от входа — "+(path.length-1);
    }
    for(const {id} of nodes){
      const b=document.createElement("button");
      b.type="button";b.title=label(id);b.setAttribute("aria-label",b.title);
      b.style.left=x(id)/5+"%";b.style.top=y(id)/3+"%";
      if(id===start){
        b.className="start";
        b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 21V10a7 7 0 0 1 14 0v11M3 21h18M10 21V9l6-3v15"/></svg>';
      }else if(id===floor.boss){
        b.className="boss";
        b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 7l5 4 4-8 4 8 5-4-2 10H5zM5 19h14v2H5z"/></svg>';
      }else b.textContent=id;
      b.onclick=()=>trace(id);buttons.set(id,b);map.append(b);
    }
    for(const b of floors)b.setAttribute("aria-pressed",String(+b.dataset.floor===level));
    trace(floor.boss);
  }
  for(const b of floors)b.onclick=()=>{level=+b.dataset.floor;build()};
  $("generator").onsubmit=e=>{e.preventDefault();build()};
  $("random").onclick=()=>{
    seed.value=String(Math.floor(Math.random()*4294967296));build();
  };
  build();
})();
