const APP_V=15;
// elemento que não existe (index.html desatualizado) não derruba o app: vira um elemento solto
const NULO=Object.assign(document.createElement('dialog'),{showModal(){}});
const $=id=>document.getElementById(id)||NULO, KEY='meu-ponto';
// renova os arquivos guardados pelo app (não apaga registros nem ajustes)
async function atualizarApp(){try{const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()));const ks=await caches.keys();await Promise.all(ks.filter(k=>k.startsWith('ponto-')).map(k=>caches.delete(k)))}catch(e){}location.reload()}
function mostraErro(msg){
  let b=document.getElementById('erroBar');
  if(!b){
    b=document.createElement('div');b.id='erroBar';b.setAttribute('role','alert');
    b.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:99;background:#fff;color:#1c1b22;border:2px solid #c2255c;border-radius:12px;padding:10px;font:14px system-ui,sans-serif;box-shadow:0 4px 16px #0006';
    const t=document.createElement('div');t.id='erroTxt';
    const r=document.createElement('button');r.textContent='Atualizar app (não apaga seus dados)';r.style.cssText='margin:8px 8px 0 0;padding:8px 12px;border-radius:10px;border:0;background:#6c3bff;color:#fff;font:inherit';r.onclick=atualizarApp;
    const f=document.createElement('button');f.textContent='Fechar';f.style.cssText='margin-top:8px;padding:8px 12px;border-radius:10px;border:1px solid #888;background:#fff;color:#1c1b22;font:inherit';f.onclick=()=>b.remove();
    b.append(t,r,f);(document.body||document.documentElement).append(b);
  }
  document.getElementById('erroTxt').textContent=msg;
}
addEventListener('error',e=>mostraErro('Erro ao carregar o app: '+e.message));
if(document.documentElement.dataset.v!==String(APP_V))mostraErro('Atualização incompleta: o arquivo index.html está desatualizado. Envie ao GitHub todos os arquivos do ZIP (index.html inclusive) e abra o app de novo.');
const seguro=f=>{try{f()}catch(e){mostraErro('Erro: '+e.message)}};
// confere se o sw.js publicado é desta versão (um sw.js antigo no GitHub desliga as proteções de atualização)
fetch('sw.js',{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{const m=/const V='ponto-v(\d+)'/.exec(t);if(m&&m[1]!==String(APP_V))mostraErro(`O arquivo sw.js publicado é da versão ${m[1]}, mas o app é da versão ${APP_V}. Envie ao GitHub o sw.js do ZIP, substituindo o antigo, e abra o app de novo.`)}).catch(()=>{});
let data={cfg:{nome:'',job:1},jobs:[{id:1,nome:'Emprego 1',dia:'',noite:'',pay:{}}],recs:[],pays:[],fech:[]}, salva=true;
// dados antigos (um único emprego) viram o "Emprego 1"
function migra(d){
  d.recs=Array.isArray(d.recs)?d.recs:[];d.pays=Array.isArray(d.pays)?d.pays:[];d.fech=Array.isArray(d.fech)?d.fech:[];
  if(!Array.isArray(d.jobs)||!d.jobs.length){const c=d.cfg||{};d.jobs=[{id:1,nome:'Emprego 1',dia:c.dia||'',noite:c.noite||'',pay:c.pay||{}}];d.cfg={nome:c.nome||'',job:1}}
  d.cfg=d.cfg||{};
  if(!d.jobs.some(j=>j.id===d.cfg.job))d.cfg.job=d.jobs[0].id;
  d.recs.forEach(r=>{if(!d.jobs.some(j=>j.id===r.job))r.job=d.jobs[0].id});
  return d;
}
try{data=migra(JSON.parse(localStorage.getItem(KEY))||data)}catch(e){salva=false}
const job=()=>data.jobs.find(j=>j.id===data.cfg.job)||data.jobs[0];
// o "mês" de cada emprego é um período que termina no dia de fechamento (0 = último dia do mês); o nome do período é o mês em que ele termina
const ultimoDia=(a,m)=>new Date(a,m+1,0).getDate();
const chaveAM=(a,m)=>{const d=new Date(a,m,1);return `${d.getFullYear()}-${p2(d.getMonth()+1)}`};
function periodoDe(j,a,m){
  const D=j.fecha||0, fd=(y,mm)=>D?Math.min(D,ultimoDia(y,mm)):ultimoDia(y,mm);
  const f=new Date(a,m,fd(a,m),23,59,59,999), pm=new Date(a,m-1,1), fa=new Date(pm.getFullYear(),pm.getMonth(),fd(pm.getFullYear(),pm.getMonth()));
  const ini=new Date(fa.getFullYear(),fa.getMonth(),fa.getDate()+1);
  return{ini:ini.getTime(),fim:f.getTime(),key:chaveAM(a,m),dias:Math.round((f.getTime()-ini.getTime())/864e5)};
}
function chaveDe(j,ts){const d=new Date(ts), D=j.fecha||0;let m=d.getMonth();if(D&&d.getDate()>Math.min(D,ultimoDia(d.getFullYear(),m)))m++;return chaveAM(d.getFullYear(),m)}
const refDe=(j,ts)=>{const k=chaveDe(j,ts);return new Date(+k.slice(0,4),+k.slice(5)-1,1)};
const jobDe=r=>data.jobs.find(j=>j.id===r.job)||data.jobs[0];
const fechadoDe=(j,k)=>data.fech.find(f=>f.job===j.id&&f.key===k);
const payPeriodo=(j,k)=>({...PAYDEF,...((fechadoDe(j,k)||{}).pay||j.pay||{})});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));salva=true}catch(e){salva=false;$('status').textContent='Atenção: não consegui salvar neste aparelho.'}};
const p2=n=>String(n).padStart(2,'0');
const local=t=>{const d=new Date(t);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`};
const hora=t=>local(t).slice(11), dur=m=>`${Math.floor(m/60)}h${p2(m%60)}`;
const agora=()=>Math.floor(Date.now()/60000)*60000;
const RX=/^([01]?\d|2[0-3]):[0-5]\d-([01]?\d|2[0-3]):[0-5]\d$/;
const faixas=s=>s.split(',').map(x=>x.replace(/\s/g,'')).filter(Boolean);
const validas=s=>faixas(s).every(x=>RX.test(x));
// minutos trabalhados = período menos a união dos intervalos que caem dentro dele
// partes trabalhadas: o período menos os intervalos (em milissegundos)
function cortes(r,fim){
  const c=[], d=new Date(r.in);d.setHours(0,0,0,0);d.setDate(d.getDate()-1);
  for(;d.getTime()<=fim;d.setDate(d.getDate()+1))for(const f of faixas(r.br||'')){
    const[a,b]=f.split('-').map(h=>{const[H,M]=h.split(':').map(Number),x=new Date(d);x.setHours(H,M,0,0);return x.getTime()});
    let z=b;if(b<a){const x=new Date(b);x.setDate(x.getDate()+1);z=x.getTime()}
    const i=Math.max(a,r.in), j=Math.min(z,fim);if(j>i)c.push([i,j]);
  }
  return c.sort((x,y)=>x[0]-y[0]);
}
function trechos(r,fim=r.out){
  const out=[];let ate=r.in;
  for(const[i,j]of cortes(r,fim)){if(j<=ate)continue;if(i>ate)out.push([ate,i]);ate=Math.max(ate,j)}
  if(ate<fim)out.push([ate,fim]);
  return out;
}
const soma=T=>Math.round(T.reduce((s,[a,b])=>s+b-a,0)/60000);
function minutos(r,fim=r.out){return Math.max(0,soma(trechos(r,fim)))}

// campos de intervalo: uma linha com início e fim; sempre há pelo menos uma linha
function campo(listId,addId,valor){
  const L=$(listId);
  const linha=(a='',b='')=>{
    const d=document.createElement('div');d.className='row iv';
    const mk=(v,nome)=>{const i=document.createElement('input');i.type='time';i.value=v;i.setAttribute('aria-label',nome);return i};
    const i=mk(a,'Início do intervalo'), f=mk(b,'Fim do intervalo'), x=document.createElement('button');
    x.type='button';x.className='s';x.textContent='✕';x.setAttribute('aria-label','Remover intervalo');
    x.onclick=()=>{if(L.children.length>1)d.remove();else i.value=f.value=''};
    d.append(i,f,x);L.append(d);
  };
  L.replaceChildren();faixas(valor||'').forEach(s=>linha(...s.split('-')));
  if(!L.children.length)linha();
  $(addId).onclick=()=>linha();
}
// devolve "12:00-13:00, 15:00-15:10", ou null se houver linha incompleta ou com início igual ao fim
function ler(listId){
  const out=[];
  for(const d of $(listId).children){
    const[a,b]=[...d.querySelectorAll('input')].map(i=>i.value);
    if(!a&&!b)continue;if(!a||!b||a===b)return null;out.push(`${a}-${b}`);
  }
  return out.join(', ');
}
// valores e adicionais (estimativa; as configurações valem para todos os meses)
const PAYDEF={cur:'JPY',rate:0,otPct:0,otAfter:8,satPct:0,sunPct:0,bonusH:0,bonusM:0,nightPct:0,nightFrom:'22:00',nightTo:'05:00',regra:'soma'};
const pay=()=>payPeriodo(job(),chaveAM(ref.getFullYear(),ref.getMonth()));
const periodoAtual=()=>periodoDe(job(),ref.getFullYear(),ref.getMonth());
const moeda=(v,cur=pay().cur)=>{const d=cur==='BRL'?2:0;return (cur==='BRL'?'R$ ':'¥')+v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})};
const ativo=P=>P.rate>0||P.bonusH>0||P.bonusM>0;
// minutos dentro do período noturno (só horas trabalhadas, sem os intervalos)
function noturnoEm(T,r,P=pay()){
  if(!(P.nightPct>0)||!T.length)return 0;
  const[fh,fm]=P.nightFrom.split(':').map(Number),[th,tm]=P.nightTo.split(':').map(Number), fim=T[T.length-1][1];
  let tot=0;const d=new Date(r.in);d.setHours(0,0,0,0);d.setDate(d.getDate()-1);
  for(;d.getTime()<=fim;d.setDate(d.getDate()+1)){
    const a=new Date(d).setHours(fh,fm,0,0);let b=new Date(d).setHours(th,tm,0,0);
    if(b<=a){const x=new Date(d);x.setDate(x.getDate()+1);x.setHours(th,tm,0,0);b=x.getTime()}
    for(const[i,j]of T){const s=Math.max(i,a),e=Math.min(j,b);if(e>s)tot+=e-s}
  }
  return Math.round(tot/60000);
}
// separa o trabalhado em normal e extra (as horas depois do limite diário são as últimas do turno)
function partes(r,P=pay()){
  const lim=Math.round(P.otAfter*60)*60000, nor=[], ext=[];let acc=0;
  for(const[i,j]of trechos(r)){
    const falta=lim-acc;
    if(falta<=0)ext.push([i,j]);else if(j-i<=falta)nor.push([i,j]);else{nor.push([i,i+falta]);ext.push([i+falta,j])}
    acc+=j-i;
  }
  return{nor,ext};
}
function ganho(r,P=pay()){
  const dow=new Date(r.in).getDay(), dia=dow===6?P.satPct:dow===0?P.sunPct:0, {nor,ext}=partes(r,P);
  const mn=soma(nor), mx=soma(ext), m=mn+mx, nN=noturnoEm(nor,r,P), nE=noturnoEm(ext,r,P), k=P.rate/60;
  const parts={base:k*m,ot:0,fds:0,noite:0,bh:P.bonusH*m/60};
  // quatro grupos de minutos: (normal ou extra) x (fora ou dentro do período noturno)
  for(const[min,ex,nt]of[[mn-nN,false,false],[nN,false,true],[mx-nE,true,false],[nE,true,true]]){
    if(min<=0)continue;
    let src=[['fds',dia]];if(ex)src.push(['ot',P.otPct]);if(nt)src.push(['noite',P.nightPct]);
    src=src.filter(s=>s[1]>0);
    if(P.regra==='maior'&&src.length>1)src=[src.reduce((a,b)=>b[1]>a[1]?b:a)]; // só o maior percentual
    for(const[nome,p]of src)parts[nome]+=k*min*p/100;
  }
  const valor=parts.base+parts.ot+parts.fds+parts.noite+parts.bh;
  return{valor,extra:mx,noturno:nN+nE,m,dow,parts};
}
function estimativa(fechados){
  const P=pay(), box=$('estBox');
  if(!box)return;
  if(!ativo(P)||!fechados.length){box.hidden=true;return}
  let v=P.bonusM,ex=0,sa=0,su=0,no=0;
  for(const r of fechados){const g=ganho(r);v+=g.valor;ex+=g.extra;no+=g.noturno;if(g.dow===6)sa+=g.m;if(g.dow===0)su+=g.m}
  const det=[];
  if(P.otPct>0)det.push(`Extras ${dur(ex)}`);if(P.nightPct>0)det.push(`Noturno ${dur(no)}`);if(P.satPct>0)det.push(`Sáb ${dur(sa)}`);if(P.sunPct>0)det.push(`Dom ${dur(su)}`);if(P.bonusM>0)det.push(`Bônus mensal ${moeda(P.bonusM)}`);
  $('est').textContent=moeda(v);$('estDet').textContent=det.join(' · ');box.hidden=false;
}
let ref=refDe(job(),Date.now());
const aberto=()=>data.recs.find(r=>!r.out);
const doMes=()=>{const P=periodoAtual();return data.recs.filter(r=>r.job===job().id&&r.in>=P.ini&&r.in<=P.fim).sort((a,b)=>b.in-a.in)};
const dataCurta=t=>new Date(t).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'});
// saudação pelo relógio do celular: 5h–11h59 bom dia, 12h–17h59 boa tarde, o resto boa noite
function saudacao(){
  const g=$('greet'), t=$('title');if(!g||!t)return;
  const h=new Date().getHours(), s=h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite', n=(data.cfg.nome||'').trim();
  g.textContent=n?s+',':s;t.textContent=n||'Meu Ponto';
}
function chipsEmprego(){
  const box=$('jobs');if(!box)return;
  box.hidden=data.jobs.length<2;
  box.replaceChildren(...data.jobs.map(j=>{const b=document.createElement('button');b.className='s';b.textContent=j.nome;b.setAttribute('aria-pressed',j.id===data.cfg.job);
    b.onclick=()=>{data.cfg.job=j.id;save();if($('pdfPrev'))$('pdfPrev').hidden=true;render()};return b}));
}
function render(){
  seguro(saudacao);seguro(chipsEmprego);
  const a=aberto(), mj=data.jobs.length>1, nomeJob=r=>data.jobs.find(j=>j.id===r.job)?.nome||'';
  seguro(()=>alertaJornada(a,mj&&a?nomeJob(a):''));
  $('punch').textContent=a?'Registrar saída'+(mj&&a.job!==job().id?` · ${nomeJob(a)}`:''):'Registrar entrada';$('punch').className=a?'out':'';$('shiftBox').hidden=!!a;
  if(salva)$('status').textContent=a?`Entrada: ${dataCurta(a.in)} às ${hora(a.in)}${mj?` (${nomeJob(a)})`:''}. Trabalhado: ${dur(minutos(a,Math.max(a.in,agora())))}`:'Nenhum ponto em andamento.';
  const L=doMes(), fechados=L.filter(r=>r.out);
  $('month').textContent=ref.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  seguro(()=>{const p=periodoAtual();$('perTxt').textContent=`Período: ${dataBR(new Date(p.ini))} a ${dataBR(new Date(p.fim))}`;$('perTxt').hidden=!job().fecha});
  $('total').textContent=dur(fechados.reduce((s,r)=>s+minutos(r),0));
  $('days').textContent=new Set(fechados.map(r=>local(r.in).slice(0,10))).size;
  seguro(()=>estimativa(fechados));seguro(()=>painelFechamento(fechados));seguro(()=>metaMes(fechados));
  $('list').replaceChildren(...L.map(r=>{
    const b=document.createElement('button');b.className='item';
    const e=document.createElement('span'), s=document.createElement('small'), t=document.createElement('b');
    e.textContent=dataCurta(r.in);s.textContent=`${r.turno==='noite'?'Noite':'Dia'}: ${hora(r.in)} às ${r.out?hora(r.out):'…'}${r.note?' · '+r.note:''}`;e.append(s);
    t.textContent=r.out?dur(minutos(r)):'em andamento';
    const d=document.createElement('span');d.className='r';d.append(t);
    if(r.out&&ativo(pay())){const v=document.createElement('small');v.textContent=moeda(ganho(r).valor);d.append(v)}
    b.append(e,d);b.onclick=()=>editar(r);return b}));
  if(!L.length)$('list').textContent='Nenhum registro neste mês.';
}
function tick(){$('clock').textContent=new Date().toLocaleTimeString('pt-BR')}
$('punch').onclick=()=>{
  const a=aberto(), t=agora();
  if(a){if(t-a.in>864e5){alert('Este ponto passou de 24 horas. Informe a saída correta.');return editar(a)}
    if(!confirm(`Registrar saída às ${hora(t)}?`))return;a.out=Math.max(t,a.in)}
  else{if(fechadoDe(job(),chaveDe(job(),t))){alert('O período atual está fechado. Reabra o fechamento para registrar o ponto.');return}
    const turno=$('shift').value;data.recs.push({id:Date.now(),in:t,out:null,turno,br:job()[turno],note:'',job:job().id})}
  ref=refDe(a?jobDe(a):job(),a?a.in:t);save();render();
};
let atual=null;
function editar(r){
  if(r&&fechadoDe(jobDe(r),chaveDe(jobDe(r),r.in)))return alert('Este período está fechado. Reabra o fechamento para alterar este registro.');
  atual=r;$('rShift').value=r?.turno||$('shift').value;$('rIn').value=r?local(r.in):'';$('rOut').value=r?.out?local(r.out):'';
  campo('rBrList','rBrAdd',r?r.br:job()[$('rShift').value]);$('rNote').value=r?.note||'';$('rMsg').textContent='';$('rDel').hidden=!r;$('dRec').showModal();
}
$('rShift').onchange=()=>campo('rBrList','rBrAdd',job()[$('rShift').value]);
$('rSave').onclick=()=>{
  const i=new Date($('rIn').value).getTime(), o=$('rOut').value?new Date($('rOut').value).getTime():null, erro=t=>$('rMsg').textContent=t;
  if(!i)return erro('Informe a entrada.');
  const jr=atual?jobDe(atual):job();if(fechadoDe(jr,chaveDe(jr,i)))return erro('Este período está fechado. Reabra o fechamento para incluir ou mudar registros nele.');
  if(o!==null&&(o<=i||o-i>864e5))return erro('A saída deve ser depois da entrada, em até 24 horas. No turno da noite, confira a data.');
  if(o===null&&(i>Date.now()||data.recs.some(r=>!r.out&&r!==atual)))return erro('Informe a saída. Só pode haver um ponto em andamento, sem entrada no futuro.');
  if(data.recs.some(r=>r!==atual&&i<(r.out??Date.now())&&(o??Date.now())>r.in))return erro('Este horário se sobrepõe a outro registro.');
  const br=ler('rBrList');if(br===null)return erro('Preencha o início e o fim de cada intervalo, com horários diferentes.');
  const novo={in:i,out:o,turno:$('rShift').value,br,note:$('rNote').value.trim()};
  atual?Object.assign(atual,novo):data.recs.push({id:Date.now(),job:job().id,...novo});
  ref=refDe(jr,i);save();$('dRec').close();render();
};
$('rDel').onclick=()=>{if(!confirm('Excluir este registro? Não dá para desfazer.'))return;data.recs=data.recs.filter(r=>r!==atual);save();$('dRec').close();render()};
$('rCancel').onclick=()=>$('dRec').close();$('add').onclick=()=>editar(null);
$('prev').onclick=()=>{ref.setMonth(ref.getMonth()-1);render()};$('next').onclick=()=>{ref.setMonth(ref.getMonth()+1);render()};
const sfx=()=>data.jobs.length>1?'_'+job().nome.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,''):'';
function baixar(nome,texto,tipo){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texto],{type:tipo}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('csv').onclick=()=>{
  const L=doMes().filter(r=>r.out).reverse();if(!L.length)return alert('Não há registros concluídos neste mês.');
  const q=v=>`"${String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`;
  const linhas=[['Data','Turno','Entrada','Saída','Intervalos','Horas trabalhadas','Observação'],...L.map(r=>[local(r.in).slice(0,10),r.turno,hora(r.in),hora(r.out),r.br,`${Math.floor(minutos(r)/60)}:${p2(minutos(r)%60)}`,r.note])];
  baixar(`ponto_${local(ref).slice(0,7)}${sfx()}.csv`,'\ufeff'+linhas.map(l=>l.map(q).join(',')).join('\r\n'),'text/csv');
};
function abreAjustes(){
  const J=job();$('cNome').value=data.cfg.nome||'';$('cJobNome').value=J.nome;$('jobLeg').textContent='Emprego: '+J.nome;$('jobDel').hidden=data.jobs.length<2;
  campo('cDiaList','cDiaAdd',J.dia);campo('cNoiteList','cNoiteAdd',J.noite);
  const P=payJ(J);$('pCur').value=P.cur;$('pRate').value=P.rate||'';$('pOt').value=P.otPct||'';$('pOtAfter').value=P.otAfter;$('pSat').value=P.satPct||'';$('pSun').value=P.sunPct||'';$('pBh').value=P.bonusH||'';$('pBm').value=P.bonusM||'';$('pNight').value=P.nightPct||'';$('pNF').value=P.nightFrom;$('pNT').value=P.nightTo;$('pRegra').value=P.regra;
  $('cFecha').value=String(J.fecha||0);textoFecha();$('mTipo').value=(J.meta||{}).tipo||'none';$('mValor').value=(J.meta||{}).valor||'';$('mLimite').value=(J.meta||{}).limiteH||'';
  $('cAlerta').value=data.cfg.alertaH??12;$('aTema').value=data.cfg.tema||'auto';$('aFonte').value=String(data.cfg.fonte||100);desenhaCores();
  $('cMsg').textContent='';if(!$('dCfg').open)$('dCfg').showModal();
}
$('bCfg').onclick=abreAjustes;
$('cCancel').onclick=()=>$('dCfg').close();
// valida o formulário e grava no emprego atual; devolve true se salvou
function salvaAjustes(){
  const msg=t=>{$('cMsg').textContent=t;return false};
  const d=ler('cDiaList'), n=ler('cNoiteList');if(d===null||n===null)return msg('Preencha o início e o fim de cada intervalo, com horários diferentes.');
  const num=id=>{const v=$(id).value.trim();if(v==='')return 0;const x=Number(v);return Number.isFinite(x)&&x>=0?x:NaN};
  const np={cur:$('pCur').value,rate:num('pRate'),otPct:num('pOt'),otAfter:$('pOtAfter').value.trim()===''?8:num('pOtAfter'),satPct:num('pSat'),sunPct:num('pSun'),bonusH:num('pBh'),bonusM:num('pBm'),nightPct:num('pNight'),nightFrom:$('pNF').value||'22:00',nightTo:$('pNT').value||'05:00',regra:$('pRegra').value==='maior'?'maior':'soma'};
  if(Object.values(np).some(v=>typeof v==='number'&&Number.isNaN(v)))return msg('Use apenas números iguais ou maiores que zero.');
  if(np.otAfter<0.5||np.otAfter>24||[np.otPct,np.satPct,np.sunPct,np.nightPct].some(v=>v>500))return msg('Confira: a hora extra vale a partir de 0,5 a 24 horas por dia, e os adicionais vão até 500%.');
  if(np.nightPct>0&&np.nightFrom===np.nightTo)return msg('O início e o fim do período noturno devem ser diferentes.');
  const nomeJob=$('cJobNome').value.trim().replace(/\s+/g,' ')||job().nome;
  if(data.jobs.some(j=>j.id!==job().id&&j.nome.toLowerCase()===nomeJob.toLowerCase()))return msg('Já existe um emprego com esse nome.');
  const al=$('cAlerta').value.trim()===''?12:Number($('cAlerta').value);
  if(!Number.isFinite(al)||al<0||al>24)return msg('O aviso de ponto aberto aceita de 0 a 24 horas (0 desliga).');
  const fecha=Number($('cFecha').value)||0, mt=$('mTipo').value, mv=$('mValor').value.trim()===''?0:Number($('mValor').value), ml=$('mLimite').value.trim()===''?0:Number($('mLimite').value);
  if(![mv,ml].every(v=>Number.isFinite(v)&&v>=0))return msg('A meta e o limite aceitam apenas números iguais ou maiores que zero.');
  if(mt!=='none'&&mv<=0)return msg('Informe o valor da meta ou escolha "Sem meta".');
  if(ml>744)return msg('O limite de horas do mês não pode passar de 744 horas.');
  if(fecha!==(job().fecha||0)&&data.fech.some(f=>f.job===job().id))return msg('Para mudar o dia de fechamento, reabra antes os períodos fechados deste emprego.');
  const mudouFecha=fecha!==(job().fecha||0);
  Object.assign(job(),{nome:nomeJob,dia:d,noite:n,pay:np,fecha,meta:{tipo:mt,valor:mv,limiteH:ml}});if(mudouFecha)ref=refDe(job(),Date.now());
  data.cfg.nome=$('cNome').value.trim().replace(/\s+/g,' ');
  data.cfg.alertaH=al;save();render();return true;
}
$('cSave').onclick=()=>{if(salvaAjustes())$('dCfg').close()};
$('jobAdd').onclick=()=>{
  if(!salvaAjustes())return;
  let k=data.jobs.length+1;while(data.jobs.some(j=>j.nome===`Emprego ${k}`))k++;
  const id=Math.max(...data.jobs.map(j=>j.id))+1;
  data.jobs.push({id,nome:`Emprego ${k}`,dia:'',noite:'',pay:{}});data.cfg.job=id;save();render();abreAjustes();
};
$('jobDel').onclick=()=>{
  const J=job();if(data.jobs.length<2)return;
  const n=data.recs.filter(r=>r.job===J.id).length;
  if(!confirm(`Excluir o emprego "${J.nome}", os ${n} registro(s), os pagamentos e os fechamentos dele? Não dá para desfazer.`))return;
  data.recs=data.recs.filter(r=>r.job!==J.id);data.pays=data.pays.filter(p=>p.job!==J.id);data.fech=data.fech.filter(f=>f.job!==J.id);data.jobs=data.jobs.filter(j=>j.id!==J.id);data.cfg.job=data.jobs[0].id;
  save();$('dCfg').close();render();
};
$('bkSave').onclick=()=>baixar(`ponto-backup_${local(Date.now()).slice(0,10)}.json`,JSON.stringify(data),'application/json');
$('bkLoad').onclick=()=>$('bkFile').click();
$('bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const d=JSON.parse(await f.text());
    if(!d.cfg||!Array.isArray(d.recs)||!d.recs.every(r=>Number.isFinite(r.in)&&(r.out===null||Number.isFinite(r.out))&&validas(r.br||'')))throw 0;
    if(d.jobs!==undefined&&!(Array.isArray(d.jobs)&&d.jobs.length&&d.jobs.every(j=>j&&Number.isFinite(j.id)&&typeof j.nome==='string'&&validas(j.dia||'')&&validas(j.noite||''))))throw 0;
    if(d.pays!==undefined&&!(Array.isArray(d.pays)&&d.pays.every(p=>p&&Number.isFinite(p.id)&&Number.isFinite(p.job)&&/^\d{4}-\d{2}$/.test(p.mes)&&Number.isFinite(p.liq)&&p.liq>=0)))throw 0;
    if(d.fech!==undefined&&!(Array.isArray(d.fech)&&d.fech.every(f=>f&&Number.isFinite(f.id)&&Number.isFinite(f.job)&&/^\d{4}-\d{2}$/.test(f.key)&&Number.isFinite(f.em)&&f.pay&&typeof f.pay==='object'&&f.tot&&Number.isFinite(f.tot.min))))throw 0;
    if(!confirm('Substituir todos os registros atuais pelos do backup?'))return;data=migra(d);save();$('dCfg').close();render()}catch(err){alert('Arquivo de backup inválido.')}};
$('shift').value=new Date().getHours()>=5&&new Date().getHours()<17?'dia':'noite';
// ===== PDF do mês: calendário com horários, totais, valores previstos e observações =====
const DIAS_SEM=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const FONTE='system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const PW=2480, PH=3508, PM=120;
const pc=n=>String(n).replace('.',',');
const novaPagina=()=>{const c=document.createElement('canvas');c.width=PW;c.height=PH;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,PW,PH);return{c,x}};
function T(x,s,px,py,tam,peso,cor,al,maxW){
  x.font=`${peso} ${tam}px ${FONTE}`;x.fillStyle=cor;x.textAlign=al||'left';
  if(maxW)while(s.length>1&&x.measureText(s).width>maxW)s=s.slice(0,-2)+'…';
  x.fillText(s,px,py);
}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function quebra(x,s,max){const L=[];let l='';for(const p of s.split(/\s+/)){const t=l?l+' '+p:p;if(x.measureText(t).width>max&&l){L.push(l);l=p}else l=t}if(l)L.push(l);return L}
function cartao(x,px,py,w,h,rot,val,sub,forte){
  x.fillStyle=forte?ACENTO():ACENTO()+'1f';rr(x,px,py,w,h,24);x.fill();
  T(x,rot,px+24,py+46,28,'500',forte?'#ffffffd9':'#6b6880','left',w-48);
  let tam=forte?72:60;x.font=`700 ${tam}px ${FONTE}`;
  while(tam>28&&x.measureText(val).width>w-48){tam-=4;x.font=`700 ${tam}px ${FONTE}`}
  T(x,val,px+24,py+118,tam,'700',forte?'#fff':'#1c1b22');
  if(sub)T(x,sub,px+24,py+160,24,'400',forte?'#ffffffd9':'#6b6880','left',w-48);
}
async function montaPdf(jpgs){
  const enc=new TextEncoder(), parts=[], offs=[];let len=0;
  const add=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);len+=b.length};
  const obj=(n,...v)=>{offs[n]=len;add(n+' 0 obj\n');v.forEach(add);add('\nendobj\n')};
  add('%PDF-1.4\n');
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');
  obj(2,`<</Type/Pages/Kids[${jpgs.map((p,i)=>(3+i*3)+' 0 R').join(' ')}]/Count ${jpgs.length}>>`);
  for(let i=0;i<jpgs.length;i++){
    const p=jpgs[i], n=3+i*3, jpg=new Uint8Array(await p.blob.arrayBuffer()), draw='q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n+1} 0 R>>>>/Contents ${n+2} 0 R>>`);
    obj(n+1,`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`,jpg,'\nendstream');
    obj(n+2,`<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  }
  const start=len, total=offs.length;
  add(`xref\n0 ${total}\n0000000000 65535 f \n`+offs.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
}
async function gerarPdfMes(){
  const P=pay(), L=doMes().slice().sort((a,b)=>a.in-b.in), fechados=L.filter(r=>r.out), vals=ativo(P)&&fechados.length>0;
  if(!L.length){alert('Não há registros neste mês.');return}
  const ano=ref.getFullYear(), mes=ref.getMonth(), per=periodoAtual(), ini=new Date(per.ini), nDias=per.dias, prim=ini.getDay(), linhas=Math.ceil((prim+nDias)/7), fch=fechadoDe(job(),per.key);
  // totais do mês, com as mesmas contas da tela
  let totMin=0,ex=0,sa=0,su=0,no=0,total=P.bonusM,cb=0,cot=0,csa=0,csu=0,cno=0,cbh=0;
  const dias=new Set(), G=new Map();
  for(const r of fechados){
    const g=ganho(r);G.set(r,g);totMin+=g.m;ex+=g.extra;no+=g.noturno;dias.add(local(r.in).slice(0,10));
    total+=g.valor;cb+=g.parts.base;cot+=g.parts.ot;cno+=g.parts.noite;cbh+=g.parts.bh;
    if(g.dow===6){sa+=g.m;csa+=g.parts.fds}if(g.dow===0){su+=g.m;csu+=g.parts.fds}
  }
  const paginas=[novaPagina()];let x=paginas[0].x, y=PM;
  const garante=h=>{if(y+h>PH-PM-70){const p=novaPagina();paginas.push(p);x=p.x;y=PM}};
  // cabeçalho
  const mesNome=ref.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  T(x,'Cartão de ponto',PM,y+70,84,'700','#1c1b22');
  T(x,mesNome.charAt(0).toUpperCase()+mesNome.slice(1)+(data.jobs.length>1?' · '+job().nome:''),PM,y+140,52,'600',ACENTO());
  T(x,'Gerado em '+new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}),PW-PM,y+60,28,'400','#6b6880','right');
  T(x,`Período ${dataBR(new Date(per.ini))} a ${dataBR(new Date(per.fim))}`+(fch?` · fechado em ${dataBR(new Date(fch.em))}`:''),PW-PM,y+110,28,'400','#6b6880','right');
  y+=190;
  // cards em grade de 6 colunas
  const grade=itens=>{
    const gap=20, c6=(PW-2*PM-gap*5)/6, h=190;let col=0;
    for(const it of itens){const sp=it.span||1;if(col+sp>6){col=0;y+=h+gap}
      cartao(x,PM+col*(c6+gap),y,c6*sp+gap*(sp-1),h,it.r,it.v,it.s,it.forte);col+=sp}
    y+=h+20;
  };
  grade([{r:'Horas trabalhadas',v:dur(totMin),s:`${fechados.length} registro(s)`},{r:'Dias trabalhados',v:String(dias.size)},
    {r:'Horas extras',v:dur(ex),s:`acima de ${pc(P.otAfter)}h por dia`},{r:'Sábados',v:dur(sa)},{r:'Domingos',v:dur(su)},
    ...(P.nightPct>0?[{r:'Horas noturnas',v:dur(no),s:`${P.nightFrom} às ${P.nightTo}`}]:[])]);
  if(vals){
    const it=[{r:'Previsto (bruto)',v:moeda(total),s:'antes dos descontos',span:2,forte:true}];
    if(P.rate>0)it.push({r:'Horas trabalhadas',v:moeda(cb),s:`${dur(totMin)} x valor da hora`});
    if(P.otPct>0)it.push({r:'Adicional hora extra',v:moeda(cot),s:`+${pc(P.otPct)}% · ${dur(ex)}`});
    if(P.satPct>0)it.push({r:'Adicional sábado',v:moeda(csa),s:`+${pc(P.satPct)}% · ${dur(sa)}`});
    if(P.sunPct>0)it.push({r:'Adicional domingo',v:moeda(csu),s:`+${pc(P.sunPct)}% · ${dur(su)}`});
    if(P.nightPct>0)it.push({r:'Adicional noturno',v:moeda(cno),s:`+${pc(P.nightPct)}% · ${dur(no)}`});
    if(P.bonusH>0)it.push({r:'Bônus por hora',v:moeda(cbh),s:`${moeda(P.bonusH)} por hora`});
    if(P.bonusM>0)it.push({r:'Bônus mensal',v:moeda(P.bonusM)});
    grade(it);
    const par=[];
    if(P.rate>0)par.push(`valor da hora ${moeda(P.rate)}`);
    if(P.otPct>0)par.push(`extra +${pc(P.otPct)}% após ${pc(P.otAfter)}h/dia`);
    if(P.satPct>0)par.push(`sábado +${pc(P.satPct)}%`);if(P.sunPct>0)par.push(`domingo +${pc(P.sunPct)}%`);
    if(P.nightPct>0)par.push(`noturno +${pc(P.nightPct)}% (${P.nightFrom}–${P.nightTo})`);
    if([P.otPct,P.satPct,P.sunPct,P.nightPct].filter(v=>v>0).length>1)par.push(P.regra==='maior'?'se coincidirem, vale o maior %':'se coincidirem, os % se somam');
    if(par.length){T(x,'Parâmetros: '+par.join(' · '),PM,y+14,26,'400','#6b6880','left',PW-2*PM);y+=54}
  }
  y+=10;
  // calendário
  const cw=(PW-2*PM)/7, ch=300;
  for(let i=0;i<7;i++){x.fillStyle=i===0?'#ffd9e2':i===6?'#d9e8ff':'#ece9f7';x.fillRect(PM+i*cw,y,cw,56);T(x,DIAS_SEM[i],PM+i*cw+cw/2,y+40,32,'700','#1c1b22','center')}
  y+=56;const topo=y;
  const porDia={};L.forEach(r=>{const dd=new Date(r.in),k=Math.round((new Date(dd.getFullYear(),dd.getMonth(),dd.getDate()).getTime()-per.ini)/864e5);(porDia[k]??=[]).push(r)});
  for(let idx=0;idx<linhas*7;idx++){
    const col=idx%7, d=idx-prim, cx=PM+col*cw, cy=topo+Math.floor(idx/7)*ch, vazio=d<0||d>=nDias;
    x.fillStyle=vazio?'#f4f4f8':col===0?'#fff0f3':col===6?'#eef4ff':'#fff';x.fillRect(cx,cy,cw,ch);
    x.strokeStyle='#cfcfda';x.lineWidth=2;x.strokeRect(cx,cy,cw,ch);
    if(vazio)continue;
    const dtc=new Date(ini.getFullYear(),ini.getMonth(),ini.getDate()+d);T(x,String(dtc.getDate())+((d===0||dtc.getDate()===1)?' '+dtc.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''):''),cx+14,cy+44,38,'700',col===0?'#c2255c':col===6?'#2f6fdc':'#1c1b22');
    const rs=porDia[d]||[];if(!rs.length)continue;
    const mw=cw-28, dois=rs.length>1;
    T(x,[...new Set(rs.map(r=>r.turno==='noite'?'Noite':'Dia'))].join('/'),cx+cw-14,cy+40,24,'500','#6b6880','right');
    let ty=cy+92;
    for(const r of rs.slice(0,2)){
      const saida=r.out?(local(r.out).slice(0,10)!==local(r.in).slice(0,10)?`${hora(r.out)} (+1)`:hora(r.out)):'…', g=G.get(r);
      T(x,`${hora(r.in)}–${saida}`,cx+14,ty,30,'700','#1c1b22','left',mw);ty+=40;
      if(!g){T(x,'em andamento',cx+14,ty,26,'400','#c2255c','left',mw);ty+=50;continue}
      if(dois){T(x,dur(g.m)+(vals?' · '+moeda(g.valor):''),cx+14,ty,27,'500','#1c1b22','left',mw);ty+=50}
      else{
        T(x,dur(g.m)+(g.extra>0?` · extra ${dur(g.extra)}`:''),cx+14,ty,28,'500','#1c1b22','left',mw);ty+=40;
        if(vals){T(x,moeda(g.valor),cx+14,ty,28,'700',ACENTO(),'left',mw);ty+=40}
      }
    }
    if(rs.length>2)T(x,`+${rs.length-2} registro(s)`,cx+14,cy+ch-48,22,'400','#6b6880','left',mw);
    const nota=rs.map(r=>r.note).find(Boolean);
    if(nota)T(x,'Obs: '+nota,cx+14,cy+ch-18,24,'italic 400','#6b6880','left',mw);
  }
  y=topo+linhas*ch+50;
  // observações completas
  const notas=L.filter(r=>r.note);
  if(notas.length){
    garante(130);T(x,'Observações do mês',PM,y+40,40,'700','#1c1b22');y+=76;
    for(const r of notas){
      const d=new Date(r.in), pre=`${p2(d.getDate())}/${p2(d.getMonth()+1)} (${DIAS_SEM[d.getDay()]}) ${hora(r.in)}–${r.out?hora(r.out):'…'}: `;
      x.font=`400 30px ${FONTE}`;const ls=quebra(x,pre+r.note,PW-2*PM);
      const n0=paginas.length;garante(ls.length*42+12);
      if(paginas.length>n0){T(x,'Observações do mês (continuação)',PM,y+40,40,'700','#1c1b22');y+=76}
      ls.forEach((ln,i)=>T(x,ln,PM,y+34+i*42,30,'400','#1c1b22'));y+=ls.length*42+12;
    }
  }
  paginas.forEach((p,i)=>{
    T(p.x,'Meu Ponto · valores brutos (antes dos descontos) e estimados; confira com o holerite. Sábado e domingo valem pela data de entrada do turno.',PM,PH-60,24,'400','#8a879a','left',PW-2*PM-300);
    T(p.x,`Página ${i+1} de ${paginas.length}`,PW-PM,PH-60,24,'400','#8a879a','right');
  });
  const jpgs=[];for(const p of paginas)jpgs.push({blob:await new Promise(r=>p.c.toBlob(r,'image/jpeg',.92)),w:PW,h:PH});
  baixar(`ponto_${local(ref).slice(0,7)}${sfx()}.pdf`,await montaPdf(jpgs),'application/pdf');
  const t=document.createElement('canvas');t.width=900;t.height=Math.round(900*PH/PW);t.getContext('2d').drawImage(paginas[0].c,0,0,t.width,t.height);
  if($('pdfPrev')){$('pdfPrev').src=t.toDataURL('image/jpeg',.7);$('pdfPrev').hidden=false}
}
if($('pdfBtn'))$('pdfBtn').onclick=async()=>{const b=$('pdfBtn'), tx=b.querySelector('span');b.disabled=true;tx.textContent='Gerando…';
  try{await gerarPdfMes()}catch(e){alert('Não consegui gerar o PDF.')}
  b.disabled=false;tx.textContent='PDF do mês'};
['prev','next'].forEach(i=>$(i).addEventListener('click',()=>{if($('pdfPrev'))$('pdfPrev').hidden=true}));

// ===== Aparência: tema, cor de destaque e tamanho da letra =====
const CORES=[['Roxo','#6c3bff'],['Azul','#2563eb'],['Verde','#15803d'],['Laranja','#c2410c'],['Rosa','#be185d']];
const ACENTO=()=>(getComputedStyle(document.documentElement).getPropertyValue('--ac')||'#6c3bff').trim();
function aplicaTema(){
  const c=data.cfg, r=document.documentElement;
  if(c.tema==='light'||c.tema==='dark')r.dataset.theme=c.tema;else delete r.dataset.theme;
  if(c.cor&&c.cor!=='#6c3bff')r.style.setProperty('--ac',c.cor);else r.style.removeProperty('--ac');
  r.style.fontSize=({115:'115%',130:'130%'})[c.fonte]||'';
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=c.cor||'#6c3bff';
}
function desenhaCores(){
  $('aCores').replaceChildren(...CORES.map(([nome,hex])=>{
    const b=document.createElement('button');b.type='button';b.className='cor';b.style.background=hex;b.setAttribute('aria-label',nome);
    b.setAttribute('aria-pressed',(data.cfg.cor||'#6c3bff')===hex);b.onclick=()=>{data.cfg.cor=hex;save();aplicaTema();desenhaCores()};return b}));
}
$('aTema').onchange=e=>{data.cfg.tema=e.target.value;save();aplicaTema()};
$('aFonte').onchange=e=>{data.cfg.fonte=Number(e.target.value);save();aplicaTema()};
// ===== Alerta de jornada não encerrada (aparece ao abrir o app) =====
let dispensaAte=0;
function alertaJornada(a,nomeEmp){
  const el=$('alerta');if(!el)return;
  const H=data.cfg.alertaH??12, h=a?(Date.now()-a.in)/36e5:0, mostra=!!a&&H>0&&h>=H&&Date.now()>dispensaAte;
  el.hidden=!mostra;if(!mostra)return;
  $('alertaTxt').textContent=`Seu ponto está aberto há ${dur(Math.floor(h*60))}, desde ${dataCurta(a.in)} às ${hora(a.in)}${nomeEmp?` (${nomeEmp})`:''}. Você esqueceu de registrar a saída?`;
}
$('alSair').onclick=()=>$('punch').click();
$('alEd').onclick=()=>{const a=aberto();if(a)editar(a)};
$('alDep').onclick=()=>{dispensaAte=Date.now()+36e5;render()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
// ===== Relatório de horas por período =====
const payJ=j=>({...PAYDEF,...(j.pay||{})});
const dataBR=d=>`${p2(d.getDate())}/${p2(d.getMonth()+1)}/${d.getFullYear()}`;
const mesBR=k=>`${k.slice(5)}/${k.slice(0,4)}`;
function periodoRel(){
  const v=$('rpPer').value, hoje=new Date();hoje.setHours(0,0,0,0);let de,ate;
  if(v==='mes'){de=new Date(ref.getFullYear(),ref.getMonth(),1);ate=new Date(ref.getFullYear(),ref.getMonth()+1,0)}
  else if(v==='ano'){de=new Date(ref.getFullYear(),0,1);ate=new Date(ref.getFullYear(),11,31)}
  else if(v==='custom'){de=new Date($('rpDe').value+'T00:00');ate=new Date($('rpAte').value+'T00:00')}
  else{ate=hoje;de=new Date(hoje);de.setDate(de.getDate()-(Number(v)-1))}
  return[de,ate];
}
function calcRel(){
  const[de,ate]=periodoRel();if(isNaN(de)||isNaN(ate)||ate<de)return null;
  const fim=new Date(ate);fim.setHours(23,59,59,999);
  const blocos=($('rpEsc').value==='todos'?data.jobs:[job()]).map(j=>{
    const P=payJ(j), meses={}, v0=$('rpPer').value, a0=ref.getFullYear(), faixa=v0==='mes'?(q=>[q.ini,q.fim])(periodoDe(j,a0,ref.getMonth())):v0==='ano'?[periodoDe(j,a0,0).ini,periodoDe(j,a0,11).fim]:[de.getTime(),fim.getTime()];
    for(const r of data.recs){
      if(r.job!==j.id||!r.out||r.in<faixa[0]||r.in>faixa[1])continue;
      const k=chaveDe(j,r.in), PP=payPeriodo(j,k), g=ganho(r,PP), m=meses[k]??={k,min:0,dias:new Set(),ex:0,no:0,sa:0,su:0,valor:PP.bonusM};
      m.min+=g.m;m.dias.add(local(r.in).slice(0,10));m.ex+=g.extra;m.no+=g.noturno;m.valor+=g.valor;if(g.dow===6)m.sa+=g.m;if(g.dow===0)m.su+=g.m;
    }
    const rows=Object.values(meses).sort((a,b)=>a.k.localeCompare(b.k)).map(m=>({...m,dias:m.dias.size}));
    const tot=rows.reduce((t,m)=>({min:t.min+m.min,dias:t.dias+m.dias,ex:t.ex+m.ex,no:t.no+m.no,sa:t.sa+m.sa,su:t.su+m.su,valor:t.valor+m.valor}),{min:0,dias:0,ex:0,no:0,sa:0,su:0,valor:0});
    return{j,P,rows,tot,val:ativo(P),faixa};
  });
  return{de,ate,blocos};
}
const colunasRel=b=>[['Mês',m=>mesBR(m.k),1.3],['Horas',m=>dur(m.min),1.2],['Dias',m=>m.dias,.8],['Extras',m=>dur(m.ex),1.1],
  ...(b.P.nightPct>0?[['Noturno',m=>dur(m.no),1.2]]:[]),['Sáb',m=>dur(m.sa),1.1],['Dom',m=>dur(m.su),1.1],...(b.val?[['Bruto',m=>moeda(m.valor,b.P.cur),1.8]]:[])];
function tabelaRel(b){
  const box=document.createElement('div'), cols=colunasRel(b), tb=document.createElement('table');
  const h=document.createElement('b');h.textContent=`${b.j.nome} (${dataBR(new Date(b.faixa[0]))} a ${dataBR(new Date(b.faixa[1]))})`;box.append(h);
  const linha=(vals,tag,cls)=>{const tr=document.createElement('tr');if(cls)tr.className=cls;vals.forEach(v=>{const c=document.createElement(tag);c.textContent=v;tr.append(c)});tb.append(tr)};
  linha(cols.map(c=>c[0]),'th');b.rows.forEach(m=>linha(cols.map(c=>c[1](m)),'td'));linha(cols.map((c,i)=>i?c[1](b.tot):'Total'),'td','tot');
  const wrap=document.createElement('div');wrap.className='tbl';wrap.append(tb);box.append(wrap);return box;
}
function mostraRel(){
  $('rpDatas').hidden=$('rpPer').value!=='custom';
  const R=calcRel(), box=$('rpTab');
  if(!R){box.textContent='Escolha as datas: o início não pode ser depois do fim.';return}
  const com=R.blocos.filter(b=>b.rows.length);
  if(!com.length){box.textContent='Sem registros concluídos neste período.';$('rpNota').textContent='';return}
  box.replaceChildren(...com.map(tabelaRel));
  $('rpNota').textContent=com.some(b=>b.val)?'Valores brutos (antes dos descontos) e estimados com os ajustes atuais de cada emprego.':'';
}
['rpPer','rpEsc','rpDe','rpAte'].forEach(i=>$(i).onchange=mostraRel);
$('bRel').onclick=()=>{
  const ini=new Date(ref.getFullYear(),ref.getMonth(),1), fim=new Date(ref.getFullYear(),ref.getMonth()+1,0);
  $('rpDe').value=local(ini).slice(0,10);$('rpAte').value=local(fim).slice(0,10);$('rpPer').value='mes';$('rpEsc').value='atual';
  $('rpEscBox').hidden=data.jobs.length<2;mostraRel();$('dRel').showModal();
};
$('rpFecha').onclick=()=>$('dRel').close();
$('rpCsv').onclick=()=>{
  const R=calcRel();if(!R||!R.blocos.some(b=>b.rows.length))return alert('Não há registros neste período.');
  const q=v=>`"${String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`, hm=m=>`${Math.floor(m/60)}:${p2(m%60)}`, L=[['Emprego','Mês','Horas','Dias','Extras','Noturnas','Sábado','Domingo','Previsto bruto','Moeda']];
  for(const b of R.blocos)for(const m of b.rows)L.push([b.j.nome,mesBR(m.k),hm(m.min),m.dias,hm(m.ex),hm(m.no),hm(m.sa),hm(m.su),b.val?Math.round(m.valor*100)/100:'',b.val?b.P.cur:'']);
  baixar(`relatorio_${local(R.de).slice(0,10)}_${local(R.ate).slice(0,10)}.csv`,'\ufeff'+L.map(l=>l.map(q).join(',')).join('\r\n'),'text/csv');
};
$('rpPdf').onclick=async()=>{
  const R=calcRel(), com=R&&R.blocos.filter(b=>b.rows.length);if(!com||!com.length)return alert('Não há registros neste período.');
  const paginas=[novaPagina()];let x=paginas[0].x, y=PM;
  const garante=h=>{if(y+h>PH-PM-70){const p=novaPagina();paginas.push(p);x=p.x;y=PM}};
  T(x,'Relatório de horas',PM,y+70,84,'700','#1c1b22');T(x,com.length===1?`${dataBR(new Date(com[0].faixa[0]))} a ${dataBR(new Date(com[0].faixa[1]))}`:({mes:'Mês da tela',ano:'Ano da tela'})[$('rpPer').value]||`${dataBR(R.de)} a ${dataBR(R.ate)}`,PM,y+140,48,'600',ACENTO());
  if(data.cfg.nome)T(x,data.cfg.nome,PW-PM,y+60,36,'500','#6b6880','right');
  y+=210;
  for(const b of com){
    const cols=colunasRel(b), W=PW-2*PM, soma=cols.reduce((s,c)=>s+c[2],0);
    garante(64*4+80);T(x,`${b.j.nome} (${dataBR(new Date(b.faixa[0]))} a ${dataBR(new Date(b.faixa[1]))})`,PM,y+44,40,'700','#1c1b22');y+=72;
    const linha=(vals,forte,fundo)=>{garante(64);if(fundo){x.fillStyle=fundo;x.fillRect(PM,y,W,64)}let cx=PM;
      cols.forEach((c,i)=>{const w=W*c[2]/soma;T(x,String(vals[i]),i?cx+w-16:cx+16,y+44,32,forte?'700':'400','#1c1b22',i?'right':'left',w-32);cx+=w});y+=64};
    linha(cols.map(c=>c[0]),true,'#ece9f7');
    com.length&&b.rows.forEach(m=>linha(cols.map(c=>c[1](m)),false,null));
    linha(cols.map((c,i)=>i?c[1](b.tot):'Total'),true,ACENTO()+'1f');y+=60;
  }
  paginas.forEach((p,i)=>{T(p.x,'Meu Ponto · valores brutos (antes dos descontos) e estimados; confira com o holerite.',PM,PH-60,24,'400','#8a879a','left',PW-2*PM-300);T(p.x,`Página ${i+1} de ${paginas.length}`,PW-PM,PH-60,24,'400','#8a879a','right')});
  const jpgs=[];for(const p of paginas)jpgs.push({blob:await new Promise(r=>p.c.toBlob(r,'image/jpeg',.92)),w:PW,h:PH});
  baixar(`relatorio_${local(R.de).slice(0,10)}_${local(R.ate).slice(0,10)}.pdf`,await montaPdf(jpgs),'application/pdf');
};
aplicaTema();

// ===== Pagamentos recebidos (histórico) =====
const svgEl=(t,a={},tx)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);if(tx!==undefined)e.textContent=tx;return e};
// previsto bruto do emprego num mês (null se não há registros ou valores configurados)
function brutoMes(j,k){
  const P=payPeriodo(j,k);if(!ativo(P))return null;let v=0,n=0;
  for(const r of data.recs){if(r.job!==j.id||!r.out||chaveDe(j,r.in)!==k)continue;v+=ganho(r,P).valor;n++}
  return n?v+P.bonusM:null;
}
let pagAtual=null;
const pcTxt=n=>String(Math.round(n*10)/10).replace('.',',');
function listaPagamentos(){
  const j=job(), ps=data.pays.filter(p=>p.job===j.id).sort((a,b)=>(b.mes+(b.data||'')).localeCompare(a.mes+(a.data||'')));
  $('pgTit').textContent='Pagamentos · '+j.nome;
  const ano=String(ref.getFullYear()), doAno=ps.filter(p=>p.mes.startsWith(ano));
  let prev=0,comPrev=0;for(const p of doAno){const b=brutoMes(j,p.mes);if(b!==null){prev+=b;comPrev+=p.liq}}
  $('pgResumo').textContent=doAno.length?`Recebido em ${ano} (líquido): ${moeda(doAno.reduce((s,p)=>s+p.liq,0))}`+(prev>0?` · Previsto bruto nesses meses: ${moeda(prev)} · Diferença: ${moeda(prev-comPrev)}`:''):`Nenhum pagamento registrado em ${ano}.`;
  $('pgLista').replaceChildren(...ps.map(p=>{
    const b=document.createElement('button'), e=document.createElement('span'), d=document.createElement('span'), mk=t=>document.createElement(t);
    const t1=mk('b'), s1=mk('small'), t2=mk('b'), s2=mk('small');b.className='item';d.className='r';
    t1.textContent=mesBR(p.mes);s1.textContent=[p.data?`pago em ${p.data.split('-').reverse().join('/')}`:'',p.nota].filter(Boolean).join(' · ');e.append(t1,s1);
    t2.textContent=moeda(p.liq);d.append(t2);
    const br=brutoMes(j,p.mes);
    if(br!==null){const dif=br-p.liq;s2.textContent=dif>=0?`bruto estimado ${moeda(br)} · descontos e ajustes ${moeda(dif)} (${pcTxt(br>0?dif/br*100:0)}%)`:`${moeda(-dif)} a mais que a estimativa bruta de ${moeda(br)}`;d.append(s2)}
    b.append(e,d);b.onclick=()=>abrePag(p);return b}));
  if(!ps.length)$('pgLista').textContent='Ainda não há pagamentos. Registre o que você recebeu para comparar com a estimativa.';
}
function abrePag(p){
  pagAtual=p||null;$('pfMes').value=p?p.mes:local(ref).slice(0,7);$('pfData').value=p?.data||'';$('pfLiq').value=p?p.liq:'';$('pfNota').value=p?.nota||'';
  $('pfMsg').textContent='';$('pfDel').hidden=!p;$('dPagF').showModal();
}
$('pfSave').onclick=()=>{
  const mes=$('pfMes').value, liq=Number($('pfLiq').value), msg=t=>$('pfMsg').textContent=t;
  if(!/^\d{4}-\d{2}$/.test(mes))return msg('Escolha o mês de referência.');
  if($('pfLiq').value.trim()===''||!Number.isFinite(liq)||liq<=0)return msg('Informe o valor recebido, maior que zero.');
  const novo={mes,data:$('pfData').value,liq,nota:$('pfNota').value.trim()};
  pagAtual?Object.assign(pagAtual,novo):data.pays.push({id:Date.now(),job:job().id,...novo});
  save();$('dPagF').close();listaPagamentos();
};
$('pfDel').onclick=()=>{if(!confirm('Excluir este pagamento?'))return;data.pays=data.pays.filter(p=>p!==pagAtual);save();$('dPagF').close();listaPagamentos()};
$('pfCancel').onclick=()=>$('dPagF').close();
$('bPag').onclick=()=>{listaPagamentos();$('dPag').showModal()};
$('pgAdd').onclick=()=>abrePag(null);$('pgFecha').onclick=()=>$('dPag').close();
// ===== Gráficos (SVG, sem bibliotecas) =====
const nice=max=>{const raw=max/4, mag=10**Math.floor(Math.log10(raw)), f=raw/mag;return 4*mag*(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)};
function grafico(titulo,rot,series,fmt,opc={}){
  const W=300,H=200,ml=40,mr=6,mt=10,mb=26,pw=W-ml-mr,ph=H-mt-mb, max=Math.max(0,...series.flatMap(s=>s.v)), top=max>0?nice(max):4;
  const svg=svgEl('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':titulo,style:'width:100%;height:auto'});
  svg.append(svgEl('title',{},titulo));
  for(let i=0;i<=4;i++){const y=mt+ph-ph*i/4;svg.append(svgEl('line',{x1:ml,x2:W-mr,y1:y,y2:y,class:'gl'}),svgEl('text',{x:ml-4,y:y+3,'text-anchor':'end'},fmt(top*i/4)))}
  const n=rot.length, gw=pw/n, bw=Math.min(22,gw*.8/series.length);
  rot.forEach((r,i)=>{
    const x0=ml+gw*i+(gw-bw*series.length)/2;
    series.forEach((s,k)=>{const v=s.v[i]||0, h=ph*v/top;if(h<=0)return;
      const rc=svgEl('rect',{x:x0+bw*k,y:mt+ph-h,width:Math.max(1,bw-1),height:h,rx:1.5,class:'bar',style:`fill:${s.cor};opacity:${opc.fraco&&opc.fraco(i)?.5:1}`});
      rc.append(svgEl('title',{},`${r}: ${fmt(v,true)}`));svg.append(rc)});
    if(!opc.mostra||opc.mostra(i))svg.append(svgEl('text',{x:ml+gw*i+gw/2,y:H-mb+12,'text-anchor':'middle'},r));
  });
  return svg;
}
const meses12=()=>{const ks=[];for(let i=11;i>=0;i--){const d=new Date(ref.getFullYear(),ref.getMonth()-i,1);ks.push(`${d.getFullYear()}-${p2(d.getMonth()+1)}`)}return ks};
const fmtH=(x,cheio)=>cheio?dur(Math.round(x*60)):`${String(Math.round(x*10)/10).replace('.',',')}h`;
function mostraGrafico(){
  const t=$('gfTipo').value, j=job(), P=pay(), box=$('gfSvg'), res=$('gfRes'), leg=$('gfLeg');
  box.replaceChildren();leg.replaceChildren();res.textContent='';$('gfEmp').textContent=`Emprego: ${j.nome}`;
  const fmtM=(v,cheio)=>cheio?moeda(v):(v>=1000?String(Math.round(v/100)/10).replace('.',',')+'k':String(Math.round(v)));
  const legenda=ss=>ss.forEach(s=>{const sp=document.createElement('span'), i=document.createElement('i');i.style.background=s.cor;sp.className='lg';sp.append(i,s.nome);leg.append(sp)});
  if(t==='dia'){
    const per=periodoAtual(), n=per.dias, v=Array(n).fill(0), i0=new Date(per.ini), dd=i=>new Date(i0.getFullYear(),i0.getMonth(),i0.getDate()+i);
    for(const r of doMes())if(r.out){const x=new Date(r.in);v[Math.round((new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime()-per.ini)/864e5)]+=minutos(r)/60}
    box.append(grafico('Horas por dia',v.map((_,i)=>String(dd(i).getDate())),[{cor:'var(--ac)',v}],fmtH,{mostra:i=>i===0||(i+1)%5===0,fraco:i=>{const d=dd(i).getDay();return d===0||d===6}}));
    res.textContent=`Total no mês: ${fmtH(v.reduce((a,b)=>a+b,0),true)} em ${v.filter(x=>x>0).length} dia(s). Barras mais claras: sábados e domingos; o turno conta no dia da entrada.`;
    return;
  }
  const ks=meses12(), rot=ks.map(k=>new Date(+k.slice(0,4),+k.slice(5)-1,1).toLocaleDateString('pt-BR',{month:'short'}).replace('.','')), mostra=i=>i%2===(ks.length-1)%2, faixa=`${mesBR(ks[0])} a ${mesBR(ks[11])}`;
  if(t==='mes'){
    const mapa={};for(const r of data.recs)if(r.job===j.id&&r.out){const k=chaveDe(j,r.in);mapa[k]=(mapa[k]||0)+minutos(r)/60}
    const v=ks.map(k=>mapa[k]||0), com=v.filter(x=>x>0);
    box.append(grafico('Horas por mês',rot,[{cor:'var(--ac)',v}],fmtH,{mostra}));
    res.textContent=`${faixa}. Total: ${fmtH(v.reduce((a,b)=>a+b,0),true)}`+(com.length?` · Média dos meses com registro: ${fmtH(com.reduce((a,b)=>a+b,0)/com.length,true)}`:'');
    return;
  }
  const prev=ks.map(k=>brutoMes(j,k)||0), rec=ks.map(k=>data.pays.filter(p=>p.job===j.id&&p.mes===k).reduce((s,p)=>s+p.liq,0));
  if(!prev.some(Boolean)&&!rec.some(Boolean)){box.textContent='Sem valores para mostrar. Configure o valor da hora nos Ajustes ou registre pagamentos.';return}
  const ss=[{nome:'Previsto (bruto)',cor:'var(--ac)',v:prev},{nome:'Recebido (líquido)',cor:'#f59e0b',v:rec}];
  box.append(grafico(`Previsto (bruto) e recebido (líquido) em ${P.cur==='BRL'?'R$':'¥'}`,rot,ss,fmtM,{mostra}));legenda(ss);
  res.textContent=`${faixa}. Previsto: ${moeda(prev.reduce((a,b)=>a+b,0))} · Recebido: ${moeda(rec.reduce((a,b)=>a+b,0))}`;
}
$('gfTipo').onchange=mostraGrafico;
$('bGraf').onclick=()=>{$('gfTipo').value='dia';mostraGrafico();$('dGraf').showModal()};
$('gfFecha').onclick=()=>$('dGraf').close();

// ===== Fechamento mensal: congela valores e trava registros do período =====
function painelFechamento(fechados){
  const box=$('fechBox');if(!box)return;
  const j=job(), per=periodoAtual(), f=fechadoDe(j,per.key), hoje=new Date();hoje.setHours(0,0,0,0);
  const fimDia=new Date(per.fim);fimDia.setHours(0,0,0,0);
  const abertos=data.recs.some(r=>r.job===j.id&&!r.out&&r.in>=per.ini&&r.in<=per.fim);
  box.hidden=false;$('fechBtn').hidden=false;$('fechBtn').disabled=false;
  if(f){$('fechTxt').textContent=`Período fechado em ${dataBR(new Date(f.em))}: ${dur(f.tot.min)} trabalhadas`+(ativo(pay())?`, ${moeda(f.tot.valor)} bruto`:'')+'. Registros e valores estão travados.';$('fechBtn').textContent='Reabrir período';return}
  if(!fechados.length&&!abertos){box.hidden=true;return}
  if(hoje<fimDia){$('fechTxt').textContent=`O fechamento fica disponível a partir de ${dataBR(fimDia)}, o último dia do período.`;$('fechBtn').hidden=true;return}
  $('fechTxt').textContent=abertos?'Há um ponto em aberto neste período. Registre a saída para poder fechar.':'Fechar o período congela os valores e trava os registros dele.';
  $('fechBtn').textContent='Fechar período';$('fechBtn').disabled=abertos;
}
$('fechBtn').onclick=()=>{
  const j=job(), per=periodoAtual(), f=fechadoDe(j,per.key);
  if(f){if(!confirm('Reabrir este período? Os registros poderão ser alterados e os valores voltarão a ser calculados com os ajustes atuais.'))return;data.fech=data.fech.filter(x=>x!==f);save();render();return}
  const P=pay(), L=doMes().filter(r=>r.out), dias=new Set();let min=0,ex=0,no=0,sa=0,su=0,valor=P.bonusM;
  for(const r of L){const g=ganho(r,P);min+=g.m;ex+=g.extra;no+=g.noturno;valor+=g.valor;dias.add(local(r.in).slice(0,10));if(g.dow===6)sa+=g.m;if(g.dow===0)su+=g.m}
  if(!confirm(`Fechar o período de ${dataBR(new Date(per.ini))} a ${dataBR(new Date(per.fim))}? ${dur(min)} trabalhadas`+(ativo(P)?`, ${moeda(valor)} bruto`:'')+'. Os valores ficam congelados com os ajustes de hoje, e os registros do período não poderão ser alterados até você reabrir.'))return;
  data.fech.push({id:Date.now(),job:j.id,key:per.key,em:Date.now(),pay:{...P},tot:{min,dias:dias.size,ex,no,sa,su,valor:ativo(P)?valor:0}});
  save();render();
};
// ===== Metas do mês e limite de horas =====
function metaMes(fechados){
  const box=$('metaBox');if(!box)return;
  const J=job(), M=J.meta||{}, P=pay(), per=periodoAtual(), fechado=!!fechadoDe(J,per.key);
  const okMeta=(M.tipo==='valor'&&M.valor>0&&ativo(P))||(M.tipo==='horas'&&M.valor>0), lim=M.limiteH>0;
  if(!okMeta&&!lim){box.hidden=true;return}
  let min=0,valor=fechados.length?P.bonusM:0;for(const r of fechados){min+=minutos(r);valor+=ganho(r,P).valor}
  const hoje=new Date();hoje.setHours(0,0,0,0);
  const dec=Math.floor((hoje.getTime()-per.ini)/864e5)+1, proj=!fechado&&fechados.length>0&&Date.now()>=per.ini&&Date.now()<=per.fim&&dec>=3&&dec<per.dias;
  const projMin=proj?min/dec*per.dias:null, projVal=proj?P.bonusM+(valor-P.bonusM)/dec*per.dias:null;
  const horas=M.tipo==='horas', atual=horas?min/60:valor, alvo=okMeta?M.valor:M.limiteH, base=okMeta?atual:min/60;
  const f=v=>horas||!okMeta?fmtH(v,true):moeda(v), pct=Math.min(100,base/alvo*100);
  box.hidden=false;
  $('metaTit').textContent=okMeta?`Meta do mês: ${f(alvo)}`:`Limite de horas do mês: ${fmtH(alvo,true)}`;
  $('metaFill').style.width=pct+'%';$('metaBar').setAttribute('aria-valuenow',Math.round(pct));
  $('metaTxt').textContent=`${f(base)} de ${f(alvo)} (${pcTxt(base/alvo*100)}%)`;
  const p=horas?projMin/60:projVal;
  $('metaProj').textContent=okMeta&&proj?`No ritmo atual (projeção simples), deve chegar a ${f(p)}`+(p>=alvo?', atingindo a meta.':`, ${f(alvo-p)} abaixo da meta.`):'';
  const L=$('metaLim');L.className='';L.textContent='';
  if(lim){
    const usado=min/60;
    if(usado>M.limiteH){L.textContent=`Atenção: você passou do limite de horas do mês (${fmtH(usado,true)} de ${fmtH(M.limiteH,true)}).`;L.className='avisoL'}
    else if(usado>=M.limiteH*.9){L.textContent=`Perto do limite de horas do mês: ${fmtH(usado,true)} de ${fmtH(M.limiteH,true)}.`;L.className='avisoL'}
    else if(proj&&projMin/60>M.limiteH){L.textContent='No ritmo atual, você passaria do limite de horas do mês.';L.className='avisoL'}
  }
}
// ===== Ajustes: dia de fechamento =====
$('cFecha').replaceChildren(...[0,...Array.from({length:28},(_,i)=>i+1)].map(d=>new Option(d?`Dia ${d}`:'Último dia do mês',d)));
function textoFecha(){const D=Number($('cFecha').value);$('cFechaTxt').textContent=D?`O período de cada mês termina no dia ${D}. Exemplo: o período de novembro vai de ${p2(D+1)}/10 a ${p2(D)}/11.`:'O período de cada mês vai do dia 1 ao último dia do mês.'}
$('cFecha').onchange=textoFecha;

// ===== Menu lateral =====
$('bMenu').onclick=()=>{$('menuNome').textContent=(data.cfg.nome||'').trim()||'Meu Ponto';$('menu').showModal()};
$('menuFecha').onclick=()=>$('menu').close();
// fecha ao tocar numa opção (antes da ação) ou na área escura fora do menu
$('menu').addEventListener('click',e=>{
  if(e.target.closest('button.mi')){$('menu').close();return}
  if(e.target===$('menu')){const r=$('menu').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('menu').close()}
},true);
$('mCfg').onclick=()=>abreAjustes();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
seguro(tick);seguro(render);setInterval(()=>seguro(tick),1000);setInterval(()=>seguro(render),30000);
