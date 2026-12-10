(() => {
  const group=document.querySelector(".thread-controls");
  const detail=document.querySelector("#fio-detalhe");
  const link=document.querySelector("#fio-destino");
  const field=document.querySelector("#campo-da-trama");
  const toggle=document.querySelector("#pausar-campo");
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const ctx=field.getContext("2d");
  const threads={
    construir:["Do requisito ao código: veja como a plataforma Palco conecta interface, backend e banco.","Seguir para o Palco","#palco",0],
    automatizar:["Veja quando uma tarefa passa por ferramentas, agentes ou aprovação humana no mapa do PAI.","Seguir para o PAI","#pai",1],
    criar:["Explore como a Trama da novel virou uma interface e conheça o meu espaço de escrita.","Seguir para a LightNovel","#lightnovel",2]
  };
  let mode=0, paused=motion.matches, width=0,height=0, frame=0, last=0,time=0,scene=0;
  const marks=Array.from({length:31},(_,i)=>({x:(i*19%71)/71,y:(i*31%89)/89,phase:i*.63,speed:.7+(i%5)*.21}));
  const colors=[[255,159,101],[255,174,114],[253,194,148]];
  function updateThread(button) {
    const [copy,label,href,index]=threads[button.dataset.thread];
    mode=index;
    group.querySelectorAll("button").forEach(item=>item.setAttribute("aria-pressed",String(item===button)));
    detail.textContent=copy;link.textContent=label;link.href=href;
    document.querySelector("#trama-3d").dispatchEvent(new CustomEvent("trama:selecionar",{detail:index}));
    draw(time);
  }
  group.addEventListener("click",event=>{const button=event.target.closest("[data-thread]");if(button)updateThread(button);});
  group.hidden=false;
  if(!ctx)return;
  function draw(t) {
    ctx.clearRect(0,0,width,height);
    const [r,g,b]=colors[mode];
    const t1=paused?0:t;
    const rise=(scene%3)*.05;
    for(let band=0;band<5;band+=1){
      const baseline=height*(.16+band*.18+rise);
      ctx.beginPath();
      for(let x=0;x<=width+16;x+=16){
        const y=baseline+Math.sin(x*.0065+band*.85+t1*.22)*height*.045+Math.cos(x*.010+band*.9-t1*.15)*height*.023;
        if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      const fade=ctx.createLinearGradient(0,0,width,0);
      fade.addColorStop(0,"transparent");fade.addColorStop(.42,"rgba("+r+","+g+","+b+",.075)");fade.addColorStop(.76,"rgba("+r+","+g+","+b+",.17)");fade.addColorStop(1,"transparent");
      ctx.strokeStyle=fade;ctx.lineWidth=1;ctx.stroke();
    }
    for(const mark of marks) {
      const x=((mark.x+t1*mark.speed*.011)%1)*width;
      const y=(mark.y+Math.sin(t1*.25+mark.phase)*.037)*height;
      ctx.fillStyle="rgba("+r+","+g+","+b+","+(0.13+((Math.sin(t1+mark.phase)+1)*.1))+")";
      ctx.beginPath();ctx.arc(x,y,mark.speed,0,Math.PI*2);ctx.fill();
    }
  }
  function step(now) {
    frame=0;
    if(paused||document.hidden)return;
    if(!last||now-last>=30){time+=last?Math.min(now-last,100)/1000:0;last=now;draw(time);}
    frame=requestAnimationFrame(step);
  }
  function sync() {
    cancelAnimationFrame(frame);frame=0;last=0;
    toggle.setAttribute("aria-pressed",String(paused));
    toggle.textContent=paused?"Ativar movimento de fundo":"Pausar movimento de fundo";
    draw(time);
    if(!paused&&!document.hidden)frame=requestAnimationFrame(step);
  }
  function resize(){
    const ratio=Math.min(devicePixelRatio||1,1.5);
    width=field.clientWidth;height=field.clientHeight;
    field.width=Math.round(width*ratio);field.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw(time);
  }
  const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){scene=Number(entry.target.dataset.scene);draw(time);}});},{rootMargin:"-28% 0px -34% 0px"});
  document.querySelectorAll("[data-scene]").forEach(el=>observer.observe(el));
  toggle.addEventListener("click",()=>{paused=!paused;sync();});
  motion.addEventListener("change",()=>{paused=motion.matches;sync();});
  document.addEventListener("visibilitychange",sync);
  new ResizeObserver(resize).observe(field);toggle.hidden=false;resize();sync();
})();