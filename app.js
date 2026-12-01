const $=id=>document.getElementById(id), KEY='meu-ponto';
let data={cfg:{dia:'',noite:''},recs:[]}, salva=true;
try{data=JSON.parse(localStorage.getItem(KEY))||data}catch(e){salva=false}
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
const PAYDEF={cur:'JPY',rate:0,otPct:0,otAfter:8,satPct:0,sunPct:0,bonusH:0,bonusM:0,nightPct:0,nightFrom:'22:00',nightTo:'05:00'};
const pay=()=>({...PAYDEF,...(data.cfg.pay||{})});
const moeda=v=>{const P=pay(), d=P.cur==='BRL'?2:0;return (P.cur==='BRL'?'R$ ':'¥')+v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})};
const ativo=P=>P.rate>0||P.bonusH>0||P.bonusM>0;
// minutos dentro do período noturno (só horas trabalhadas, sem os intervalos)
function noturnoEm(T,r){
  const P=pay();if(!(P.nightPct>0)||!T.length)return 0;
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
function partes(r){
  const lim=Math.round(pay().otAfter*60)*60000, nor=[], ext=[];let acc=0;
  for(const[i,j]of trechos(r)){
    const falta=lim-acc;
    if(falta<=0)ext.push([i,j]);else if(j-i<=falta)nor.push([i,j]);else{nor.push([i,i+falta]);ext.push([i+falta,j])}
    acc+=j-i;
  }
  return{nor,ext};
}
function ganho(r){
  const P=pay(), dow=new Date(r.in).getDay(), dia=dow===6?P.satPct:dow===0?P.sunPct:0, {nor,ext}=partes(r);
  const mn=soma(nor), mx=soma(ext), m=mn+mx, nt=noturnoEm(nor,r)+noturnoEm(ext,r);
  const valor=P.rate/60*(mn*(1+dia/100)+mx*(1+(dia+P.otPct)/100)+nt*P.nightPct/100)+P.bonusH*m/60;
  return{valor,extra:mx,noturno:nt,m,dow};
}
function estimativa(fechados){
  const P=pay(), box=$('estBox');
  if(!ativo(P)||!fechados.length){box.hidden=true;return}
  let v=P.bonusM,ex=0,sa=0,su=0,no=0;
  for(const r of fechados){const g=ganho(r);v+=g.valor;ex+=g.extra;no+=g.noturno;if(g.dow===6)sa+=g.m;if(g.dow===0)su+=g.m}
  const det=[];
  if(P.otPct>0)det.push(`Extras ${dur(ex)}`);if(P.nightPct>0)det.push(`Noturno ${dur(no)}`);if(P.satPct>0)det.push(`Sáb ${dur(sa)}`);if(P.sunPct>0)det.push(`Dom ${dur(su)}`);if(P.bonusM>0)det.push(`Bônus mensal ${moeda(P.bonusM)}`);
  $('est').textContent=moeda(v);$('estDet').textContent=det.join(' · ');box.hidden=false;
}
let ref=new Date();ref.setDate(1);
const aberto=()=>data.recs.find(r=>!r.out);
const doMes=()=>data.recs.filter(r=>local(r.in).slice(0,7)===local(ref).slice(0,7)).sort((a,b)=>b.in-a.in);
const dataCurta=t=>new Date(t).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'});
function render(){
  const a=aberto();
  $('punch').textContent=a?'Registrar saída':'Registrar entrada';$('punch').className=a?'out':'';$('shiftBox').hidden=!!a;
  if(salva)$('status').textContent=a?`Entrada: ${dataCurta(a.in)} às ${hora(a.in)}. Trabalhado: ${dur(minutos(a,Math.max(a.in,agora())))}${Date.now()-a.in>16*36e5?'. Aberto há mais de 16 h: confira a saída.':''}`:'Nenhum ponto em andamento.';
  const L=doMes(), fechados=L.filter(r=>r.out);
  $('month').textContent=ref.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  $('total').textContent=dur(fechados.reduce((s,r)=>s+minutos(r),0));
  $('days').textContent=new Set(fechados.map(r=>local(r.in).slice(0,10))).size;
  estimativa(fechados);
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
  else{const turno=$('shift').value;data.recs.push({id:Date.now(),in:t,out:null,turno,br:data.cfg[turno],note:''})}
  ref=new Date(a?a.in:t);ref.setDate(1);save();render();
};
let atual=null;
function editar(r){
  atual=r;$('rShift').value=r?.turno||$('shift').value;$('rIn').value=r?local(r.in):'';$('rOut').value=r?.out?local(r.out):'';
  campo('rBrList','rBrAdd',r?r.br:data.cfg[$('rShift').value]);$('rNote').value=r?.note||'';$('rMsg').textContent='';$('rDel').hidden=!r;$('dRec').showModal();
}
$('rShift').onchange=()=>campo('rBrList','rBrAdd',data.cfg[$('rShift').value]);
$('rSave').onclick=()=>{
  const i=new Date($('rIn').value).getTime(), o=$('rOut').value?new Date($('rOut').value).getTime():null, erro=t=>$('rMsg').textContent=t;
  if(!i)return erro('Informe a entrada.');
  if(o!==null&&(o<=i||o-i>864e5))return erro('A saída deve ser depois da entrada, em até 24 horas. No turno da noite, confira a data.');
  if(o===null&&(i>Date.now()||data.recs.some(r=>!r.out&&r!==atual)))return erro('Informe a saída. Só pode haver um ponto em andamento, sem entrada no futuro.');
  if(data.recs.some(r=>r!==atual&&i<(r.out??Date.now())&&(o??Date.now())>r.in))return erro('Este horário se sobrepõe a outro registro.');
  const br=ler('rBrList');if(br===null)return erro('Preencha o início e o fim de cada intervalo, com horários diferentes.');
  const novo={in:i,out:o,turno:$('rShift').value,br,note:$('rNote').value.trim()};
  atual?Object.assign(atual,novo):data.recs.push({id:Date.now(),...novo});
  ref=new Date(i);ref.setDate(1);save();$('dRec').close();render();
};
$('rDel').onclick=()=>{if(!confirm('Excluir este registro? Não dá para desfazer.'))return;data.recs=data.recs.filter(r=>r!==atual);save();$('dRec').close();render()};
$('rCancel').onclick=()=>$('dRec').close();$('add').onclick=()=>editar(null);
$('prev').onclick=()=>{ref.setMonth(ref.getMonth()-1);render()};$('next').onclick=()=>{ref.setMonth(ref.getMonth()+1);render()};
function baixar(nome,texto,tipo){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texto],{type:tipo}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('csv').onclick=()=>{
  const L=doMes().filter(r=>r.out).reverse();if(!L.length)return alert('Não há registros concluídos neste mês.');
  const q=v=>`"${String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`;
  const linhas=[['Data','Turno','Entrada','Saída','Intervalos','Horas trabalhadas','Observação'],...L.map(r=>[local(r.in).slice(0,10),r.turno,hora(r.in),hora(r.out),r.br,`${Math.floor(minutos(r)/60)}:${p2(minutos(r)%60)}`,r.note])];
  baixar(`ponto_${local(ref).slice(0,7)}.csv`,'\ufeff'+linhas.map(l=>l.map(q).join(',')).join('\r\n'),'text/csv');
};
$('bCfg').onclick=()=>{campo('cDiaList','cDiaAdd',data.cfg.dia);campo('cNoiteList','cNoiteAdd',data.cfg.noite);
  const P=pay();$('pCur').value=P.cur;$('pRate').value=P.rate||'';$('pOt').value=P.otPct||'';$('pOtAfter').value=P.otAfter;$('pSat').value=P.satPct||'';$('pSun').value=P.sunPct||'';$('pBh').value=P.bonusH||'';$('pBm').value=P.bonusM||'';$('pNight').value=P.nightPct||'';$('pNF').value=P.nightFrom;$('pNT').value=P.nightTo;$('cMsg').textContent='';$('dCfg').showModal()};
$('cCancel').onclick=()=>$('dCfg').close();
$('cSave').onclick=()=>{const d=ler('cDiaList'), n=ler('cNoiteList');if(d===null||n===null)return $('cMsg').textContent='Preencha o início e o fim de cada intervalo, com horários diferentes.';const num=id=>{const v=$(id).value.trim();if(v==='')return 0;const x=Number(v);return Number.isFinite(x)&&x>=0?x:NaN};
  const np={cur:$('pCur').value,rate:num('pRate'),otPct:num('pOt'),otAfter:$('pOtAfter').value.trim()===''?8:num('pOtAfter'),satPct:num('pSat'),sunPct:num('pSun'),bonusH:num('pBh'),bonusM:num('pBm'),nightPct:num('pNight'),nightFrom:$('pNF').value||'22:00',nightTo:$('pNT').value||'05:00'};
  if(Object.values(np).some(v=>typeof v==='number'&&Number.isNaN(v)))return $('cMsg').textContent='Use apenas números iguais ou maiores que zero.';
  if(np.otAfter<0.5||np.otAfter>24||[np.otPct,np.satPct,np.sunPct,np.nightPct].some(v=>v>500))return $('cMsg').textContent='Confira: a hora extra vale a partir de 0,5 a 24 horas por dia, e os adicionais vão até 500%.';
  if(np.nightPct>0&&np.nightFrom===np.nightTo)return $('cMsg').textContent='O início e o fim do período noturno devem ser diferentes.';
  data.cfg={...data.cfg,dia:d,noite:n,pay:np};save();$('dCfg').close();render()};
$('bkSave').onclick=()=>baixar(`ponto-backup_${local(Date.now()).slice(0,10)}.json`,JSON.stringify(data),'application/json');
$('bkLoad').onclick=()=>$('bkFile').click();
$('bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const d=JSON.parse(await f.text());
    if(!d.cfg||!Array.isArray(d.recs)||!d.recs.every(r=>Number.isFinite(r.in)&&(r.out===null||Number.isFinite(r.out))&&validas(r.br||'')))throw 0;
    if(!confirm('Substituir todos os registros atuais pelos do backup?'))return;data=d;save();$('dCfg').close();render()}catch(err){alert('Arquivo de backup inválido.')}};
$('shift').value=new Date().getHours()>=5&&new Date().getHours()<17?'dia':'noite';
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
tick();render();setInterval(tick,1000);setInterval(render,30000);
