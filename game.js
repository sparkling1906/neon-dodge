(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $("game"), ctx = canvas.getContext("2d"), arena = $("arena");
  let w=0,h=0,raf=0,last=0,score=0,level=1,lives=3,player=0,objects=[],particles=[],running=false,paused=false,spawn=0,move=0;
  let best=0;
  try { best=Number(localStorage.getItem("neonDodgeBest")||0); } catch {}
  $("best").textContent=best;
  function resize(){
    const r=arena.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);
    w=r.width;h=r.height;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);player=Math.max(18,Math.min(w-18,player||w/2));draw();
  }
  new ResizeObserver(resize).observe(arena);
  const rand=(a,b)=>Math.random()*(b-a)+a;
  function hud(){ $("score").textContent=score; $("level").textContent=level; $("best").textContent=best; }
  function start(){
    cancelAnimationFrame(raf);score=0;level=1;lives=3;objects=[];particles=[];spawn=.3;move=0;
    player=w/2;running=true;paused=false;$("overlay").classList.add("hidden");
    $("pause").textContent="Ⅱ Pause";last=performance.now();hud();raf=requestAnimationFrame(loop);
  }
  function gameOver(){
    running=false;$("overlay-title").textContent="GAME OVER";
    $("overlay-copy").innerHTML=`Your score: <b>${score}</b><br>Best score: <b>${best}</b><br>Ready for another round?`;
    $("start").textContent="↻ Play again";$("overlay").classList.remove("hidden");
  }
  function spawnObject(){
    const star=Math.random()<.43;
    objects.push({x:rand(16,w-16),y:-22,r:star?9:rand(11,15),type:star?"star":"rock",speed:rand(110,155)+level*17,spin:rand(0,6)});
  }
  function burst(x,y,color){for(let i=0;i<9;i++)particles.push({x,y,vx:rand(-100,100),vy:rand(-100,100),life:.45,color});}
  function update(dt){
    player=Math.max(18,Math.min(w-18,player+move*300*dt));
    spawn-=dt;if(spawn<=0){spawnObject();spawn=rand(.48,.82)*Math.max(.42,1-(level-1)*.065);}
    for(const o of objects){o.y+=o.speed*dt;o.spin+=dt*2;}
    for(const o of [...objects]){
      if(o.y>h+30){objects.splice(objects.indexOf(o),1);continue;}
      if(Math.hypot(o.x-player,o.y-(h-45))<o.r+13){
        objects.splice(objects.indexOf(o),1);
        if(o.type==="star"){
          score++;burst(o.x,o.y,"#fde68a");
          const next=Math.floor(score/10)+1;
          if(next>level){level=next;}
        }else{
          lives--;burst(o.x,o.y,"#fb7185");
          if(lives<=0){if(score>best){best=score;try{localStorage.setItem("neonDodgeBest",best);}catch{}}hud();gameOver();return;}
        }
      }
    }
    particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;});
    particles=particles.filter(p=>p.life>0);
    if(score>best){best=score;try{localStorage.setItem("neonDodgeBest",best);}catch{}}
    hud();
  }
  function draw(){
    if(!w||!h)return;
    ctx.clearRect(0,0,w,h);
    for(let i=0;i<42;i++){const x=(i*79+31)%w,y=(i*137+performance.now()*.012)%h;ctx.fillStyle="#7890b8";ctx.globalAlpha=.2;ctx.fillRect(x,y,2,2);}
    ctx.globalAlpha=1;
    for(const o of objects){
      ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.spin);ctx.shadowBlur=15;ctx.shadowColor=o.type==="star"?"#facc15":"#fb4265";
      if(o.type==="star"){ctx.fillStyle="#fde68a";ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?4:10;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();}
      else{ctx.fillStyle="#fb4265";ctx.beginPath();ctx.arc(0,0,o.r,0,Math.PI*2);ctx.fill();ctx.fillStyle="#ffc0cc";ctx.beginPath();ctx.arc(-3,-3,3,0,Math.PI*2);ctx.fill();}
      ctx.restore();
    }
    particles.forEach(p=>{ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3);});ctx.globalAlpha=1;
    ctx.shadowBlur=20;ctx.shadowColor="#67e8f9";ctx.fillStyle="#a5f3fc";ctx.beginPath();ctx.moveTo(player,h-61);ctx.lineTo(player-15,h-27);ctx.lineTo(player,h-33);ctx.lineTo(player+15,h-27);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
    for(let i=0;i<3;i++){ctx.fillStyle=i<lives?"#fb7185":"#3a4053";ctx.font="18px sans-serif";ctx.fillText("♥",12+i*23,25);}
  }
  function loop(now){if(!running||paused)return;const dt=Math.min((now-last)/1000,.035);last=now;update(dt);draw();raf=requestAnimationFrame(loop);}
  function setMove(v){move=v;}
  ["left","right"].forEach(id=>{
    const el=$(id),v=id==="left"?-1:1;
    el.addEventListener("pointerdown",e=>{e.preventDefault();setMove(v);el.setPointerCapture?.(e.pointerId);});
    ["pointerup","pointercancel","lostpointercapture","pointerleave"].forEach(ev=>el.addEventListener(ev,()=>setMove(0)));
  });
  window.addEventListener("keydown",e=>{if(["ArrowLeft","a","A"].includes(e.key)){e.preventDefault();setMove(-1);}if(["ArrowRight","d","D"].includes(e.key)){e.preventDefault();setMove(1);}if(e.key===" "&&running){e.preventDefault();togglePause();}});
  window.addEventListener("keyup",e=>{if(["ArrowLeft","ArrowRight","a","A","d","D"].includes(e.key))setMove(0);});
  canvas.addEventListener("pointerdown",e=>canvas.setPointerCapture(e.pointerId));
  canvas.addEventListener("pointermove",e=>{if(e.buttons&&running&&!paused){const r=arena.getBoundingClientRect();player=Math.max(18,Math.min(w-18,e.clientX-r.left));}});
  function togglePause(){
    if(!running)return;paused=!paused;$("pause").textContent=paused?"▶ Resume":"Ⅱ Pause";
    if(paused)cancelAnimationFrame(raf);else{last=performance.now();raf=requestAnimationFrame(loop);}
  }
  $("start").addEventListener("click",start);$("pause").addEventListener("click",togglePause);
  $("year").textContent=new Date().getFullYear();resize();
})();
