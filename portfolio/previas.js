(() => {
  const explorer=document.querySelector(".project-explorer");
  if(!explorer)return;
  let open;
  function close(restoreFocus=false){
    if(!open)return;
    const {frame,cover,button}=open;
    frame.remove();cover.hidden=false;
    button.setAttribute("aria-expanded","false");
    button.textContent="Testar aqui";
    open=null;
    if(restoreFocus)button.focus();
  }
  explorer.querySelectorAll("[data-inline-demo]").forEach(button=>{button.hidden=false;});
  explorer.addEventListener("click",event=>{
    const button=event.target.closest("[data-inline-demo]");
    if(!button){if(event.target.closest("[data-project]"))close();return;}
    if(open?.button===button){close(true);return;}
    close();
    const panel=button.closest(".project");
    const cover=panel.querySelector(".project-preview");
    const destination=new URL(cover.href);
    if(!["broken157.github.io","127.0.0.1"].includes(destination.hostname))return;
    const container=document.createElement("div"),frame=document.createElement("iframe");
    container.className="live-preview";
    frame.title="Demonstração de "+panel.querySelector("h3").textContent;
    frame.src=destination.href;
    frame.referrerPolicy="no-referrer";
    container.append(frame);
    cover.after(container);
    cover.hidden=true;
    button.setAttribute("aria-expanded","true");
    button.textContent="Fechar prévia";
    open={frame:container,cover,button};
  });
  document.querySelector(".filters").addEventListener("click",()=>close());
  document.querySelector("#project-search").addEventListener("input",()=>close());
  window.addEventListener("hashchange",()=>close());
})();