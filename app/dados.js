// TUDO AQUI É EXEMPLO. Nenhum nome, valor ou pessoa real.
function gerarExemplo(){
const hoje=new Date(),ano=hoje.getFullYear(),mAt=hoje.getMonth();let id=1,num=100,s=7;const r=n=>(s=(s*48271)%2147483647)%n;
const clientes=["A","B","C","D","E","F"].map((l,i)=>({id:id++,nome:"Cliente exemplo "+l,telefone:"(00) 90000-000"+i,modalidade:i%3===2?"Retirada":"Entrega",endereco:i%3===2?"":"Endereço exemplo "+(i+1)}));
const prestadores=[["Cortador exemplo 1","Corte",45],["Cortador exemplo 2","Corte",45],["Enleirador exemplo 1","Enleiramento",18],["Carregador exemplo 1","Carga e descarga",12],["Motorista exemplo 1","Frete",0]].map(([nome,funcao,preco])=>({id:id++,nome,funcao,preco,vigencia:ano+"-01-01"}));
const carradas=[],lanc=[],ponto=[];const d=(m,dia)=>ano+"-"+String(m+1).padStart(2,"0")+"-"+String(dia).padStart(2,"0");
const L=(data,tipo,categoria,descricao,valor,extra={})=>lanc.push({id:id++,data,tipo,categoria,descricao,valor,...extra});
for(let m=0;m<=mAt;m++){const lim=m===mAt?hoje.getDate():28,n=6+r(5),feito={};
for(let i=0;i<n;i++){const dia=1+Math.floor(i*(lim-1)/n),c=clientes[r(6)],m3=8+r(9),preco=280+r(5)*10,atual=m===mAt;
const x={id:id++,numero:num++,data:d(m,dia),hora:String(7+r(9)).padStart(2,"0")+":"+(r(2)?"00":"30"),cliente:c.nome,modalidade:c.modalidade,m3,preco,cortador:prestadores[r(2)].nome,enleirador:prestadores[2].nome,carregador:prestadores[3].nome,frete:c.modalidade==="Entrega"?250+r(4)*50:0,situacao:atual&&i===n-1?"Agendada":"Entregue",obs:""};
if(x.situacao==="Agendada")x.data=d(m,hoje.getDate());carradas.push(x);if(x.situacao==="Agendada")continue;
const v=m3*preco,t=atual?r(3):(r(9)===0?1:2);if(t)L(x.data,"entrada","Recebimento",c.nome+" · carrada "+x.numero,t===2?v:Math.round(v/2),{carradaId:x.id,forma:r(2)?"Pix":"Dinheiro"});
const add=(p,val)=>feito[p]=(feito[p]||0)+val;add(x.cortador,m3*45);add(x.enleirador,m3*18);add(x.carregador,m3*12);if(x.frete)add("Motorista exemplo 1",x.frete)}
for(const p of prestadores){const v=feito[p.nome]||0,pago=m===mAt?Math.round(v*.6/10)*10:v;if(pago)L(d(m,Math.min(lim,26)),"saida","Prestadores","Pagamento · "+p.nome,pago,{pessoa:p.nome,forma:"Pix"})}
L(d(m,Math.min(lim,5)),"saida","Combustível","Diesel do caminhão",900+r(5)*100);L(d(m,Math.min(lim,9)),"saida","Insumos de corte","Óleo, corrente e lima",250+r(4)*50);
L(d(m,Math.min(lim,12)),"saida","Manutenção","Manutenção de motosserra",180+r(4)*60);if(m%3===1)L(d(m,Math.min(lim,15)),"saida","Impostos e tarifas","Taxas do período",220);
L(d(m,lim),"saida","Retirada do dono","Retirada",2500)}
for(let dia=Math.max(1,hoje.getDate()-9);dia<hoje.getDate();dia++)for(const p of prestadores.slice(0,4))ponto.push({id:id++,pessoa:p.nome,data:d(mAt,dia),entrada:"07:0"+r(9),saida:"16:"+(10+r(40))});
return{exemplo:true,clientes,prestadores,carradas,lanc,ponto,
config:{saldoInicial:8000,equipamentos:[{id:id++,nome:"Caminhão",valor:90000,vida:120,desde:d(0,1)},{id:id++,nome:"Motosserras",valor:9000,vida:36,desde:d(0,1)}],
metas:{faturamento:30000,m3:100},fixos:[{id:id++,descricao:"Seguro do caminhão",valor:320,dia:10},{id:id++,descricao:"Telefone e internet",valor:120,dia:15}]}};}
