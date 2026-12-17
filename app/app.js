const $=s=>document.querySelector(s),R=v=>(v<-.5?"− ":"")+"R$ "+Math.abs(v).toLocaleString("pt-BR",{maximumFractionDigits:0}),N=v=>(+v).toLocaleString("pt-BR",{maximumFractionDigits:1});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const soma=(a,f)=>a.reduce((s,x)=>s+f(x),0),iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const sinal=l=>l.tipo==="entrada"?l.valor:-l.valor;
const br=d=>d.slice(8)+"/"+d.slice(5,7),NOMES=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"],nome=m=>NOMES[+m.slice(5)-1]+" "+m.slice(0,4);
const FATURA="Fatura de cartão",PREST="Prestadores",RETIRA="Retirada do dono",APORTE="Aporte",REC="Recebimento";
const CATS_S=[PREST,"Combustível","Insumos de corte","Manutenção","Impostos e tarifas","Outras despesas",RETIRA];
const CHAVE="lenha-tavares-v2";
function migrar(o){if(o.config.contas)return o;const si=+o.config.saldoInicial||0;if(!o.exemplo){o.config.contas=[{id:1,nome:"Banco",tipo:"Banco",inicial:si,limite:0},{id:5,nome:"Dinheiro",tipo:"Dinheiro",inicial:0,limite:0}];for(const l of o.lanc)l.conta=l.forma==="Dinheiro"?5:1;return o}const partes=[.4,.3,.2].map(p=>Math.round(si*p));
o.config.contas=[...partes,si-partes[0]-partes[1]-partes[2]].map((v,i)=>({id:i+1,nome:"Banco exemplo "+(i+1),tipo:"Banco",inicial:o.exemplo?v:i?0:si,limite:o.exemplo?[10000,5000,3000,2000][i]:0}));
o.config.contas.push({id:5,nome:"Dinheiro",tipo:"Dinheiro",inicial:0,limite:0});for(const l of o.lanc)l.conta=l.forma==="Dinheiro"?5:1+Math.abs(l.id)%4;
if(o.exemplo){const q=Math.floor((si-5000)/4);o.config.contas.forEach((k,i)=>k.inicial=i<3?q:i===3?si-5000-3*q:5000);for(const l of o.lanc)l.conta=1+Math.abs(l.id)%4}
return o}
const acharConta=id=>DB.config.contas.find(x=>x.id===+id),ehCartao=l=>acharConta(l.conta)?.tipo==="Cartão de crédito",semCartao=()=>DB.lanc.filter(l=>!ehCartao(l));
const movConta=(k,d="9999-99-99")=>soma(DB.lanc.filter(l=>+l.conta===k.id&&l.data<=d),sinal),saldoConta=(k,d)=>k.tipo==="Cartão de crédito"?k.inicial-movConta(k,d):k.inicial+movConta(k,d);
const faturas=d=>soma(DB.config.contas.filter(k=>k.tipo==="Cartão de crédito"),k=>saldoConta(k,d));
function validar(o){const ok=o&&["clientes","prestadores","carradas","lanc","ponto"].every(k=>Array.isArray(o[k]))&&o.config&&Array.isArray(o.config.fixos)&&Array.isArray(o.config.equipamentos)&&o.config.metas;if(!ok)throw 0;
const data=/^\d{4}-\d{2}-\d{2}$/;for(const x of [...o.carradas,...o.lanc,...o.ponto])if(!data.test(x.data))throw 0;
const num=(a,ks)=>{for(const x of a)for(const k of ks){x[k]=+x[k];if(!isFinite(x[k]))throw 0}};
num(o.carradas,["id","numero","m3","preco","frete"]);num(o.lanc,["id","valor"]);num([...o.clientes,...o.prestadores,...o.ponto],["id"]);num(o.config.fixos,["id","valor","dia"]);num(o.config.equipamentos,["id","valor","vida"]);return o}
let DB;try{const g=localStorage.getItem(CHAVE);if(g)DB=validar(JSON.parse(g))}catch{}
DB=migrar(DB||gerarExemplo());
let tela="inicio",aba="resumo",cad="clientes",mes=iso(new Date()).slice(0,7),filtro="todas";
const uid=()=>Date.now()+Math.floor(Math.random()*1000);
const salvar=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(DB))}catch{toast("Não foi possível salvar neste aparelho")}draw()};
const toast=t=>{const e=document.createElement("div");e.className="toast";e.textContent=t;(document.querySelector("dialog[open]")||document.body).append(e);setTimeout(()=>e.remove(),2400)};
/* contas */
let ate=iso(new Date());const fimDe=m=>ate.startsWith(m)?ate:m+"-31";
const noMes=m=>x=>x.data.startsWith(m)&&(tela!=="fin"||x.data<=fimDe(m)),ateMes=m=>x=>x.data.slice(0,7)<=m;
const preco=n=>+(DB.prestadores.find(p=>p.nome===n)||{}).preco||0;
const custos=x=>{const f=x.situacao!=="Agendada",c=(n,k)=>f&&n?x.m3*((x.precos||{})[k]??preco(n)):0;return{corte:c(x.cortador,"corte"),enl:c(x.enleirador,"enl"),carga:c(x.carregador,"carga"),frete:f?x.frete:0}};
const valor=x=>x.m3*x.preco,recebido=x=>soma(DB.lanc.filter(l=>l.carradaId===x.id&&l.tipo==="entrada"),l=>l.valor);
const lucro=x=>{const c=custos(x);return valor(x)-c.corte-c.enl-c.carga-c.frete};
const sit=x=>x.situacao==="Agendada"?["Agendada","agend"]:recebido(x)>=valor(x)?["Paga","pago"]:recebido(x)>0?["Parcial","parcial"]:["A receber","receber"];
const difMes=(e,m)=>(+m.slice(0,4)-+String(e.desde).slice(0,4))*12+ +m.slice(5)-+String(e.desde).slice(5,7);
const depMes=(e,m)=>{const d=difMes(e,m);return d>=0&&d<e.vida?e.valor/e.vida:0};
const meses=()=>{const s=new Set([...DB.carradas,...DB.lanc].map(x=>x.data.slice(0,7)));s.add(iso(new Date()).slice(0,7));s.add(mes);return[...s].sort()};
const dre=m=>{const c=DB.carradas.filter(x=>noMes(m)(x)&&x.situacao!=="Agendada"),l=DB.lanc.filter(noMes(m)),cat=k=>soma(l.filter(x=>x.tipo==="saida"&&x.categoria===k),x=>x.valor);
const receita=soma(c,valor),corte=soma(c,x=>custos(x).corte),enl=soma(c,x=>custos(x).enl),carga=soma(c,x=>custos(x).carga),frete=soma(c,x=>custos(x).frete),insumos=cat("Insumos de corte"),comb=cat("Combustível");
const direto=corte+enl+carga+frete+insumos+comb,bruto=receita-direto,manut=cat("Manutenção"),imp=cat("Impostos e tarifas"),outras=cat("Outras despesas"),dep=soma(DB.config.equipamentos,e=>depMes(e,m));
return{c,receita,corte,enl,carga,frete,insumos,comb,direto,bruto,manut,imp,outras,dep,res:bruto-manut-imp-outras-dep,m3:soma(c,x=>x.m3),n:c.length}};
const saldoAte=d=>soma(DB.config.contas.filter(k=>k.tipo!=="Cartão de crédito"),k=>saldoConta(k,d));
const contaPrest=(n,m="9999-99")=>{const frete=(DB.prestadores.find(p=>p.nome===n)||{}).funcao==="Frete";
const feito=soma(DB.carradas.filter(x=>ateMes(m)(x)&&x.situacao!=="Agendada"),x=>{const c=custos(x);return(x.cortador===n?c.corte:0)+(x.enleirador===n?c.enl:0)+(x.carregador===n?c.carga:0)+(frete?c.frete:0)});
const pago=soma(DB.lanc.filter(x=>ateMes(m)(x)&&x.tipo==="saida"&&x.pessoa===n),x=>x.valor);return{feito,pago,saldo:feito-pago}};
const pessoasNomes=()=>[...new Set([...DB.prestadores.map(p=>p.nome),...DB.lanc.filter(l=>l.pessoa).map(l=>l.pessoa)])];
const aReceber=(m="9999-99")=>DB.carradas.filter(x=>ateMes(m)(x)&&x.situacao!=="Agendada").map(x=>({x,falta:valor(x)-soma(DB.lanc.filter(l=>l.carradaId===x.id&&ateMes(m)(l)),l=>l.valor)})).filter(a=>a.falta>.005);
const balanco=m=>{const caixa=saldoAte(m+"-31"),rec=soma(aReceber(m),a=>a.falta),contas=pessoasNomes().map(n=>contaPrest(n,m).saldo),pagar=soma(contas,v=>Math.max(v,0)),adiant=soma(contas,v=>Math.max(-v,0));
const adRec=soma(DB.carradas,x=>{const r=soma(DB.lanc.filter(l=>l.carradaId===x.id&&ateMes(m)(l)),l=>l.valor),devido=x.situacao!=="Agendada"&&ateMes(m)(x)?valor(x):0;return Math.max(r-devido,0)});
const eq=soma(DB.config.equipamentos,e=>difMes(e,m)>=0?e.valor:0),dep=soma(DB.config.equipamentos,e=>e.valor/e.vida*Math.min(Math.max(difMes(e,m)+1,0),e.vida));
const ativo=caixa+rec+adiant+eq-dep,passivo=pagar+adRec+faturas(m+"-31");return{caixa,rec,adiant,eq,dep,ativo,pagar,adRec,passivo,pl:ativo-passivo}};
/* tela */
const ICO={inicio:"M3 11l9-7 9 7v9H3z",carradas:"M2 7h11v9H2zM13 10h5l4 4v2h-9zM6 19a2 2 0 100-.1M17 19a2 2 0 100-.1",fin:"M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6",equipe:"M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 7M18 15c3 .5 4 3 4 6",cad:"M5 3h14v18H5zM9 8h6M9 12h6M9 16h4",rel:"M4 20V10M10 20V4M16 20v-7M22 20H2"};
const TELAS={inicio:"Início",carradas:"Carradas",fin:"Financeiro",cad:"Cadastros"};
const ic=k=>`<span class="ic"><svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg></span>`;
const box=(t,h,x="",cls="")=>`<article class="card ${cls}">${t?`<div class="cab"><h2>${t}</h2>${x}</div>`:""}${h}</article>`;
const kpi=(k,t,v,a,d="")=>`<button class="card kpi" data-a="${a}">${ic(k)}<span class="h3">${t}</span><span class="linha"><strong>${v}</strong>${d}</span></button>`;
const delta=(a,b)=>{if(!b)return"";const p=Math.round((a-b)/Math.abs(b)*100);return`<em class="${p>=0?"sobe":"desce"}">${p>=0?"↑":"↓"} ${Math.abs(p)}%</em>`};
const ant=m=>iso(new Date(+m.slice(0,4),+m.slice(5)-2,1)).slice(0,7);
const chips=(l,at,acao)=>`<div class="seg">${l.map(([k,n])=>`<button data-a="${acao}:${k}" aria-pressed="${at===k}">${n}</button>`).join("")}</div>`;
const lista=(it,vazio="Nada neste mês")=>it.length?`<ul class="lista">${it.join("")}</ul>`:`<p class="vazio">${vazio}</p>`;
const item=(a,av,t,sub,v,extra="")=>`<li><button data-a="${a}"><span class="av">${esc(av)}</span><span class="quem"><b>${esc(t)}</b><small>${esc(sub)}</small></span><span class="val"><b>${v}</b>${extra}</span></button></li>`;
const tag=x=>{const[s,k]=sit(x);return`<span class="tag ${k}">${s}</span>`};
const ordem=a=>[...a].sort((x,y)=>(y.data+(y.hora||"")).localeCompare(x.data+(x.hora||"")));
const itC=x=>item("car:"+x.id,br(x.data),x.cliente,`#${x.numero} · ${x.hora} · ${N(x.m3)} m³ · ${x.modalidade}`,R(valor(x)),tag(x));
const itL=l=>item("lan:"+l.id,br(l.data),l.descricao,l.categoria+(l.forma?" · "+l.forma:""),`<span class="${l.tipo}">${l.tipo==="entrada"?"+":"−"} ${R(l.valor)}</span>`);
const tabela=(cab,linhas)=>`<div class="rolar"><table class="fech"><tr>${cab.map(c=>`<th>${c}</th>`).join("")}</tr>${linhas.join("")}</table></div>`;
const tr=(cel,a,cls="")=>`<tr class="${cls}" ${a?`data-a="${a}" tabindex="0"`:""}>${cel.map(c=>`<td>${c}</td>`).join("")}</tr>`;
const curto=v=>Math.abs(v)>=1000?N(v/1000)+" mil":N(v);
const ult=()=>meses().filter(m=>m<=mes).slice(-12);
const barras=()=>{const L=ult().map(m=>[m,dre(m).receita]),mx=Math.max(...L.map(x=>x[1]),1);return`<div class="barras">${L.map(([m,v])=>`<button data-a="bar:${m}" class="${m===mes?"on":""}" aria-label="${nome(m)} ${R(v)}" title="${nome(m)} ${R(v)}"><span class="col"><i style="height:${v/mx*100}%"><b>${curto(v)}</b></i></span>${nome(m).slice(0,3)}</button>`).join("")}</div>`};
const medidor=d=>{const rec=soma(d.c,recebido),p=d.receita?Math.min(100,Math.round(rec/d.receita*100)):0;return`<div class="medidor"><svg viewBox="0 0 200 112"><path class="fundo" d="M14 100a86 86 0 01172 0"/><path class="valor" pathLength="100" stroke-dasharray="${p} 100" d="M14 100a86 86 0 01172 0"/></svg><strong>${p}%</strong></div><div class="tres"><button data-a="det:fat"><small>Faturado</small><b>${R(d.receita)}</b></button><button data-a="det:rec"><small>Recebido</small><b>${R(rec)}</b></button><button data-a="det:areceber"><small>A receber</small><b class="al">${R(d.receita-rec)}</b></button></div>`};
const aPagar=()=>soma(pessoasNomes(),n=>Math.max(contaPrest(n).saldo,0));
const projetar=()=>{let s=saldoAte(iso(new Date()));const rec=soma(aReceber(),a=>a.falta),pag=aPagar(),fx=soma(DB.config.fixos,f=>f.valor),h=new Date();return[0,1,2].map(i=>{const m=iso(new Date(h.getFullYear(),h.getMonth()+1+i,1)).slice(0,7),ini=s,entra=i?0:rec,sai=(i?0:pag)+fx;s=ini+entra-sai;return{m,ini,entra,sai,fim:s}})};
const CORES=["#B5471F","#2f6f8f","#d9a21b","#6d5a8d","#2e7d52","#9a8f87"];
const grupos=(a,chave,val)=>{const o={};for(const x of a){const k=chave(x);o[k]=(o[k]||0)+val(x)}const l=Object.entries(o).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);return l.length>6?[...l.slice(0,5),["Outros",soma(l.slice(5),x=>x[1])]]:l};
const quemPagou=l=>l.carradaId?(DB.carradas.find(c=>c.id===l.carradaId)||{}).cliente||l.categoria:l.categoria;
const caixaMes=()=>{const l=semCartao().filter(noMes(mes)),E=l.filter(x=>x.tipo==="entrada"),S=l.filter(x=>x.tipo==="saida");return{e:soma(E,x=>x.valor),s:soma(S,x=>x.valor),entrou:grupos(E,quemPagou,x=>x.valor),saiu:grupos(S,x=>x.categoria,x=>x.valor),receber:grupos(aReceber(),a=>a.x.cliente,a=>a.falta)}};
const rosca=(t,a,g,acao,cls)=>{const tot=soma(g,x=>x[1]),alvo=n=>n==="Outros"?"out:"+acao:acao+":"+esc(n);let p=0;
const fatias=g.map(([n,v],i)=>{const q=v/tot*100,ini=p;p+=q;return`<circle class="fatia" r="38" cx="50" cy="50" pathLength="100" stroke="${CORES[i]}" stroke-dasharray="${q} ${100-q}" stroke-dashoffset="${-ini}" data-a="${alvo(n)}" tabindex="0" role="button" aria-label="${esc(n)} ${R(v)}"><title>${esc(n)} · ${R(v)}</title></circle>`}).join("");
return`<article class="card fc rosca ${cls}"><button data-a="${a}"><span class="h3">${t}</span><strong>${R(tot)}</strong></button><div class="donut"><svg viewBox="0 0 100 100"><circle r="38" cx="50" cy="50" stroke="#e5e7eb"/><g transform="rotate(-90 50 50)">${fatias}</g></svg><em>${R(tot)}</em></div><ul>${g.map(([n,v],i)=>`<li><button data-a="${alvo(n)}"><i style="background:${CORES[i]}"></i><span>${esc(n)}</span><b>${R(v)}</b><small>${N(v/tot*100)}%</small></button></li>`).join("")||'<li class="vazio">Nada neste mês</li>'}</ul></article>`};
const linhaG=v=>{const mn=Math.min(...v),mx=Math.max(...v),y=x=>34-(mx>mn?(x-mn)/(mx-mn):.5)*30;return`<svg class="spark" viewBox="0 0 100 38" preserveAspectRatio="none"><polyline points="${v.map((x,i)=>i/(v.length-1)*100+","+y(x)).join(" ")}"/></svg>`};
const equilibrio=(m0=mes)=>{const M=meses().filter(m=>m<=m0).slice(-3).map(dre),rec=soma(M,x=>x.receita),margem=rec?soma(M,x=>x.bruto)/rec:0,d=dre(m0),fixos=soma(DB.config.fixos,f=>f.valor),outros=d.manut+d.imp+d.outras,custo=Math.max(fixos,outros)+d.dep;return{margem,fixos,outros,dep:d.dep,custo,minimo:margem>0?custo/margem:0}};
const contasPagar=()=>{const h=new Date(),hj=iso(h),lim=iso(new Date(Date.now()+7*864e5)),m=hj.slice(0,7),todas=[];for(const i of[0,1]){const ref=iso(new Date(h.getFullYear(),h.getMonth()+i,1)).slice(0,7);for(const f of DB.config.fixos){const data=ref+"-"+String(Math.min(f.dia||1,28)).padStart(2,"0"),pago=DB.lanc.find(l=>l.tipo==="saida"&&l.data.startsWith(ref)&&l.descricao===f.descricao);todas.push({f,data,pago,st:pago?"Paga":data<hj?"Vencida":"A vencer"})}}
todas.sort((a,b)=>a.data.localeCompare(b.data));const vencido=todas.filter(x=>x.st==="Vencida"),semana=todas.filter(x=>x.st==="A vencer"&&x.data<=lim);return{todas,vencido,semana,vencidoT:soma(vencido,x=>x.f.valor),semanaT:soma(semana,x=>x.f.valor),pago:soma(DB.lanc.filter(x=>noMes(m)(x)&&x.tipo==="saida"&&x.categoria!==RETIRA),x=>x.valor)}};
const grupos0=(a,chave,val)=>{const o={};for(const x of a){const k=chave(x);o[k]=(o[k]||0)+val(x)}return Object.entries(o).filter(x=>x[1]>.005).sort((a,b)=>b[1]-a[1])};
const linhasBal=m=>{const g={bco:{},car:{},rec:{},adi:{},eq:{},dep:{},pag:{},adc:{}},add=(k,n,v,a)=>{if(Math.abs(v)>.005)g[k][n]=[(g[k][n]?.[0]||0)+v,a]};
for(const k of DB.config.contas)add(k.tipo==="Cartão de crédito"?"car":"bco",k.nome,saldoConta(k,m+"-31"),"conta:"+k.id);
for(const a of aReceber(m))add("rec",a.x.cliente,a.falta,"clia:"+a.x.cliente);
for(const n of pessoasNomes()){const v=contaPrest(n,m).saldo;add(v<0?"adi":"pag",n,Math.abs(v),"pes:"+encodeURIComponent(n))}
for(const e of DB.config.equipamentos)if(difMes(e,m)>=0){add("eq",e.nome,e.valor,"equ:"+e.id);add("dep",e.nome,-e.valor/e.vida*Math.min(difMes(e,m)+1,e.vida),"equ:"+e.id)}
for(const x of DB.carradas){const r=soma(DB.lanc.filter(l=>l.carradaId===x.id&&ateMes(m)(l)),l=>l.valor),devido=x.situacao!=="Agendada"&&ateMes(m)(x)?valor(x):0;add("adc",x.cliente,Math.max(r-devido,0),"car:"+x.id)}
return g};
const tabL=l=>l.length?tabela(["Dia","Descrição","Categoria","Valor"],l.map(x=>tr([br(x.data),esc(x.descricao),esc(x.categoria),`<span class="${x.tipo}">${x.tipo==="entrada"?"+":"−"} ${R(x.valor)}</span>`],"lan:"+x.id))):'<p class="vazio">Nada neste mês</p>';
const tabR=l=>l.length?tabela(["Dia","Cliente","Carrada","Falta"],l.map(a=>tr([br(a.x.data),esc(a.x.cliente),"#"+a.x.numero,R(a.falta)],"car:"+a.x.id))):'<p class="vazio">Nada em aberto</p>';
const SITS=[["agend","Agendadas"],["receber","A receber"],["parcial","Parciais"],["pago","Pagas"]];
const barraSit=l=>{const g=SITS.map(([k,n])=>{const x=l.filter(c=>sit(c)[1]===k);return{k,n,q:x.length,v:soma(x,valor),falta:soma(x,c=>Math.max(valor(c)-recebido(c),0))}}),on=k=>filtro===k;
return'<div class="sit'+(filtro==="todas"?"":" filtrada")+'"><button class="sit-todas" data-a="f:todas" aria-pressed="'+on("todas")+'">Todas '+l.length+" · "+R(soma(l,valor))+"</button>"
+'<div class="sit-barra">'+g.filter(x=>x.q).map(x=>'<button class="'+x.k+(on(x.k)?" on":"")+'" style="flex-grow:'+Math.max(x.v,1)+'" data-a="f:'+x.k+'" tabindex="-1" aria-hidden="true"></button>').join("")+"</div>"
+'<div class="sit-leg">'+g.map(x=>'<button class="'+x.k+'" data-a="f:'+x.k+'" aria-pressed="'+on(x.k)+'"><span><i></i>'+x.n+" "+x.q+"</span><b>"+R(x.v)+"</b>"+(x.k==="parcial"&&x.q?"<small>falta "+R(x.falta)+"</small>":"")+"</button>").join("")+"</div></div>"};
const V={
inicio(){const d=dre(mes),a=dre(ant(mes)),areceber=aReceber();
return '<div class="kpis quatro">'+kpi("fin","Saldo em caixa",R(saldoAte(iso(new Date()))),"ir:fin:fluxo")+kpi("fin","Resultado do mês",R(d.res),"ir:fin:dre",delta(d.res,a.res))+kpi("carradas","Carradas",d.n,"ir:carradas",delta(d.n,a.n))+kpi("rel","Lenha vendida (m³)",N(d.m3)+" m³","det:m3",delta(d.m3,a.m3))+"</div>"

+'<div class="duas">'+box("Recebimento do mês",medidor(d))+box("Faturamento",barras())+"</div>"
+'<div class="duas">'+box("Agenda",lista(DB.carradas.filter(x=>x.situacao==="Agendada").sort((x,y)=>(x.data+x.hora).localeCompare(y.data+y.hora)).slice(0,4).map(itC),"Nenhuma carrada agendada"))+box("Pendências",lista([item("det:areceber","R$","A receber de clientes",areceber.length+" carradas",R(soma(areceber,x=>x.falta))),item("ir:fin:contas","R$","A pagar à equipe","Toque para ver",R(aPagar())),item("ir:fin:projecao","↗","Projeção de caixa","Próximos 3 meses","Ver")]))+"</div>"},
carradas(){const todas=DB.carradas.filter(noMes(mes)),d=dre(mes),l=ordem(todas).filter(x=>filtro==="todas"||sit(x)[1]===filtro);
return`<p class="topo-pag"><button class="bt" data-a="novacar">+ Carrada</button></p><div class="kpis quatro">${kpi("carradas","Carradas",todas.length,"f:todas")}${kpi("rel","Metros cúbicos",N(d.m3)+" m³","det:m3")}${kpi("fin","Faturado",R(d.receita),"det:fat")}${kpi("fin","Lucro das carradas",R(soma(d.c,lucro)),"det:lucro")}</div>${box("",barraSit(todas)+lista(l.map(itC),"Nenhuma carrada"))}`},
fin(){return(aba==="resumo"?"":'<button class="link volta" data-a="aba:resumo">‹ Voltar ao financeiro</button>')+F[aba]()},
cad(){const corpo=cad==="clientes"?lista(DB.clientes.map(c=>item("cli:"+c.id,c.nome.split(" ").pop(),c.nome,c.modalidade+(c.telefone?" · "+c.telefone:""),R(soma(DB.carradas.filter(x=>x.cliente===c.nome&&x.situacao!=="Agendada"),valor)))),"Nenhum cliente"):cad==="prestadores"?lista(DB.prestadores.map(p=>item("pre:"+p.id,p.nome.split(" ").pop(),p.nome,p.funcao+" · desde "+br(String(p.vigencia)),+p.preco?R(+p.preco)+"/m³":"Por viagem")),"Nenhum prestador"):lista(DB.config.equipamentos.map(e=>item("equ:"+e.id,"⚙",e.nome,"Vida útil "+e.vida+" meses",R(e.valor))),"Nenhum equipamento");
return box("",'<div class="linha-cad">'+chips([["clientes","Clientes"],["prestadores","Prestadores"],["equip","Equipamentos"]],cad,"cad")+'<button class="bt mais-cad" data-a="add:'+cad+'" aria-label="Adicionar" title="Adicionar">+</button></div>'+corpo+dadosBox())},};
const dadosBox=()=>`<div class="card dados"><span class="h3">Dados do painel</span><p>Importe um arquivo .json no formato do painel (veja o INTEGRAR.md), baixe uma cópia de segurança ou comece do zero.</p><div class="acoes-d"><button class="bt sec" data-a="importar">Importar dados</button><button class="bt sec" data-a="baixar">Baixar cópia</button><button class="bt perigo" data-a="zerar">Apagar tudo e começar vazio</button></div></div>`;
const VAZIO=()=>({clientes:[],prestadores:[],carradas:[],lanc:[],ponto:[],config:{saldoInicial:0,equipamentos:[],fixos:[],metas:{faturamento:0}}});
function importar(){const i=document.createElement("input");i.type="file";i.accept=".json,application/json";i.onchange=async()=>{const f=i.files[0];if(!f)return;try{const n=migrar(validar(JSON.parse(await f.text())));if(!confirm("Substituir TODOS os dados deste painel pelos do arquivo? Baixe uma cópia antes se precisar do que existe agora."))return;DB=n;mes=iso(new Date()).slice(0,7);salvar();toast("Dados importados")}catch{toast("Arquivo inválido. Veja o formato no INTEGRAR.md")}};i.click()}
function baixar(){const u=URL.createObjectURL(new Blob([JSON.stringify(DB,null,1)],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="lenha-tavares-dados-"+iso(new Date())+".json";a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function zerar(){if(confirm("Apagar TODOS os dados deste painel e começar vazio? Não dá para desfazer. Baixe uma cópia antes se precisar.")){DB=migrar(VAZIO());salvar();toast("Painel vazio")}}
const F={
resumo(){const d=dre(mes),k=caixaMes(),b=balanco(mes),eq=equilibrio(),cp=contasPagar(),ano=soma(meses().filter(m=>m.startsWith(mes.slice(0,4))&&m<=mes),m=>dre(m).res),pr=projetar(),meta=+DB.config.metas.faturamento,pm=meta?Math.round(d.receita/meta*100):0,pior=[...pr].sort((a,b)=>a.fim-b.fim)[0],sin=v=>v<0?"desce":"sobe";
const topo=(a,t,v,sub,cls="")=>`<button class="card fc ${cls}" data-a="${a}"><span class="h3">${t}</span><strong>${v}</strong><small>${sub}</small></button>`;
const mini=(a,t,corpo)=>`<button class="card fc mini" data-a="${a}"><span class="h3">${t}<i>›</i></span>${corpo}</button>`;
const par=(t,v,c="")=>`<span class="par"><span>${t}</span><b class="${c}">${v}</b></span>`;
return`<div class="fg3">${topo("bancos","Saldo em caixa",R(saldoAte(fimDe(mes))),"soma dos bancos","v")}
${topo("metas","Faturamento",`<span class="anel" style="--p:${Math.min(pm,100)}"><em>${pm}%</em></span>${R(d.receita)}`,"meta "+R(meta),"a")}
${topo("aba:fluxo","Fluxo de caixa",`<span class="${sin(k.e-k.s)}">${R(k.e-k.s)}</span>`,"Entrou "+R(k.e)+" · Saiu "+R(k.s),k.e<k.s?"r":"v")}
${rosca("Entrou","aba:entrou",k.entrou,"ent","v")}${rosca("Saiu","aba:saiu",k.saiu,"cat","r")}${rosca("A receber","aba:receber",k.receber,"clia","a")}</div>
<div class="fg5">${mini("aba:equilibrio","Ponto de equilíbrio",par("Faturado",R(d.receita))+par("Mínimo do mês",R(eq.minimo))+`<u><i style="width:${eq.minimo?Math.min(100,d.receita/eq.minimo*100):100}%"></i></u>`+`<b class="${sin(d.receita-eq.minimo)}">${d.receita<eq.minimo?"faltam ":"sobra "}${R(Math.abs(eq.minimo-d.receita))}</b>`)}
${mini("aba:contas","Contas a pagar",par("Vence em 7 dias",R(cp.semanaT))+par("Já pago no mês",R(cp.pago),"sobe")+par("Equipe",R(aPagar()))+`<b class="${cp.vencidoT?"desce":"sobe"}">${cp.vencidoT?"vencido "+R(cp.vencidoT):"nada vencido"}</b>`)}
${mini("aba:dre","DRE",par("No ano",R(ano),sin(ano))+par(nome(mes),R(d.res),sin(d.res)))}
${mini("aba:balanco","Balanço",par("A empresa tem",R(b.ativo))+par("A empresa deve",R(b.passivo))+`<b class="${sin(b.pl)}">sobra ${R(b.pl)}</b>`)}
${mini("aba:projecao","Projeção · 90 dias",par("Pior · "+nome(pior.m),R(pior.fim),sin(pior.fim))+linhaG(pr.map(p=>p.fim)))}</div>`},
fluxo(){const l=semCartao().filter(noMes(mes)),dias=[...new Set(l.map(x=>x.data))].sort().reverse(),E=a=>soma(a.filter(y=>y.tipo==="entrada"),y=>y.valor),S=a=>soma(a.filter(y=>y.tipo==="saida"),y=>y.valor);
const linhas=dias.map(d=>{const x=l.filter(y=>y.data===d);return gr("fluxo:"+d,[br(d),R(E(x)),R(S(x)),R(saldoAte(d))],x.map(y=>tr([esc(y.descricao),y.tipo==="entrada"?R(y.valor):"",y.tipo==="saida"?R(y.valor):"",""],"lan:"+y.id,"sub")),"")});
return pagina("Fluxo de caixa · "+nome(mes),[["Entrou",E(l)],["Saiu",S(l)],["Saldo no fim",saldoAte(mes+"-31")]],["Dia","Entradas","Saídas","Saldo"],linhas)},
dre(){const M=doAno(),D=M.map(dre),T=k=>soma(D,d=>d[k]),col=f=>{const v=D.map(f);return[...v,soma(v,x=>x)]},L=(t,f,cls="sub",sg=1)=>serie(t,col(d=>f(d)*sg),cls);
const clientes=[...new Set(D.flatMap(d=>d.c.map(x=>x.cliente)))].sort(),desp=d=>d.manut+d.imp+d.outras+d.dep,linhas=[
gr("dre:rec",["Receita",...col(d=>d.receita).map(R)],clientes.map(n=>L(esc(n),d=>soma(d.c.filter(x=>x.cliente===n),valor)))),
gr("dre:dir",["Custos diretos",...col(d=>-d.direto).map(R)],[["Corte","corte"],["Enleiramento","enl"],["Carga e descarga","carga"],["Frete","frete"],["Insumos","insumos"],["Combustível","comb"]].map(([t,k])=>L(t,d=>d[k],"sub",-1))),
gr("dre:bru",["Lucro bruto",...col(d=>d.bruto).map(R)],[serie("Margem bruta",[...D.map(d=>d.receita?d.bruto/d.receita*100:0),T("receita")?T("bruto")/T("receita")*100:0],"sub","",pct)]),
gr("dre:desp",["Despesas",...col(d=>-desp(d)).map(R)],[["Manutenção","manut"],["Impostos e tarifas","imp"],["Outras despesas","outras"],["Depreciação","dep"]].map(([t,k])=>L(t,d=>d[k],"sub",-1))),
gr("dre:res",["Resultado",...col(d=>d.res).map(R)],[serie("Margem líquida",[...D.map(d=>d.receita?d.res/d.receita*100:0),T("receita")?T("res")/T("receita")*100:0],"sub","",pct),serie("Carradas",col(d=>d.n),"sub","",N)],"res")];
return pagina("DRE · "+mes.slice(0,4),[["Receita no ano",T("receita")],["Custos e despesas",T("receita")-T("res")],["Resultado no ano",T("res")]],["Linha",...M.map(curtoMes),"Ano"],linhas)},
balanco(){const M=doAno(),B=M.map(linhasBal),T=M.map(balanco),at=T.at(-1),total=(t,k,cls="res")=>tr([t,...T.map(x=>R(x[k]))],"",cls);
const grupo=(t,g)=>{const ks=[...new Set(B.flatMap(x=>Object.keys(x[g])))];return ks.length?gr("bal:"+g,[t,...B.map(x=>R(soma(Object.values(x[g]),v=>v[0])))],ks.map(k=>serie(esc(k),B.map(x=>x[g][k]?.[0]||0))),""):""};
return pagina("Balanço patrimonial · "+mes.slice(0,4),[["Ativo (o que a empresa tem)",at.ativo],["Passivo (o que a empresa deve)",at.passivo],["Patrimônio (o que sobra)",at.pl]],["Conta",...M.map(curtoMes)],[
total("Total do ativo","ativo"),grupo("Caixa e bancos","bco"),grupo("Contas a receber","rec"),grupo("Adiantado à equipe","adi"),grupo("Equipamentos","eq"),grupo("Depreciação","dep"),
total("Total do passivo","passivo"),grupo("A pagar à equipe","pag"),grupo("Adiantado por clientes","adc"),grupo("Faturas de cartão","car"),total("Patrimônio líquido","pl")])},
equilibrio(){const M=doAno(),Q=M.map(m=>({m,d:dre(m),q:equilibrio(m)})),v=f=>Q.map(f),at=Q.at(-1),fixo=x=>Math.max(x.q.fixos,x.q.outros);
const linhas=[
gr("eq:fat",["Faturado",...v(x=>R(x.d.receita))],["Entrega","Retirada"].map(n=>serie(n,v(x=>soma(x.d.c.filter(c=>c.modalidade===n),valor))))),
gr("eq:dir",["Custos diretos",...v(x=>R(x.d.direto))],[["Corte","corte"],["Enleiramento","enl"],["Carga e descarga","carga"],["Frete","frete"],["Insumos","insumos"],["Combustível","comb"]].map(([t,k])=>serie(t,v(x=>x.d[k])))),
gr("eq:mar",["Margem (média de 3 meses)",...v(x=>pct(x.q.margem*100))],[serie("Lucro bruto do mês",v(x=>x.d.bruto))],""),
gr("eq:fix",["Custos fixos",...v(x=>R(fixo(x)))],[...DB.config.fixos.map(f=>serie("Previsto · "+esc(f.descricao),v(()=>f.valor),"sub","fix:"+f.id)),serie("Gasto com manutenção, impostos e outras",v(x=>x.q.outros))]),
gr("eq:dep",["Depreciação",...v(x=>R(x.q.dep))],DB.config.equipamentos.map(e=>serie(esc(e.nome),v(x=>depMes(e,x.m)))),""),
tr(["Mínimo para empatar",...v(x=>R(x.q.minimo))],"","tot"),
gr("eq:sob",["Sobra (ou falta)",...v(x=>R(x.d.receita-x.q.minimo))],[serie("Carradas feitas",v(x=>x.d.n),"sub","",N),serie("Carradas para empatar",v(x=>x.d.n?Math.ceil(x.q.minimo/(x.d.receita/x.d.n)):0),"sub","",N)],"res")];
return pagina("Ponto de equilíbrio · "+mes.slice(0,4),[["Faturado no mês",at.d.receita],["Mínimo para empatar",at.q.minimo],[at.d.receita<at.q.minimo?"Falta":"Sobra",Math.abs(at.d.receita-at.q.minimo)]],["Linha",...M.map(curtoMes)],linhas,"",'<button class="link" data-a="add:fixo">+ Custo fixo</button>')},
contas(){const c=contasPagar(),m=iso(new Date()).slice(0,7),nomes=new Set(DB.config.fixos.map(f=>f.descricao)),equipe=pessoasNomes().map(n=>[n,contaPrest(n).saldo]).filter(x=>x[1]>.5),outros=ordem(DB.lanc.filter(x=>noMes(m)(x)&&x.tipo==="saida"&&x.categoria!==RETIRA&&x.categoria!==FATURA&&!nomes.has(x.descricao)));
const falta=soma(c.todas.filter(x=>x.st!=="Paga"),x=>x.f.valor)+aPagar(),grupo=(id,t,total,subs)=>subs.length?gr(id,[t,"",subs.length+(subs.length>1?" contas":" conta"),R(total)],subs,""):"";
return pagina("Contas a pagar",[["Falta pagar",falta],["Vencido",c.vencidoT],["Já pago no mês",c.pago]],["Conta","Vence","Situação","Valor"],[
grupo("cp:fix","Contas fixas",soma(c.todas,x=>x.f.valor),c.todas.map(x=>tr([esc(x.f.descricao),br(x.data),x.st,R(x.f.valor)],x.st==="Paga"?"lan:"+x.pago.id:"pagfix:"+x.f.id,"sub"))),
grupo("cp:equ","Equipe",soma(equipe,x=>x[1]),equipe.map(([n,v])=>tr([esc(n),"—","A pagar",R(v)],"pes:"+encodeURIComponent(n),"sub"))),
grupo("cp:out","Outras despesas pagas",soma(outros,x=>x.valor),outros.map(x=>tr([esc(x.descricao),br(x.data),"Paga",R(x.valor)],"lan:"+x.id,"sub"))),
tr(["Falta pagar","","",R(falta)],"","res")],"",'<button class="link" data-a="add:fixo">+ Custo fixo</button>')},
projecao(){const P=projetar(),rec=grupos0(aReceber(),a=>a.x.cliente,a=>a.falta),eq=pessoasNomes().map(n=>[n,Math.max(contaPrest(n).saldo,0)]).filter(x=>x[1]>.5),so1=x=>P.map((p,i)=>i?0:x);
return pagina("Projeção de caixa · 90 dias",[["Saldo hoje",P[0].ini],["A receber",soma(rec,x=>x[1])],["Saldo em 90 dias",P.at(-1).fim]],["Linha",...P.map(p=>nome(p.m))],[
tr(["Saldo no início",...P.map(p=>R(p.ini))],"","tot"),
gr("pr:ent",["Entradas",...P.map(p=>R(p.entra))],rec.map(([n,v])=>serie("Receber · "+esc(n),so1(v),"sub","clia:"+esc(n))),""),
gr("pr:sai",["Saídas",...P.map(p=>R(p.sai))],[...eq.map(([n,v])=>serie("Equipe · "+esc(n),so1(v),"sub","pes:"+encodeURIComponent(n))),...DB.config.fixos.map(f=>serie(esc(f.descricao),P.map(()=>f.valor),"sub","fix:"+f.id))],""),
tr(["Saldo no fim",...P.map(p=>R(p.fim))],"","res")],'<p class="vazio">Considera o que está em aberto hoje e os custos fixos. Não inclui vendas novas.</p>')},
entrou(){return porGrupo("Entrou","entrada",quemPagou)},
saiu(){return porGrupo("Saiu","saida",x=>x.categoria)},
receber(){const L=aReceber(),linhas=grupos0(L,a=>a.x.cliente,a=>a.falta).map(([n,v])=>gr("rc:"+n,[esc(n),R(v)],L.filter(a=>a.x.cliente===n).map(a=>tr([br(a.x.data)+" · carrada #"+a.x.numero,R(a.falta)],"car:"+a.x.id,"sub")),""));
return pagina("A receber",[["Total a receber",soma(L,a=>a.falta)]],["Cliente","Falta"],linhas)},
lanc(){const l=ordem(DB.lanc.filter(noMes(mes)));return pagina("Lançamentos · "+nome(mes),[],["Dia","Descrição","Categoria","Valor"],l.map(x=>tr([br(x.data),esc(x.descricao),esc(x.categoria),R(sinal(x))],"lan:"+x.id)))}};
const porGrupo=(titulo,tipo,chave)=>{const l=ordem(DB.lanc.filter(x=>noMes(mes)(x)&&x.tipo===tipo&&!ehCartao(x))),linhas=grupos0(l,chave,x=>x.valor).map(([n,v])=>gr(tipo+":"+n,[esc(n),R(v)],l.filter(x=>chave(x)===n).map(x=>tr([br(x.data)+" · "+esc(x.descricao),R(x.valor)],"lan:"+x.id,"sub")),""));
return pagina(titulo+" · "+nome(mes),[[titulo+" no mês",soma(l,x=>x.valor)]],["Nome","Valor"],linhas)};
const abertos=new Set();
const pct=v=>N(v)+"%",curtoMes=m=>nome(m).slice(0,3),doAno=()=>meses().filter(m=>m.startsWith(mes.slice(0,4))&&m<=mes);
const serie=(t,v,cls="sub",a="",fm=R)=>v.some(x=>Math.abs(x)>.005)?tr([t,...v.map(fm)],a,cls):"";
const gr=(id,cel,subs,cls="tot")=>{const f=subs.filter(Boolean);if(!f.length)return tr(cel,"",cls);const ab=abertos.has(id);return tr(['<span class="seta" aria-hidden="true">'+(ab?"▾":"▸")+"</span>"+cel[0],...cel.slice(1)],"exp:"+id,cls+" grp")+(ab?f.join(""):"")};
const pagina=(titulo,resumos,cab,linhas,nota="",extra="")=>{const corpo=linhas.filter(Boolean),temGrupo=corpo.some(x=>x.includes('data-a="exp:')),tudo=temGrupo&&!corpo.some(x=>x.includes("▸"));
return (resumos.length?'<div class="res3">'+resumos.map(([t,v])=>'<div class="card"><span>'+t+"</span><strong>"+R(v)+"</strong></div>").join("")+"</div>":"")
+box(titulo,(corpo.length?tabela(cab,corpo):'<p class="vazio">Nada neste período</p>')+nota,(temGrupo?'<button class="bt sec ver" data-a="todos">'+(tudo?"Ocultar detalhes":"Mostrar detalhes")+"</button>":"")+extra)};
/* bancos e cartoes */
const gContas=()=>tabela(["Conta","Saldo","Limite","Disponível"],[...DB.config.contas.map(k=>{const v=saldoConta(k),cc=k.tipo==="Cartão de crédito";return tr([esc(k.nome)+"<small class='tipo'>"+esc(k.tipo)+"</small>",cc?"Fatura "+R(v):R(v),k.limite?R(k.limite):"—",R(cc?k.limite-v:v+k.limite)],"conta:"+k.id)}),tr(["Total em caixa",R(saldoAte("9999-99-99")),"",""],"","res")]);
const bancos=()=>abrir("Saldo em caixa",gContas(),(faturas("9999-99-99")>.5?bt("Pagar fatura","fatura","sec"):"")+bt("+ Banco ou cartão","novaconta")).classList.add("larga");
function formConta(k){const usada=k&&DB.lanc.some(l=>+l.conta===k.id),o=k||{nome:"",tipo:"Banco",limite:0};
form(k?"Conta":"Novo banco ou cartão",[["nome","Nome",o.nome],["tipo","Tipo",o.tipo,"select",["Banco","Cartão de crédito","Dinheiro"]],["atual","Saldo hoje (cartão: valor da fatura)",k?Math.round(saldoConta(k)*100)/100:0,"number"],["limite","Limite",o.limite,"number"]],
f=>{const n={id:k?k.id:uid(),nome:f.nome,tipo:usada?k.tipo:f.tipo,limite:f.limite,inicial:0},mov=movConta(n);n.inicial=n.tipo==="Cartão de crédito"?f.atual+mov:f.atual-mov;if(k)Object.assign(k,n);else DB.config.contas.push(n)},k&&!usada&&(()=>tira(DB.config.contas,k)));
const i=document.querySelector('dialog [name="atual"]');i.removeAttribute("min")}
function pagarFatura(){const cs=DB.config.contas.filter(k=>k.tipo==="Cartão de crédito"),bs=DB.config.contas.filter(k=>k.tipo!=="Cartão de crédito");
form("Pagar fatura",[["cartao","Cartão",cs[0].nome,"select",cs.map(k=>k.nome)],["banco","Pagar com",bs[0].nome,"select",bs.map(k=>k.nome)],["valor","Valor",Math.round(saldoConta(cs[0])*100)/100,"number"]],
f=>{const hj=iso(new Date()),k=cs.find(x=>x.nome===f.cartao),b=bs.find(x=>x.nome===f.banco),base={data:hj,categoria:FATURA,descricao:"Fatura · "+k.nome,valor:f.valor,forma:"Pix"};DB.lanc.push({id:uid(),...base,tipo:"saida",conta:b.id},{id:uid(),...base,tipo:"entrada",conta:k.id})})}
/* painéis */
const fecha=()=>document.querySelectorAll("dialog").forEach(d=>d.remove());
function abrir(titulo,corpo,acoes=""){fecha();const d=document.createElement("dialog");d.innerHTML=`<div class="topo-d"><h2>${esc(titulo)}</h2><button type="button" class="fechar" data-a="fechar" aria-label="Fechar">✕</button></div>${corpo}${acoes?`<div class="acoes-d">${acoes}</div>`:""}`;document.body.append(d);d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close();else clique(e)};d.showModal();return d}
const dl=p=>`<dl class="ficha">${p.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
const bt=(t,a,c="")=>`<button type="button" class="bt ${c}" data-a="${a}">${t}</button>`;
function form(titulo,campos,gravar,apagar,extra=""){const d=abrir(titulo,`${extra}<form>${campos.map(([n,t,v,tipo="text",op])=>tipo==="select"?`<label>${t}<select name="${n}">${[...new Set([...op,...(v?[v]:[])])].map(o=>`<option value="${esc(o)}" ${o===v?"selected":""}>${esc(o||"—")}</option>`).join("")}</select></label>`:`<label>${t}<input name="${n}" type="${tipo}" value="${esc(v)}" ${tipo==="number"?'step="0.01" min="0" inputmode="decimal"':""} ${op==="opcional"?"":"required"}></label>`).join("")}<div class="acoes-d">${apagar?'<button type="button" class="bt perigo">Excluir</button>':""}<button class="bt">Salvar</button></div></form>`);
d.querySelector("form").onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));for(const[n,,,t]of campos)f[n]=t==="number"?+f[n]:String(f[n]).trim();gravar(f);fecha();salvar();toast("Salvo")};
const p=d.querySelector(".perigo");if(p)p.onclick=()=>{if(confirm("Excluir este registro? Não dá para desfazer.")){apagar();fecha();salvar();toast("Excluído")}};return d}
const tira=(a,x)=>a.splice(a.indexOf(x),1),acha=(a,id)=>a.find(x=>x.id===+id);
const nomesP=f=>["",...DB.prestadores.filter(p=>p.funcao===f).map(p=>p.nome)];
function fichaCarrada(x){const c=custos(x),r=recebido(x),pg=DB.lanc.filter(l=>l.carradaId===x.id);
abrir("Carrada #"+x.numero,`<p>${tag(x)}</p>${dl([["Data",br(x.data)+"/"+x.data.slice(0,4)],["Horário",esc(x.hora)],["Cliente",esc(x.cliente)],["Modalidade",esc(x.modalidade)],["Metros cúbicos",N(x.m3)+" m³"],["Preço do m³",R(x.preco)],["Cortador",esc(x.cortador||"—")],["Enleirador",esc(x.enleirador||"—")],["Carga e descarga",esc(x.carregador||"—")],["Observação",esc(x.obs||"—")]])}
<h3>Contas</h3>${dl([["Valor",R(valor(x))],["Corte",R(c.corte)],["Enleiramento",R(c.enl)],["Carga e descarga",R(c.carga)],["Frete",R(c.frete)],["Lucro",x.situacao==="Agendada"?"Após a entrega":`<b>${R(lucro(x))}</b>`],["Recebido",R(r)],["Falta",`<b class="al">${R(Math.max(valor(x)-r,0))}</b>`]])}<h3>Recebimentos</h3>${lista(pg.map(itL),"Nenhum recebimento")}`,
(x.situacao==="Agendada"?bt("Marcar como entregue","entregar:"+x.id):"")+(r<valor(x)?bt("Receber","receber:"+x.id):"")+bt("Editar","edcar:"+x.id,"sec"))}
function formCarrada(x){if(!DB.clientes.length)return toast("Cadastre um cliente primeiro");const h=new Date(),o=x||{data:iso(h),hora:h.toTimeString().slice(0,5),cliente:DB.clientes[0].nome,m3:"",preco:DB.carradas.at(-1)?.preco||"",frete:0,situacao:"Agendada",cortador:"",enleirador:"",carregador:"",obs:""};
form(x?"Editar carrada":"Nova carrada",[["data","Data",o.data,"date"],["hora","Horário",o.hora,"time"],["cliente","Cliente",o.cliente,"select",DB.clientes.map(c=>c.nome)],["m3","m³",o.m3,"number"],["preco","Preço do m³",o.preco,"number"],["frete","Frete",o.frete,"number"],["cortador","Cortador",o.cortador,"select",nomesP("Corte")],["enleirador","Enleirador",o.enleirador,"select",nomesP("Enleiramento")],["carregador","Carga e descarga",o.carregador,"select",nomesP("Carga e descarga")],["situacao","Situação",o.situacao,"select",["Agendada","Entregue"]],["obs","Observação",o.obs,"text","opcional"]],
f=>{f.modalidade=(DB.clientes.find(c=>c.nome===f.cliente)||{}).modalidade||x?.modalidade||"Entrega";const precos={corte:preco(f.cortador),enl:preco(f.enleirador),carga:preco(f.carregador)};if(x){if(x.precos&&x.cortador===f.cortador&&x.enleirador===f.enleirador&&x.carregador===f.carregador)Object.assign(precos,x.precos);Object.assign(x,f,{precos})}else DB.carradas.push({id:uid(),numero:Math.max(99,...DB.carradas.map(c=>c.numero))+1,...f,precos});mes=f.data.slice(0,7)},
x&&(()=>{DB.lanc=DB.lanc.filter(l=>l.carradaId!==x.id);tira(DB.carradas,x)}))}
const TAMANHO_MAX=900000,verAnexo=a=>{const [h,b]=a.url.split(","),t=h.match(/:(.*?);/)[1],bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);window.open(URL.createObjectURL(new Blob([u],{type:t})),"_blank")};
const lerArquivo=f=>new Promise((ok,no)=>{const r=new FileReader();r.onerror=()=>no();r.onload=()=>{if(!f.type.startsWith("image/")){if(f.size>TAMANHO_MAX)return no("grande");return ok({nome:f.name,url:r.result})}
const im=new Image();im.onerror=()=>no();im.onload=()=>{const e=Math.min(1,1280/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*e);c.height=Math.round(im.height*e);c.getContext("2d").drawImage(im,0,0,c.width,c.height);ok({nome:(f.name||"foto").replace(/\.\w+$/,"")+".jpg",url:c.toDataURL("image/jpeg",.7)})};im.src=r.result};r.readAsDataURL(f)});
function blocoAnexo(d,atual,mudou){const f=d.querySelector("form"),b=document.createElement("div");b.className="anexo";
b.innerHTML=`<span class="rot">Comprovante ou nota <small>(opcional)</small></span><div class="anexo-bt"><button type="button" class="bt sec foto-bt" data-q="foto">Tirar foto</button><button type="button" class="bt sec" data-q="arq">Anexar arquivo</button></div><div class="anexo-ver" hidden></div><input type="file" accept="image/*" capture="environment" hidden data-i="foto"><input type="file" accept="image/*,application/pdf" hidden data-i="arq">`;
f.insertBefore(b,f.querySelector(".acoes-d"));const ver=b.querySelector(".anexo-ver");
const pinta=()=>{ver.hidden=!atual;if(!atual){ver.innerHTML="";return}ver.innerHTML=`<span class="nome">${esc(atual.nome)}</span><button type="button" class="bt sec" data-q="ver">Abrir</button><button type="button" class="bt perigo" data-q="tirar">Remover</button>`};
b.onclick=e=>{const q=e.target.closest("[data-q]")?.dataset.q;if(!q)return;if(q==="foto"||q==="arq")b.querySelector(`[data-i=${q}]`).click();if(q==="ver")verAnexo(atual);if(q==="tirar"){atual=null;mudou(null);pinta()}};
b.onchange=async e=>{const i=e.target,arq=i.files[0];i.value="";if(!arq)return;try{atual=await lerArquivo(arq);mudou(atual);pinta()}catch(m){toast(m==="grande"?"Arquivo grande demais (máx. 900 KB). Use foto ou PDF menor":"Não consegui ler este arquivo")}};pinta()}
function formLanc(x,pre={}){const o=x||{data:iso(new Date()),categoria:"Outras despesas",descricao:"",valor:"",forma:"Pix",...pre};let anexo=x?.anexo||null,mexeu=false;
const d=form(x?"Lançamento":"Novo lançamento",[["data","Data",o.data,"date"],["categoria","Categoria",o.categoria,"select",[REC,APORTE,...CATS_S]],["descricao","Descrição",o.descricao],["valor","Valor",o.valor,"number"],["forma","Forma",o.forma||"Pix","select",["Pix","Dinheiro","Cartão","Boleto"]],["conta","Conta",(acharConta(o.conta)||DB.config.contas[0]).nome,"select",DB.config.contas.map(k=>k.nome)]],
f=>{f.tipo=f.categoria===FATURA&&x?x.tipo:[REC,APORTE].includes(f.categoria)?"entrada":"saida";f.conta=(DB.config.contas.find(k=>k.nome===f.conta)||DB.config.contas[0]).id;if(anexo)f.anexo=anexo;if(x){Object.assign(x,f);if(!anexo)delete x.anexo}else DB.lanc.push({id:uid(),...f,...(pre.pessoa?{pessoa:pre.pessoa}:{}),...(pre.carradaId?{carradaId:pre.carradaId}:{})});mes=f.data.slice(0,7)},x&&(()=>tira(DB.lanc,x)),bt("Ver lançamentos do mês ›","lancs","sec cheio"));blocoAnexo(d,anexo,a=>{anexo=a})}
const usado=n=>DB.carradas.some(c=>[c.cliente,c.cortador,c.enleirador,c.carregador].includes(n))||DB.lanc.some(l=>l.pessoa===n)||DB.ponto.some(p=>p.pessoa===n);
const END=[["cep","CEP","text","opcional"],["endereco","Rua","text","opcional"],["numero","Número","text","opcional"],["bairro","Bairro","text","opcional"],["cidade","Cidade","text","opcional"],["uf","UF","text","opcional"]],
DOC=[["pessoa","Tipo de pessoa","select",["Pessoa física","Pessoa jurídica"]],["documento","CPF / CNPJ","text","opcional"],["telefone","Telefone","tel","opcional"],["email","E-mail","email","opcional"]];
const CAD={clientes:["Cliente","clientes",[["nome","Nome ou razão social"],...DOC,...END,["cadastro","Data do cadastro","date","opcional"],["produto","Produto","text","opcional"],["descricao","Descrição","text","opcional"],["valor","Valor combinado (R$)","number","opcional"],["modalidade","Modalidade","select",["Entrega","Retirada"]],["obs","Observação","text","opcional"]]],
prestadores:["Prestador","prestadores",[["nome","Nome ou razão social"],...DOC,...END,["funcao","Função","select",["Corte","Enleiramento","Carga e descarga","Frete"]],["preco","Preço por m³","number","opcional"],["vigencia","Vale desde","date"],["pix","Chave Pix","text","opcional"],["obs","Observação","text","opcional"]]],
equip:["Equipamento","config.equipamentos",[["nome","Nome"],["valor","Valor","number"],["vida","Vida útil (meses)","number"],["desde","Comprado em","date"],["serie","Placa ou nº de série","text","opcional"],["fornecedor","Fornecedor","text","opcional"],["descricao","Descrição","text","opcional"]]],
fixo:["Custo fixo","config.fixos",[["descricao","Descrição"],["valor","Valor","number"],["dia","Dia do mês","number"]]]};
const arr=k=>k.split(".").reduce((o,p)=>o[p],DB);
function formCad(tipo,x){const[t,k,cs]=CAD[tipo],travado=x&&(tipo==="clientes"||tipo==="prestadores")&&usado(x.nome);
form(x?t:"Novo: "+t.toLowerCase(),cs.map(([n,l,tp="text",op])=>[n,l,x?x[n]??"":tp==="date"?iso(new Date()):"",tp==="select"?tp:tp,tp==="select"?op:op]),f=>{if(travado)f.nome=x.nome;if(tipo==="equip"&&f.vida<1)f.vida=1;if(x)Object.assign(x,f);else arr(k).push({id:uid(),...f})},x&&!travado&&(()=>tira(arr(k),x)));document.querySelector("dialog")?.classList.add("duas-col")}
function detalhe(k){const d=dre(mes),car=(t,l)=>abrir(t,lista(ordem(l).map(itC))),lan=(t,l)=>abrir(t,lista(ordem(l).map(itL)));
const M=" · "+nome(mes),ver=(a,t="Ver completo",c="")=>bt(t,a,c),doMes=DB.lanc.filter(noMes(mes)),tot=t=>soma(doMes.filter(x=>x.tipo===t),x=>x.valor);
if(k==="areceber")return abrir("A receber",lista(aReceber().map(a=>item("car:"+a.x.id,br(a.x.data),a.x.cliente,"#"+a.x.numero,R(a.falta))),"Nada em aberto"));
if(k==="rec")return lan("Recebido",DB.lanc.filter(l=>d.c.some(c=>c.id===l.carradaId)));
car(k==="m3"?"Metros cúbicos · "+N(d.m3):k==="lucro"?"Carradas e lucro":"Faturado",d.c)}
function fichaPessoa(n){const c=contaPrest(n),l=DB.lanc.filter(x=>x.pessoa===n),k=DB.carradas.filter(x=>noMes(mes)(x)&&[x.cortador,x.enleirador,x.carregador].includes(n));
abrir(n,`${dl([["Produzido",R(c.feito)],["Pago",R(c.pago)],[c.saldo<-.5?"Adiantado":"A pagar",`<b>${R(Math.abs(c.saldo))}</b>`]])}<h3>Carradas em ${nome(mes)}</h3>${lista(k.map(itC))}<h3>Últimos pagamentos</h3>${lista(ordem(l).slice(0,8).map(itL),"Nenhum pagamento")}`,bt("Pagar","pagar:"+encodeURIComponent(n)))}
function clique(e){const el=e.target.closest("[data-a]");if(!el)return;const s=el.dataset.a,i=s.indexOf(":"),a=i<0?s:s.slice(0,i),v=i<0?"":s.slice(i+1);
const A={fechar:fecha,importar,baixar,zerar,bancos,novaconta:()=>formConta(),conta:()=>formConta(acharConta(v)),fatura:pagarFatura,exp:()=>{abertos.has(v)?abertos.delete(v):abertos.add(v);draw()},todos:()=>{const ids=[...document.querySelectorAll("#tela tr.grp")].map(r=>r.dataset.a.slice(4)),todos=ids.every(i=>abertos.has(i));if(todos)ids.forEach(i=>abertos.delete(i));else{ids.forEach(i=>abertos.add(i));draw();document.querySelectorAll("#tela tr.grp").forEach(r=>abertos.add(r.dataset.a.slice(4)))}draw()},
bar:()=>{const d=dre(v);abrir(nome(v),dl([["Vendeu",R(d.receita)],["Custos e despesas",R(d.receita-d.res)],["Sobrou",R(d.res)],["Carradas",d.n]])+"<h3>Carradas</h3>"+lista(ordem(d.c).map(itC),"Nenhuma carrada"))},
out:()=>{const c=caixaMes(),m={ent:c.entrou,cat:c.saiu,clia:c.receber}[v],top=m.filter(x=>x[0]!=="Outros").map(x=>x[0]),todos=v==="clia"?grupos0(aReceber(),a=>a.x.cliente,a=>a.falta):grupos0(DB.lanc.filter(x=>noMes(mes)(x)&&x.tipo===(v==="ent"?"entrada":"saida")),v==="ent"?quemPagou:x=>x.categoria,x=>x.valor);abrir("Outros",tabela(["Nome","Valor"],todos.filter(x=>!top.includes(x[0])).map(([n,val])=>tr([esc(n),R(val)],v+":"+esc(n)))))},pagfix:()=>{const f=acha(DB.config.fixos,v);formLanc(null,{descricao:f.descricao,valor:f.valor})},ent:()=>abrir("Entrou · "+v,tabL(ordem(DB.lanc.filter(x=>noMes(mes)(x)&&x.tipo==="entrada"&&quemPagou(x)===v)))),clia:()=>abrir("A receber · "+v,tabR(aReceber().filter(a=>a.x.cliente===v))),f:()=>{filtro=filtro===v?"todas":v;draw()},aba:()=>{fecha();tela="fin";aba=v;draw()},cad:()=>{fecha();tela="cad";cad=v;draw()},
ir:()=>{const[t,x]=v.split(":");tela=t;if(x)aba=x;else if(t==="fin")aba="resumo";fecha();draw();scrollTo(0,0)},det:()=>detalhe(v),car:()=>fichaCarrada(acha(DB.carradas,v)),edcar:()=>formCarrada(acha(DB.carradas,v)),
lancs:()=>{tela="fin";aba="lanc";fecha();draw();scrollTo(0,0)},lan:()=>formLanc(acha(DB.lanc,v)),novolanc:()=>formLanc(),cat:()=>abrir(v,tabL(ordem(DB.lanc.filter(x=>noMes(mes)(x)&&x.categoria===v&&x.tipo==="saida")))),
entregar:()=>{const x=acha(DB.carradas,v);x.situacao="Entregue";salvar();fichaCarrada(x);toast("Carrada entregue")},
receber:()=>{const x=acha(DB.carradas,v);formLanc(null,{categoria:REC,descricao:x.cliente+" · carrada "+x.numero,valor:Math.round((valor(x)-recebido(x))*100)/100,carradaId:x.id})},
pes:()=>fichaPessoa(decodeURIComponent(v)),pagar:()=>{const n=decodeURIComponent(v);formLanc(null,{categoria:PREST,descricao:"Pagamento · "+n,valor:Math.max(Math.round(contaPrest(n).saldo*100)/100,0)||"",pessoa:n})},
cli:()=>{const c=acha(DB.clientes,v),k=DB.carradas.filter(x=>x.cliente===c.nome),campos=CAD.clientes[2].slice(1).filter(([n])=>c[n]).map(([n,t,tp])=>[t,n==="valor"?R(+c[n]):tp==="date"?br(c[n])+"/"+c[n].slice(0,4):esc(c[n])]);abrir(c.nome,dl([...campos,["Carradas",k.length],["Em aberto",R(soma(aReceber().filter(a=>a.x.cliente===c.nome),a=>a.falta))]])+"<h3>Histórico</h3>"+lista(ordem(k).slice(0,10).map(itC),"Nenhuma carrada"),bt("Editar","edcli:"+c.id,"sec"))},
edcli:()=>formCad("clientes",acha(DB.clientes,v)),pre:()=>formCad("prestadores",acha(DB.prestadores,v)),equ:()=>formCad("equip",acha(DB.config.equipamentos,v)),fix:()=>formCad("fixo",acha(DB.config.fixos,v)),add:()=>formCad(v),
metas:()=>form("Metas do mês",[["faturamento","Faturamento",DB.config.metas.faturamento,"number"]],f=>Object.assign(DB.config.metas,f)),
novacar:()=>formCarrada()};
if(A[a])A[a]()}
let vista="";function draw(){const rol=$("#tela .rolar"),lado=rol?.scrollLeft;$("#titulo").textContent=TELAS[tela];$("#mes").value=ate.startsWith(mes)?ate:iso(new Date(+mes.slice(0,4),+mes.slice(5),0));$("header").hidden=!(tela==="fin"&&aba==="resumo");$(".ex").hidden=!DB.exemplo;$("#tela").innerHTML=V[tela]();const nova=$("#tela .rolar");if(nova&&tela==="fin")nova.scrollLeft=vista===tela+aba?lado:nova.scrollWidth;vista=tela+aba;
document.querySelectorAll("#nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.a==="ir:"+tela?"page":"false"));document.querySelectorAll(".seg [aria-pressed=true]").forEach(b=>{const s=b.parentElement;s.scrollLeft=b.offsetLeft-s.offsetLeft-20})}
$("#nav").innerHTML=Object.entries(TELAS).map(([k,t],i)=>(i===2?'<button class="mais-nav" data-a="novolanc" aria-label="Novo lançamento"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>':"")+`<button data-a="ir:${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg><span>${t}</span></button>`).join("");
document.body.addEventListener("click",e=>{if(!e.target.closest("dialog"))clique(e)});
document.body.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("tr[data-a],circle[data-a]")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
$("#mes").onchange=e=>{if(e.target.value){ate=e.target.value;mes=ate.slice(0,7)}draw()};
draw();
