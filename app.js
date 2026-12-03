const K='pv-accounts',$=s=>document.querySelector(s);
let acc=[],hide=false,editId=null;
try{acc=JSON.parse(localStorage.getItem(K))||[];hide=localStorage.getItem('pv-hide')==='1'}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(acc))}catch(e){}};
const PAL=['#3ddc84','#4dabf7','#f59f00','#ff6b6b','#b197fc','#22b8cf','#f783ac','#94d82d','#ffa94d','#748ffc','#20c997','#e599f7'];
let cmap={};try{cmap=JSON.parse(localStorage.getItem('pv-colors'))||{}}catch(e){}
const col=t=>{
  const k=t.toLowerCase().trim();
  if(!cmap[k]){
    const used=new Set(Object.values(cmap));
    cmap[k]=PAL.find(x=>!used.has(x))||'hsl('+Math.round((Object.keys(cmap).length*137.508)%360)+' 62% 58%)';
    try{localStorage.setItem('pv-colors',JSON.stringify(cmap))}catch(e){}
  }
  return cmap[k];
};
const money=n=>hide?'₹ ••••••':'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2});
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};

function render(){
  const total=acc.reduce((s,a)=>s+a.balance,0);
  $('#total').textContent=money(total);
  $('#eye').textContent=hide?'SHOW':'HIDE';
  drawAlloc();
  const list=$('#list');list.replaceChildren();
  if(!acc.length){list.append(el('div','empty cut','No accounts yet. Press + ADD to start.'));return}
  const tot={};acc.forEach(a=>{const k=a.type.toLowerCase();tot[k]=(tot[k]||0)+a.balance});
  [...acc].sort((a,b)=>{
    const ka=a.type.toLowerCase(),kb=b.type.toLowerCase();
    return ka===kb?b.balance-a.balance:(tot[kb]-tot[ka])||ka.localeCompare(kb);
  }).forEach(a=>{
    const b=el('button','acc cut');b.type='button';
    const tok=el('span','tok',a.type.charAt(0).toUpperCase());tok.style.background=col(a.type);
    const mid=el('span','mid');mid.append(el('span','nm',a.name),el('span','ty',a.type));
    b.append(tok,mid,el('span','bal',money(a.balance)));
    b.onclick=()=>openForm(a.id);list.append(b)});
}
function openForm(id){
  editId=id||null;const a=acc.find(x=>x.id===id);
  $('#mt').textContent=a?'EDIT ACCOUNT':'NEW ACCOUNT';
  $('#n').value=a?a.name:'';$('#t').value=a?a.type:'';$('#b').value=a?a.balance:'';
  $('#rm').hidden=!a;$('#modal').classList.add('on');$('#n').focus();
}
const close=()=>$('#modal').classList.remove('on');
$('#add').onclick=()=>openForm();
$('#cancel').onclick=close;
$('#modal').onclick=e=>{if(e.target.id==='modal')close()};
$('#eye').onclick=()=>{hide=!hide;try{localStorage.setItem('pv-hide',hide?'1':'0')}catch(e){}render()};
$('#rm').onclick=()=>{if(confirm('Delete this account?')){acc=acc.filter(x=>x.id!==editId);save();close();render()}};
$('#form').onsubmit=e=>{
  e.preventDefault();
  const bal=parseFloat($('#b').value.replace(/,/g,''));
  if(isNaN(bal)){$('#b').setCustomValidity('Enter a number');$('#b').reportValidity();return}
  $('#b').setCustomValidity('');
  const d={name:$('#n').value.trim(),type:$('#t').value.trim(),balance:bal};
  if(editId)Object.assign(acc.find(x=>x.id===editId),d);
  else acc.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),...d});
  save();close();render();
};
let showList=false;
function drawAlloc(){
  const m=new Map();
  acc.forEach(a=>{const k=a.type.toLowerCase(),e=m.get(k)||{name:a.type,v:0};e.v+=a.balance;m.set(k,e)});
  const cats=[...m.values()].filter(c=>c.v>0).sort((x,y)=>y.v-x.v);
  const pos=cats.reduce((s,c)=>s+c.v,0);
  const svg=$('#donut'),lg=$('#legend'),cv=$('#catView');
  svg.replaceChildren();lg.replaceChildren();cv.replaceChildren();
  const NS='http://www.w3.org/2000/svg',R=70,W=28,C=2*Math.PI*R;
  const mk=(n,at)=>{const e=document.createElementNS(NS,n);for(const k in at)e.setAttribute(k,at[k]);return e};
  if(pos<=0){
    svg.append(mk('circle',{cx:100,cy:100,r:R,fill:'none',stroke:'#26262f','stroke-width':W}));
    cv.append(el('div','hint','No balances yet.'));
  }else{
    const g=mk('g',{transform:'rotate(-90 100 100)'}),labels=[],gap=cats.length>1?2:0;
    svg.append(g);let off=0;
    cats.forEach(c=>{
      const len=c.v/pos*C,pct=c.v/pos*100;
      g.append(mk('circle',{cx:100,cy:100,r:R,fill:'none',stroke:col(c.name),'stroke-width':W,'stroke-dasharray':Math.max(len-gap,.5)+' '+C,'stroke-dashoffset':-off}));
      if(!hide&&pct>=6){
        const ang=(off+len/2)/C*2*Math.PI-Math.PI/2;
        const t=mk('text',{x:100+R*Math.cos(ang),y:100+R*Math.sin(ang),'text-anchor':'middle','dominant-baseline':'central','font-size':11,'font-weight':700,fill:'#0a0a0e'});
        t.textContent=Math.round(pct)+'%';labels.push(t);
      }
      off+=len;
      const l=el('span'),sw=el('b');sw.style.background=col(c.name);l.append(sw,c.name);lg.append(l);
      const r=el('div','crow'),sb=el('b');sb.style.background=col(c.name);
      r.append(sb,el('span','cn',c.name),el('span','ca',money(c.v)),el('span','cp',hide?'':Math.round(pct)+'%'));cv.append(r);
    });
    labels.forEach(t=>svg.append(t));
    cv.append(el('div','hint','Tap to go back'));
  }
  $('#donutView').hidden=showList;$('#catView').hidden=!showList;
}
const toggleAlloc=()=>{showList=!showList;$('#donutView').hidden=showList;$('#catView').hidden=!showList};
$('#alloc').onclick=toggleAlloc;
$('#alloc').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleAlloc()}};
const tclose=()=>$('#tmodal').classList.remove('on');
const avail=()=>{const a=acc.find(x=>x.id===$('#from').value);$('#avail').textContent=a?'Available: '+money(a.balance):''};
function openTransfer(){
  if(acc.length<2){alert('Add at least 2 accounts first');return}
  for(const id of['#from','#to']){
    $(id).replaceChildren(...acc.map(a=>{const o=el('option',null,a.name+' ('+a.type+')');o.value=a.id;return o}));
  }
  $('#to').selectedIndex=1;$('#amt').value='';avail();
  $('#tmodal').classList.add('on');$('#amt').focus();
}
$('#xfer').onclick=openTransfer;
$('#from').onchange=avail;
$('#tcancel').onclick=tclose;
$('#tmodal').onclick=e=>{if(e.target.id==='tmodal')tclose()};
$('#amt').oninput=e=>e.target.setCustomValidity('');
$('#tform').onsubmit=e=>{
  e.preventDefault();
  const f=acc.find(x=>x.id===$('#from').value),t=acc.find(x=>x.id===$('#to').value),i=$('#amt');
  const amt=Math.round(parseFloat(i.value.replace(/,/g,''))*100)/100;
  let msg='';
  if(f===t)msg='Pick two different accounts';
  else if(!(amt>0))msg='Enter an amount above 0';
  else if(amt>f.balance)msg='Amount exceeds available balance';
  i.setCustomValidity(msg);
  if(msg){i.reportValidity();return}
  f.balance=Math.round((f.balance-amt)*100)/100;
  t.balance=Math.round((t.balance+amt)*100)/100;
  save();tclose();render();
};
$('#exp').onclick=async()=>{
  const blob=new Blob([JSON.stringify({app:'pixel-vault',v:1,accounts:acc},null,2)],{type:'application/json'});
  const f=new File([blob],'vault-backup-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('#imp').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const d=JSON.parse(await f.text()),list=Array.isArray(d)?d:d.accounts;
    if(!Array.isArray(list))throw 0;
    const ok=list.filter(x=>x&&x.id&&typeof x.name==='string'&&typeof x.type==='string'&&Number.isFinite(x.balance));
    if(!ok.length)throw 0;
    const m=new Map(acc.map(a=>[a.id,a]));
    ok.forEach(x=>m.set(String(x.id),{id:String(x.id),name:x.name.slice(0,40),type:x.type.slice(0,24),balance:x.balance}));
    acc=[...m.values()];save();render();alert(ok.length+' accounts imported');
  }catch(err){alert('Not a valid backup file')}
};
render();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));