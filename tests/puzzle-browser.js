// Pagina Puzzle in un browser vero: le prove di Puzzlaser più quelle dell'innesto in LaserKit.
//  1. SVG e DXF esportati hanno le stesse misure e gli stessi tracciati
//  2. i comandi dell'interfaccia fanno quello che devono
const C = require('../scripts/sorgenti.js').load().Core, fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

/* ---- 1. Esportazioni ---- */
const D={type:'classic',w:200,h:150,cols:6,rows:4,diameter:200,rings:3,sectors:6,hub:28,hole:8,adaptive:true,pieces:30,regular:50,band:42,breaks:15,symmetry:true,engrave:true,hexEdge:'trim',hexRegular:false,radius:4,tabStyle:'classic',tabSize:20,jitter:4,seed:42,wall:2,frame:true,frameW:12,base:true,kerfOn:false,kerf:.15,kerfMode:'single',clearance:.05,spacing:3,numbers:true,numSize:5,startTabs:true,stCount:'4',stSide:'top',stAlign:'center',stDir:'alt'};
// parser DXF indipendente: lunghezza e ingombro per livello
function dxf(t){const l=t.trim().split(/\r?\n/);if(l.length%2)throw 'righe dispari';const g=[];for(let i=0;i<l.length;i+=2)g.push([+l[i],l[i+1]]);if(g.at(-1)[1]!=='EOF')throw 'EOF';
const E=[];let P=null,V=null;for(const [c,v] of g){if(c===0){if(v==='POLYLINE'){P={v:[],c:0,layer:''};E.push(P);V=null}else if(v==='VERTEX'){V={b:0};P.v.push(V)}else if(v==='SEQEND'){P=null;V=null}continue}if(!P)continue;if(V){if(c===10)V.x=+v;if(c===20)V.y=+v;if(c===42)V.b=+v}else{if(c===8)P.layer=v;if(c===70)P.c=+v&1}}
const R={len:{},box:[1e9,1e9,-1e9,-1e9],n:E.length};for(const p of E){const n=p.v.length;for(let i=0;i<(p.c?n:n-1);i++){const a=p.v[i],b=p.v[(i+1)%n],d=Math.hypot(b.x-a.x,b.y-a.y);let L=d;if(a.b){const th=4*Math.atan(a.b),r=d/2/Math.sin(Math.abs(th)/2);L=r*Math.abs(th);
 const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,s=a.b*d/2;const q=[mx+(b.y-a.y)/d*s,my-(b.x-a.x)/d*s];R.box=[Math.min(R.box[0],q[0]),Math.min(R.box[1],q[1]),Math.max(R.box[2],q[0]),Math.max(R.box[3],q[1])]}
R.len[p.layer]=(R.len[p.layer]||0)+L;R.box=[Math.min(R.box[0],a.x),Math.min(R.box[1],a.y),Math.max(R.box[2],a.x),Math.max(R.box[3],a.y)]}}return R}
const out=[];for(const type of ['classic','hex','natural','circular','celtic','voronoi'])for(const k of [0,1,2])for(const tabsOn of [false,true]){const p={...D,startTabs:tabsOn,frame:!tabsOn||k!==1,type:type==='natural'?'hex':type,hexEdge:type==='natural'?'natural':'trim',kerfOn:k>0,kerfMode:k===2?'separate':'single'};const d=C.compose(C.generate(p)),r=dxf(C.toDXF(d));
out.push({n:type+k+(tabsOn?' tasselli':''),W:d.W,H:d.H,len:r.len,svg:C.toSVG(d),box:r.box.map(v=>+v.toFixed(3)),num:r.n,items:d.items.length})}
const exportPage = ('<body><pre id=o></pre><script>const T='+JSON.stringify(out)+`;let s='',ko=0;for(const t of T){const d=document.createElement('div');d.innerHTML=t.svg.replace(/^<\\?.*\\n/,'');document.body.append(d);const v=d.querySelector('svg');const bb=v.getBBox();const px=v.getBoundingClientRect();const L={};d.querySelectorAll('g').forEach(g=>{L[g.id]=[...g.querySelectorAll('path')].reduce((a,p)=>a+p.getTotalLength(),0)});
let e=0;for(const k in t.len)e=Math.max(e,Math.abs(t.len[k]/L[k]-1));const mm=px.width/96*25.4;const bad=e>2e-3||Math.abs(mm-t.W)>.05||Math.abs(bb.x+bb.width-t.box[2])>.02||Math.abs(bb.x-t.box[0])>.02||Math.abs(bb.height-(t.box[3]-t.box[1]))>.02||Object.keys(t.len).length!=Object.keys(L).length||t.num!=t.items;ko+=bad;s+=(bad?'KO ':'ok ')+t.n+' foglio '+t.W.toFixed(2)+'x'+t.H.toFixed(2)+' svg reale '+mm.toFixed(2)+'mm box svg '+[bb.x,bb.y,bb.width,bb.height].map(x=>x.toFixed(2))+' dxf '+t.box+' scarto lungh '+(e*100).toFixed(3)+'%\\n';d.remove()}document.getElementById('o').textContent=s+'KO='+ko;</script>`);

/* ---- 2. Interfaccia ---- */
let h = fs.readFileSync(path.join(root, 'LaserKit.html'), 'utf8');
h=h.replace(/<\/body>\s*<\/html>\s*$/,()=>`<script>
const R=[],$=i=>document.getElementById(['dlg','lang','reset','svg','dxf','help','theme'].includes(i)?i:'pz_'+i),QA=s=>['view','side','info','foot','busy'].flatMap(i=>[...$(i).querySelectorAll(s)]),Q=s=>QA(s)[0]||document.querySelector(s),w=ms=>new Promise(r=>setTimeout(r,ms)),T=(n,c)=>R.push((c?'ok ':'KO ')+n);
window.onerror=(m)=>R.push('KO errore '+m);const dl=[];const oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){dl.push(this.download)};
delete window.showSaveFilePicker;delete window.showOpenFilePicker;const set3=f=>{menu('export');document.querySelector('#fileList [data-format='+f+']').click()},go=v=>{const e=document.getElementById('page');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},menu=k=>{document.getElementById('fileMenu').click();document.querySelector('#fileList [data-do='+k+']').click()},no3=async()=>{const a=document.getElementById('ask');for(let i=0;i<30&&!a.open;i++)await w(10);const b=a.querySelector('[data-answer=no]');if(b)b.click();await w(20)};
const set=(id,v,ev='input')=>{const e=$(id);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event(ev,{bubbles:true}))};
(async()=>{const res=()=>$('res').textContent,conc=()=>$('h__conc').textContent;
console.warn=m=>R.push('KO '+m);set('lang','it','change');go('puzzle');await w(400);T('si apre la pagina Puzzle, le altre spariscono',!$('view').hidden&&['view','side','info','foot'].every(i=>document.getElementById(i).hidden)&&document.getElementById('page').value==='puzzle');
T('si parte dal 3D',$('cv').hidden&&!$('gl').hidden&&!$('tools').hidden&&$('zoom').hidden);
{const say=()=>$('stMsg').textContent,x=$('explode');x.value=100;x.dispatchEvent(new Event('input'));for(const k of ['front','top','3q'])Q('[data-look="'+k+'"]').click();set('marks',false,'change');set('skin','walnut','change');T('aspetto in comune',document.getElementById('skin').value==='walnut');set('skin','birch','change');set('marks',true,'change');
for(const [a,b] of [['f_base',true],['f_numbers',true],['f_startTabs',true]]){set(a,b,'change');await w(250)}dl.length=0;for(const f of ['stl','scad','step'])set3(f);T('puzzle in 3D esportato: '+dl,dl.length===3&&dl.every(x=>/^laserkit_puzzle_classico_42\\.(stl|scad|step)$/.test(x)));set('f_T',5,'change');await w(200);T('spessore in comune',JSON.parse(localStorage.getItem('laserkit-1')).saved.trex.T===5);set('f_T',3,'change');x.value=0;x.dispatchEvent(new Event('input'));dl.length=0;
document.getElementById('reset').click();await w(200);Q('[data-view=lines]').click();await w(100);T('tracciati',!$('cv').hidden&&$('gl').hidden&&!$('zoom').hidden)}
T('kerf disabilitato all avvio',$('s_kerf').disabled&&$('f_kerf').disabled);
set('f_kerfOn',true,'change');await w(400);T('interruttore abilita il cursore',!$('s_kerf').disabled);
set('s_kerf',.3);await w(400);T('kerf linea unica cambia il foglio',res().includes('224,3 × 174,3'));
Q('[data-v=separate]').click();await w(600);T('pezzi separati',!$('w_clearance').hidden&&!res().includes('224,3 × 174,3'));
set('f_kerfOn',false,'change');await w(400);T('kerf spento torna nominale',res().includes('224 × 174'));
for(const [r,f] of [[0,12],[10,12],[10,25.5],[25,5]]){set('f_radius',r);set('f_frameW',f);await w(400);R.push('-- '+r+'/'+f+': '+conc())}
set('f_radius',4);set('f_frameW',12);
$('auto').click();set('f_cols',8);await w(400);T('manuale: in sospeso, non ricalcola',$('side').classList.contains('pending')&&res().startsWith('Pezzi24'));
$('recalc').click();await w(100);T('Ricalcola applica',!$('side').classList.contains('pending')&&res().startsWith('Pezzi32'));
$('auto').click();const s=$('f_seed').value;$('vary').click();await w(200);T('nuova variante',$('f_seed').value!==s);
set('f_cols',999);T('valore fuori limite segnalato',$('f_cols').parentNode.classList.contains('bad'));set('f_cols',999,'change');await w(900);T('riportato al limite',$('f_cols').value==='40');
T('numeri spenti: cursore disabilitato',$('s_numSize').disabled&&!$('lay').textContent.includes('Numeri'));set('f_numbers',true,'change');await w(900);T('numeri accesi: livello presente',!$('s_numSize').disabled&&$('lay').textContent.includes('Numeri'));
for(const t of ['hex','circular','celtic','voronoi','classic']){Q('[data-k=type][data-v='+t+']').click();await w(900);T('tipo '+t+' '+[...QA('#pz_chk b')].map(b=>b.textContent).join(', '),!Q('#pz_chk .err'))}
T('tasselli spenti in partenza',!$('f_startTabs').checked&&Q('[data-k=stDir]').disabled);
set('f_startTabs',true,'change');await w(400);const chk=()=>$('chk').textContent;T('tasselli: 4 su 4',chk().includes('4 tasselli di partenza su 4')&&$('w_stSide').hidden&&Q('[data-k=stCount][data-v="4"]').getAttribute('aria-checked')==='true');
Q('[data-k=stCount][data-v="2"]').click();await w(400);T('tasselli: 2 su 2, lato visibile',chk().includes('2 tasselli di partenza su 2')&&!$('w_stSide').hidden);
T('tasselli: scelta salvata',JSON.parse(localStorage.getItem('laserkit-puzzle')).P.stCount==='2');
set('f_frameW',3);await w(400);T('tasselli: cornice stretta segnalata',chk().includes('Manca spazio'));set('f_frameW',12);
set('f_frame',false,'change');await w(400);T('tasselli senza cornice: foglio più grande',!res().includes('200 × 150 mmFoglio200 × 150')&&$('h__start').textContent.startsWith('Senza cornice'));set('f_frame',true,'change');await w(400);
set3('svg');set3('dxf');T('export '+dl.join(' '),dl.length===2);
$('help').click();T('guida',$('dlg').open);$('dlg').close();
$('lang').focus();set('lang','en','change');T('inglese: pannelli e guida',document.documentElement.lang==='en'&&$('recalc').textContent.trim()==='Recalculate'&&$('res').textContent.includes('Sheet')&&!$('dlg').querySelector('div[lang=en]').hidden&&$('dlg').querySelector('div[lang=it]').hidden);
{const c=document.createElement('canvas');c.width=400;c.height=300;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,400,300);g.lineWidth=12;g.strokeRect(30,30,340,240);g.strokeRect(150,100,100,100);
const bl=await new Promise(r=>c.toBlob(r)),drop=async(b,n,ty)=>{const d=new DataTransfer();d.items.add(new File([b],n,{type:ty}));document.dispatchEvent(new DragEvent('drop',{dataTransfer:d,cancelable:true}));for(let i=0;i<200&&$('h__img').textContent!==n&&!$('stMsg').textContent.includes('non leggibile');i++){await w(50);await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)})}await w(600)};
const no=()=>!Q('#pz_chk .err'),lay=()=>$('lay').textContent,clickAt=(u,v)=>{const r=$('cv').getBoundingClientRect();const o={pointerId:1,bubbles:true,clientX:r.left+u,clientY:r.top+v};$('cv').setPointerCapture=()=>{};$('cv').dispatchEvent(new PointerEvent('pointerdown',o));$('cv').dispatchEvent(new PointerEvent('pointerup',o))};
set('lang','it','change');$('reset').click();await w(300);
T('immagine spenta: comandi nascosti',$('w_imgThr').hidden&&$('w__img').hidden&&!lay().includes('Disegno'));
set('f_imgOn',true,'change');await w(300);T('accesa senza immagine: invito a sceglierla',!$('w__img').hidden&&$('h__img').textContent.startsWith('Formati')&&$('w_imgThr').hidden&&no());
await drop(bl,'prova.png','image/png');T('immagine trascinata: sagoma e disegno',$('h__img').textContent==='prova.png'&&!$('w_imgMargin').hidden&&lay().includes('Disegno')&&no()&&/200 × 14[45]/.test(res()));
T('immagine salvata',!!localStorage.getItem('laserkit-puzzle-img'));
const P0=()=>JSON.parse(localStorage.getItem('laserkit-puzzle')).P,cr=$('cv').getBoundingClientRect();$('fit').click();await w(200);
$('voidPick').click();clickAt((22+cr.width)/2,(22+34+cr.height-0)/2);await w(600);T('clic: zona chiusa svuotata',P0().imgVoids.split(';').filter(Boolean).length===1&&no());
clickAt((22+cr.width)/2,(22+34+cr.height-0)/2);await w(600);T('secondo clic: zona riempita',P0().imgVoids==='');
clickAt(40,(22+34+cr.height)/2);await w(600);T('clic fuori: nessun effetto, con avviso',P0().imgVoids===''&&$('stMsg').textContent.includes('zona bianca'));$('voidPick').click();
set('f_imgArt',false,'change');await w(500);T('solo sagoma: niente disegno',!lay().includes('Disegno')&&no());set('f_imgArt',true,'change');
Q('[data-k=imgFrame][data-v=rect]').click();await w(500);T('cornice rettangolare',$('h__conc').textContent.includes('segue la figura')&&!$('w_radius').hidden&&no());
Q('[data-k=type][data-v=celtic]').click();await w(900);T('celtico: solo incisione',$('w_imgMargin').hidden&&!$('w_imgScale').hidden&&!$('w__noshape').hidden&&$('h__noshape').textContent.includes('non è possibile creare la sagoma')&&Q('[data-k=imgUse][data-v=shape]').disabled&&lay().includes('Disegno')&&no());
Q('[data-k=type][data-v=circular]').click();await w(700);T('cerchio: avviso sulla sagoma',!$('w__noshape').hidden&&no());
Q('[data-k=type][data-v=voronoi]').click();await w(700);T('voronoi: avviso sparito',$('w__noshape').hidden&&!Q('[data-k=imgUse][data-v=shape]').disabled);
set('f_startTabs',true,'change');await w(800);T('tasselli con la sagoma',/\\d tasselli di partenza su 4/.test($('chk').textContent)&&!$('w_stCount').hidden&&no());
{const sec=n=>Q('.sec[data-s="'+n+'"]'),f=sec('Suddivisione').querySelector('.fold');f.click();T('tendina: chiusa e ricordata',sec('Suddivisione').classList.contains('closed')&&!$('f_pieces').offsetParent&&f.getAttribute('aria-expanded')==='false'&&JSON.parse(localStorage.getItem('laserkit-1')).ui.closed.includes('Suddivisione'));
f.click();T('tendina: riaperta',!sec('Suddivisione').classList.contains('closed')&&!!$('f_pieces').offsetParent);
T('tendina su ogni sezione',[...QA('.sec[data-s]')].every(s=>s.querySelector('.fold svg')));
sec('Numeri sui pezzi').querySelector('.fold').click();set('f_numbers',true,'change');await w(700);T('accendere una sezione chiusa la apre',!sec('Numeri sui pezzi').classList.contains('closed'));set('f_numbers',false,'change');await w(500)}
{const old=$('f_seed').value;$('best').click();await w(60);T('ricerca: finestra che blocca il programma',$('busy').matches(':modal')&&$('busy').textContent.includes('senza toccare nulla'));const bars=[];for(let i=0;i<400&&$('busy').open;i++){bars.push(+$('busyBar').getAttribute('aria-valuenow'));await w(60)}T('barra che avanza',bars.every((v,i)=>!i||v>=bars[i-1])&&bars.at(-1)>bars[0]&&!$('busy').open);const m=$('stMsg').textContent;T('ricerca finita: '+m,/Trovata una variante|nessuna è migliore/.test(m)&&(($('f_seed').value!==old)===/Trovata/.test(m))&&no());
$('best').click();await w(100);$('busyStop').click();for(let i=0;i<100&&$('busy').open;i++)await w(50);T('ricerca fermata dal pulsante',!$('busy').open&&/Trovata una variante|nessuna è migliore/.test($('stMsg').textContent)&&no());
set('s_wall',3);await w(900)}
{const out=[];const B2=Blob;window.Blob=function(a,o){out.push(a[0]);return new B2(a,o)};dl.length=0;menu('save');set3('svg');window.Blob=B2;const prj=JSON.parse(out[0]);
T('progetto salvato '+dl[0],/^puzzle_voronoi_\\d+\\.puzzlaser$/.test(dl[0])&&prj.app==='Puzzlaser'&&prj.settings.wall===3&&prj.image.src.startsWith('data:image/png'));
$('reset').click();await w(300);localStorage.removeItem('laserkit-puzzle-img');document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true}));T('Ctrl+S salva il puzzle',/\\.puzzlaser$/.test(dl.at(-1)));T('ripristinato prima di riaprire',$('f_wall').value==='2');
const load=async x=>{const d=new DataTransfer();$('stMsg').textContent='';d.items.add(new File([x],'mio.puzzlaser'));document.dispatchEvent(new DragEvent('drop',{dataTransfer:d,cancelable:true}));await no3();for(let i=0;i<400&&!/progetto/i.test($('stMsg').textContent);i++){await new Response(new Blob(['x'.repeat(2e5)])).arrayBuffer();await w(2)}await w(200)};
await load(out[0]);const o2=[];window.Blob=function(a,o){o2.push(a[0]);return new B2(a,o)};set3('svg');window.Blob=B2;T('progetto riaperto: stesso identico puzzle',o2[0]===out[1]&&$('h__img').textContent==='prova.png'&&!!localStorage.getItem('laserkit-puzzle-img'));
await load('{"app":"altro"}');T('file estraneo rifiutato',$('stMsg').textContent.includes('non è un progetto')&&$('f_wall').value==='3');
await load(JSON.stringify({app:'Puzzlaser',format:99,settings:{}}));T('progetto più recente rifiutato: '+$('stMsg').textContent,$('stMsg').textContent.includes('più recente'));
await load(JSON.stringify({app:'Puzzlaser',format:1,settings:{type:'inventato',cols:1e9,w:'x',tabStyle:'<b>',wall:2.5,rows:3.4},image:{src:'https://example.com/a.png'}}));T('valori non validi corretti',$('f_cols').value==='40'&&$('f_w').value==='200'&&$('f_wall').value==='2.5'&&$('f_rows').value==='3'&&Q('[data-k=type][data-v=classic]').getAttribute('aria-checked')==='true'&&no()&&!localStorage.getItem('laserkit-puzzle-img'));
await load(out[0]);}
await drop(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg>']),'tondo.svg','image/svg+xml');T('SVG letto',$('h__img').textContent==='tondo.svg'&&no()&&res().includes('200 × 200')===false&&lay().includes('Disegno'));
await drop(new Blob(['testo qualsiasi']),'rotta.png','image/png');T('file non valido segnalato',$('stMsg').textContent==='Immagine non leggibile'&&$('h__img').textContent==='tondo.svg');
const SV0=[];const B1=Blob;window.Blob=function(a,o){SV0.push(a[0]);return new B1(a,o)};set3('svg');set3('dxf');window.Blob=B1;T('disegno nei file esportati',SV0[0].includes('id="DISEGNO"')&&SV0[0].includes('evenodd')&&SV0[1].includes('DISEGNO'));
set('lang','en','change');await w(200);{const m=['form','info'].map(i=>$(i).innerText).join(' ').match(/\\b(immagine|sagoma|disegno|margine|fessure|vuot[oi]|ritagli|soglia|pezzo|figura)\\b/i);T('inglese con immagine'+(m?': resta '+m[0]:''),!m)}
$('reset').click();await w(400);T('ripristina spegne l immagine',!$('f_imgOn').checked&&!lay().includes('Drawing'));}
const IT=/\\b(pezz[io]|tagli[oe]?|incastr[io]|cornice|bordo|raccord[io]|larghezza|altezza|nessun[ao]?|foglio|livell[io]|dimensione|spessore|numeri|gioco|raggio)\\b/i;
for(const ty of ['classic','hex','circular','celtic','voronoi']){Q('[data-k=type][data-v='+ty+']').click();for(const st of ['classic','none']){Q('[data-v='+st+'][data-k=tabStyle]').click();set('f_radius',40);set('f_kerfOn',st==='none','change');await w(700);const tx=['form','info','stMsg','view'].map(i=>$(i).innerText).join(' ')+[...QA('[title],[aria-label]')].map(e=>(e.title||'')+' '+(e.getAttribute('aria-label')||'')).join(' ');const m=tx.match(IT);T('inglese '+ty+'/'+st+(m?': resta "'+m[0]+'"':''),!m)}}
const SV=[];const B0=Blob;window.Blob=function(a,o){SV.push(a[0]);return new B0(a,o)};dl.length=0;set3('svg');set3('dxf');T('export in inglese '+dl.join(' '),SV[0].includes('INNER_CUT')&&SV[1].includes('INNER_CUT')&&!SV.join('').includes('TAGLIO_')&&/laserkit_puzzle_(classic|voronoi)/.test(dl[0]));
set('lang','it','change');T('ritorno all italiano',$('recalc').textContent.trim()==='Ricalcola'&&$('res').textContent.includes('Foglio'));
$('reset').click();await w(300);T('ripristina',$('f_cols').value==='6'&&!$('f_startTabs').checked);
{const bed=()=>JSON.parse(localStorage.getItem('laserkit-1')).saved,main=i=>document.getElementById(i),chk=()=>$('chk').textContent;
T('entra nella macchina',chk().includes('Entra nella macchina'));set('f_bedW',190);await w(300);T('entra solo girato',chk().includes('girato'));set('f_bedH',150);await w(300);T('troppo grande per la macchina',chk().includes('Più grande della macchina'));
go('box');await w(900);T('le altre pagine tornano',$('view').hidden&&!main('view').hidden&&document.getElementById('page').value==='box');T('area di lavoro in comune',main('f_bedW').value==='190'&&main('f_bedH').value==='150');
const sv=main('f_width').value;go('puzzle');await w(200);document.dispatchEvent(new KeyboardEvent('keydown',{key:'n'}));await w(200);const s1=$('f_seed').value;go('box');await w(400);document.dispatchEvent(new KeyboardEvent('keydown',{key:'n'}));await w(100);go('puzzle');await w(200);T('tasti attivi solo sulla propria pagina',$('f_seed').value===s1&&s1!=='42');
go('box');await w(300);set('f_bedW',600);await w(300);{const e=main('f_bedW'),h=main('f_bedH');e.value=600;e.dispatchEvent(new Event('change'));h.value=400;h.dispatchEvent(new Event('change'));await w(400)}
{const d=new DataTransfer();d.items.add(new File([JSON.stringify({app:'Puzzlaser',format:1,settings:{type:'hex',cols:5}})],'x.puzzlaser'));document.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}));await no3();for(let i=0;i<400&&!/progetto/i.test($('stMsg').textContent);i++){await new Response(new Blob(['x'.repeat(2e5)])).arrayBuffer();await w(2)}await w(200);T('progetto di Puzzlaser trascinato da un altra pagina',!$('view').hidden&&$('f_cols').value==='5'&&Q('[data-k=type][data-v=hex]').getAttribute('aria-checked')==='true'&&$('f_bedW').value==='600')}
T('pagina ricordata',JSON.parse(localStorage.getItem('laserkit-1')).ui.puzzle===true);T('scatola invariata',main('f_width').value===sv);document.querySelector('header').style.width='';T('barra in alto senza sbordare',document.querySelector('header').scrollWidth<=innerWidth);const th=document.documentElement.dataset.theme;$('theme').click();T('tema',document.documentElement.dataset.theme!==th);
const lab=QA('.f[id]').map(e=>e.id.slice(5)),miss="type,w,h,cols,rows,diameter,rings,sectors,hub,hole,adaptive,pieces,regular,band,breaks,symmetry,engrave,hexEdge,hexRegular,radius,tabStyle,tabSize,jitter,seed,wall,frame,frameW,base,kerfOn,kerf,kerfMode,clearance,spacing,numbers,numSize,startTabs,stCount,stSide,stAlign,stDir,imgOn,imgUse,imgArt,imgThr,imgInv,imgScale,imgMargin,imgGap,imgThin,imgSmooth,imgMin,imgFrame,imgVoids".split(',').filter(k=>!lab.includes(k)&&!$('f_'+k)&&!['imgVoids'].includes(k));T('ogni impostazione di Puzzlaser ha il suo comando'+miss,!miss.length)}
const o=document.createElement('pre');o.id='OUT';o.textContent='\\n'+R.join('\\n')+'\\n';document.body.append(o)})()</`+`script></body></html>`);

/* ---- Esecuzione ---- */
(async () => {
  const chrome = require('./chrome.js').group(2); let bad = 0;
  await Promise.all([['esportazioni', exportPage, { id: 'o', ends: 'ok ' }], ['interfaccia', h, {}]].map(async ([name, html, options]) => {
    const text = await chrome.run(name, html, options).catch(e => 'KO ' + e.message), rows = text.split('\n').filter(x => /^(ok|KO) /.test(x)), wrong = rows.filter(x => x.startsWith('KO')); if (!rows.length) wrong.push('KO nessun risultato');
    console.log(`Puzzle, ${name}: ${rows.length - rows.filter(x => x.startsWith('KO')).length} prove superate, ${wrong.length} fallite`); wrong.forEach(x => console.log('  ' + x)); bad += wrong.length;
  }));
  chrome.close(); process.exit(bad ? 1 : 0);
})();
