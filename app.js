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
function minutos(r,fim=r.out){
  const cortes=[], d=new Date(r.in);d.setHours(0,0,0,0);d.setDate(d.getDate()-1);
  for(;d.getTime()<=fim;d.setDate(d.getDate()+1))for(const f of faixas(r.br||'')){
    const[a,b]=f.split('-').map(h=>{const[H,M]=h.split(':').map(Number),x=new Date(d);x.setHours(H,M,0,0);return x.getTime()});
    let z=b;if(b<a){const x=new Date(b);x.setDate(x.getDate()+1);z=x.getTime()}
    const i=Math.max(a,r.in), j=Math.min(z,fim);if(j>i)cortes.push([i,j]);
  }
  cortes.sort((x,y)=>x[0]-y[0]);let fora=0,ate=r.in;
  for(const[i,j]of cortes){if(j>ate){fora+=j-Math.max(i,ate);ate=j}}
  return Math.max(0,Math.round((fim-r.in-fora)/60000));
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
  $('list').replaceChildren(...L.map(r=>{
    const b=document.createElement('button');b.className='item';
    const e=document.createElement('span'), s=document.createElement('small'), t=document.createElement('b');
    e.textContent=dataCurta(r.in);s.textContent=`${r.turno==='noite'?'Noite':'Dia'}: ${hora(r.in)} às ${r.out?hora(r.out):'…'}${r.note?' · '+r.note:''}`;e.append(s);
    t.textContent=r.out?dur(minutos(r)):'em andamento';b.append(e,t);b.onclick=()=>editar(r);return b}));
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
  $('rBr').value=r?r.br:data.cfg[$('rShift').value];$('rNote').value=r?.note||'';$('rMsg').textContent='';$('rDel').hidden=!r;$('dRec').showModal();
}
$('rShift').onchange=()=>$('rBr').value=data.cfg[$('rShift').value];
$('rSave').onclick=()=>{
  const i=new Date($('rIn').value).getTime(), o=$('rOut').value?new Date($('rOut').value).getTime():null, erro=t=>$('rMsg').textContent=t;
  if(!i)return erro('Informe a entrada.');
  if(o!==null&&(o<=i||o-i>864e5))return erro('A saída deve ser depois da entrada, em até 24 horas. No turno da noite, confira a data.');
  if(o===null&&(i>Date.now()||data.recs.some(r=>!r.out&&r!==atual)))return erro('Informe a saída. Só pode haver um ponto em andamento, sem entrada no futuro.');
  if(data.recs.some(r=>r!==atual&&i<(r.out??Date.now())&&(o??Date.now())>r.in))return erro('Este horário se sobrepõe a outro registro.');
  if(!validas($('rBr').value))return erro('Confira o formato dos intervalos.');
  const novo={in:i,out:o,turno:$('rShift').value,br:$('rBr').value,note:$('rNote').value.trim()};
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
$('bCfg').onclick=()=>{$('cDia').value=data.cfg.dia;$('cNoite').value=data.cfg.noite;$('cMsg').textContent='';$('dCfg').showModal()};
$('cCancel').onclick=()=>$('dCfg').close();
$('cSave').onclick=()=>{if(!validas($('cDia').value)||!validas($('cNoite').value))return $('cMsg').textContent='Use o formato 12:00-13:00.';data.cfg={dia:$('cDia').value,noite:$('cNoite').value};save();$('dCfg').close()};
$('bkSave').onclick=()=>baixar(`ponto-backup_${local(Date.now()).slice(0,10)}.json`,JSON.stringify(data),'application/json');
$('bkLoad').onclick=()=>$('bkFile').click();
$('bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const d=JSON.parse(await f.text());
    if(!d.cfg||!Array.isArray(d.recs)||!d.recs.every(r=>Number.isFinite(r.in)&&(r.out===null||Number.isFinite(r.out))&&validas(r.br||'')))throw 0;
    if(!confirm('Substituir todos os registros atuais pelos do backup?'))return;data=d;save();$('dCfg').close();render()}catch(err){alert('Arquivo de backup inválido.')}};
$('shift').value=new Date().getHours()>=5&&new Date().getHours()<17?'dia':'noite';
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
tick();render();setInterval(tick,1000);setInterval(render,30000);
