(() => {
  const device=document.querySelector("#calculator");
  const number=document.querySelector("#calc-number");
  const line=document.querySelector("#calc-line");
  const status=document.querySelector("#calc-status");
  const history=document.querySelector("#calc-history");
  const minimum=-2147483648n, maximum=2147483647n;
  const symbols={"+":"+","-":"−","*":"×","/":"÷",range:"até"};
  const records=[];
  let input="0", first=null, pending=null, replace=false, previous=null, expression="";
  const checked=(raw)=>{
    const value=BigInt(raw);
    if(value<minimum||value>maximum) throw new Error("Valor fora do intervalo de int.");
    return value;
  };
  function draw(){number.textContent=input;line.textContent=pending?first+" "+symbols[pending]:expression;}
  function save(label,value){
    previous=value;input=String(value);first=null;pending=null;replace=true;expression=label+" =";
    records.unshift({label,value});records.length=Math.min(records.length,8);
    history.replaceChildren(...records.map(({label,value},index)=>{
      const li=document.createElement("li"),button=document.createElement("button");
      button.className="secondary";button.type="button";button.dataset.index=index;button.textContent=label+" = "+value;li.append(button);return li;
    }));
  }
  function evaluate(){
    if(!pending||replace)return;
    const second=checked(input), op=pending;
    let value;
    switch(op){
      case "+": value=first+second;break;
      case "-": value=first-second;break;
      case "*": value=first*second;break;
      case "/": if(second===0n)throw new Error("Divisão por zero.");value=first/second;break;
      case "range": value=((first>second?first-second:second-first)+1n)*(first+second)/2n;break;
    }
    save(first+" "+symbols[op]+" "+second,checked(value));
  }
  function handle(key){
    status.textContent="";
    try{
      if(/^\d$/.test(key)){
        if(replace){input="0";replace=false;expression="";}
        const next=input==="0"?key:input==="-0"?"-"+key:input+key;
        checked(next);input=next;
      }else if(key==="clear"){input="0";first=null;pending=null;replace=false;expression="";}
      else if(key==="back"){if(!replace) input=input.slice(0,-1).replace(/^-$|^$/,"0");}
      else if(key==="sign"){const next=input.startsWith("-")?input.slice(1):"-"+input;checked(next);input=next;replace=false;}
      else if(key==="ans"){if(previous===null)throw new Error("Ainda não há resultado.");input=String(previous);replace=false;}
      else if(key==="!") {
        const value=checked(input);
        if(value<0n||value>20n)throw new Error("O fatorial aceita valores entre 0 e 20.");
        let result=1n;
        for(let i=2n;i<=value;i+=1n)result*=i;
        if(pending){input=String(checked(result));replace=false;}
        else save(value+"!",result);
      }else if(key==="="){evaluate();}
      else if(Object.hasOwn(symbols,key)){
        if(pending&&!replace)evaluate();
        first=checked(input);pending=key;replace=true;expression="";
      }
    }catch(error){status.textContent=error.message;}
    draw();
  }
  device.addEventListener("click",event=>{const key=event.target.closest("[data-key]");if(key)handle(key.dataset.key);});
  history.addEventListener("click",event=>{const button=event.target.closest("[data-index]");if(!button)return;previous=records[Number(button.dataset.index)].value;handle("ans");});
  document.addEventListener("keydown",event=>{
    if(event.altKey||event.ctrlKey||event.metaKey||event.target.closest("input,textarea,select,[contenteditable]"))return;
    if(event.key==="Enter"&&event.target.closest("button,a"))return;
    const key={Enter:"=",Escape:"clear",Backspace:"back"}[event.key]??event.key;
    if(/^\d$/.test(key)||["=","clear","back","+","-","/","*","!"].includes(key)){event.preventDefault();handle(key);}
  });
  draw();
})();
