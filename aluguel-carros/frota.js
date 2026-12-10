(() => {
  const vehicles={compacto:["Compacto",115],seda:["Sedã",159],suv:["SUV",219],familiar:["Familiar",265]};
  const currency=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
  const form=document.querySelector("#booking");
  const buttons=[...document.querySelectorAll("[data-car]")];
  const list=document.querySelector("#bookings");
  const status=document.querySelector("#booking-status");
  const rows=[];
  let car="compacto", nextId=1;
  function isoOffset(offset) {
    const date=new Date(); date.setDate(date.getDate()+offset);
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
  }
  form.elements.inicio.value=isoOffset(1);
  form.elements.fim.value=isoOffset(3);
  function collides(start,end){return rows.some(row=>row.car===car && start<row.end && end>row.start);}
  function displayQuote() {
    const fields=form.elements,[name,rate]=vehicles[car];
    const start=fields.inicio.value,end=fields.fim.value;
    const days=Math.round((Date.parse(end)-Date.parse(start))/86400000);
    const extras=29*Number(fields.protecao.checked)+16*Number(fields.cadeira.checked);
    const valid=Number.isFinite(days)&&days>0;
    const total=valid?days*(rate+extras):0;
    document.querySelector("#quote-model").textContent=name;
    document.querySelector("#quote-days").textContent=valid?days+" × "+currency.format(rate):"—";
    document.querySelector("#quote-extra").textContent=valid?currency.format(days*extras):"—";
    document.querySelector("#quote-value").textContent=valid?currency.format(total):"—";
    document.querySelector("#quote-status").textContent=valid?(collides(start,end)?"Período sobreposto a uma reserva.":"Disponível para as datas selecionadas."):"A devolução deve ocorrer após a retirada.";
    return {valid,start,end,total};
  }
  function renderRows() {
    list.replaceChildren(...rows.map(row=>{
      const li=document.createElement("li"), text=document.createElement("span"), button=document.createElement("button");
      const date=raw=>raw.split("-").reverse().join("/");
      text.textContent=vehicles[row.car][0]+" · "+date(row.start)+" a "+date(row.end)+" · "+currency.format(row.total);
      button.type="button";button.className="secondary";button.dataset.cancel=row.id;button.textContent="Cancelar";
      button.setAttribute("aria-label","Cancelar reserva "+row.id);
      li.append(text,button);return li;
    }));
    if(!rows.length){const li=document.createElement("li");li.textContent="Nenhuma reserva ainda.";list.append(li);}
  }
  buttons.forEach(button=>button.addEventListener("click",()=>{car=button.dataset.car;buttons.forEach(item=>item.setAttribute("aria-pressed",String(button===item)));displayQuote();}));
  form.addEventListener("input",displayQuote);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const q=displayQuote();
    if(!q.valid){status.textContent="Confira as datas da reserva.";return;}
    if(collides(q.start,q.end)){status.textContent="Período indisponível. Escolha outras datas ou outro veículo.";return;}
    rows.push({id:nextId++,car,start:q.start,end:q.end,total:q.total});
    renderRows();displayQuote();
    status.textContent="Reserva "+rows.at(-1).id+" confirmada nesta sessão.";
  });
  list.addEventListener("click",event=>{
    const button=event.target.closest("[data-cancel]");
    if(!button)return;
    const id=Number(button.dataset.cancel);
    const index=rows.findIndex(row=>row.id===id);
    if(index<0)return;
    rows.splice(index,1);renderRows();displayQuote();status.textContent="Reserva "+id+" cancelada.";
    form.querySelector("button").focus();
  });
  displayQuote();renderRows();
})();
