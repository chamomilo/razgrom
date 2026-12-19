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
    const game=Dungeon.start(Number(seed.value)),floor=game.floors[level];
    const layout=Dungeon.network(game,floor),nodes=layout.rooms;
    const links=layout.edges,start=nodes[0].id;
    const x=id=>12+(layout.byId.get(id).x+1)*476/(layout.width+1);
    const y=id=>9+(layout.byId.get(id).y+1)*282/(layout.height+1);
    map.style.aspectRatio="4 / 3";
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 500 300");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("aria-hidden","true");
    map.replaceChildren(svg);
    const lines=links.map(([a,b])=>{
      const line=document.createElementNS(svg.namespaceURI,"line");
      for(const [k,v] of Object.entries({x1:x(a),y1:y(a),x2:x(b),y2:y(b)}))line.setAttribute(k,v);
      svg.append(line);return line;
    });
    const buttons=new Map();
    const label=id=>id===start?"Вход":id===floor.boss?"Страж":id===floor.main.at(-1).id?"Мини-босс":"Зал № "+id;
    function trace(id){
      const path=Dungeon.trail(layout,start,id);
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
            {duration:55,delay:Math.min(from,to)*26,fill:"backwards"});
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
      }else if(id===floor.main.at(-1).id){b.className="mini";b.textContent="⚔"}else b.textContent=id;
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
