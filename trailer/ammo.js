// У пилы в баке хранятся секунды работы, в запасе — целые канистры.
const Ammo=(()=>{
  const capacity=[50,7,20];
  // По одной полной перезарядке только при создании нового забега.
  const startingReserve=()=>[capacity[0],capacity[1],0];
  const limit=(ammo,slot)=>capacity[slot]+(ammo.bonus||0)*[10,1,0][slot];
  const fresh=(bonus=0)=>({loaded:capacity.map((_,i)=>limit({bonus},i)),reserve:[0,0,0],...(bonus?{bonus}:{})});
  function valid(ammo,rooms,bonus=0,extra=[0,0,0]){
    return Array.isArray(ammo?.loaded)&&ammo.loaded.length===3&&
      (ammo.bonus??0)===bonus&&Array.isArray(ammo.reserve)&&ammo.reserve.length===3&&
      capacity.every((_,i)=>{
        const n=ammo.loaded[i],r=ammo.reserve[i];
        return (i===2?Number.isFinite(n):Number.isInteger(n))&&n>=0&&n<=limit(ammo,i)&&
          Number.isInteger(r)&&r>=0&&r<=[80,30,1][i]*rooms+extra[i];
      });
  }
  function spend(ammo,slot,dt){
    const cost=slot===2?dt:1;
    if(!(ammo.loaded[slot]>0&&cost>0))return false;
    const left=ammo.loaded[slot]-cost;
    ammo.loaded[slot]=left<1e-9?0:left;
    return true;
  }
  function amount(ammo,slot){
    if(!ammo.reserve[slot])return 0;
    if(slot===2)return ammo.loaded[2]===0?capacity[2]:0;
    return Math.min(ammo.reserve[slot],limit(ammo,slot)-ammo.loaded[slot],slot===1?1:Infinity);
  }
  function reload(ammo,slot){
    const n=amount(ammo,slot);
    if(n){
      ammo.loaded[slot]+=n;
      ammo.reserve[slot]-=slot===2?1:n;
    }
    return n;
  }
  // Пока новый короб не защёлкнулся, патроны остаются в старом магазине.
  function startBox(gear,ammo){
    if(gear.box||!amount(ammo,0))return false;
    gear.box={t:0,seated:false};
    return true;
  }
  function advanceBox(gear,ammo,dt){
    const box=gear.box;
    if(!box)return 0;
    if(gear.wanted!==0){gear.box=null;return 0}
    box.t=Math.min(1,box.t+dt/1.82);
    let count=0;
    if(!box.seated&&box.t>=.74){
      count=reload(ammo,0);
      box.seated=true;
    }
    if(box.t===1)gear.box=null;
    return count;
  }
  // pose — наклон ружья, t — движение руки с одним патроном.
  function startShell(gear,ammo){
    if(gear.shell||!amount(ammo,1))return false;
    gear.shell={phase:"open",pose:0,t:0,seated:false};
    return true;
  }
  function advanceShell(gear,ammo,dt,trigger){
    const s=gear.shell;
    if(!s)return 0;
    if(gear.wanted!==1||(trigger&&ammo.loaded[1]>0)||!amount(ammo,1)&&!s.seated)s.phase="close";
    if(s.phase==="close"){
      s.pose=Math.max(0,s.pose-dt/.23);
      if(s.pose===0)gear.shell=null;
      return 0;
    }
    if(s.phase==="open"){
      s.pose=Math.min(1,s.pose+dt/.26);
      if(s.pose===1)s.phase="load";
      return 0;
    }
    s.t+=dt/.67;
    if(!s.seated&&s.t>=.69){
      s.seated=true;
      return reload(ammo,1);
    }
    if(s.t>=1){
      s.t-=1;s.seated=false;
      if(!amount(ammo,1)){
        s.t=0;s.phase="close";
      }
    }
    return 0;
  }
  function display(ammo,slot){
    const n=ammo.loaded[slot];
    return slot===2?String(Math.ceil(n*10)/10).replace(".",",")+" с":String(n);
  }
  return {capacity,startingReserve,limit,fresh,valid,spend,amount,reload,display,startShell,advanceShell,startBox,advanceBox};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=Ammo;
