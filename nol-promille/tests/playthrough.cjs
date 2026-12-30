// прогон всей игры настоящими кнопками: node monkey.cjs WxH seed skill
const {chromium}=require('playwright');(async()=>{const[w,h]=process.argv[2].split('x').map(Number),seed=+process.argv[3],skill=+process.argv[4];
const b=await chromium.launch();const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});const errs=new Set();p.on('pageerror',e=>errs.add('ERR '+e.message+(e.stack||'').split('\n').slice(1,3).join('|')));p.on('console',m=>{if(m.type()==='error')errs.add('CON '+m.text().slice(0,400))});
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.waitForFunction('window.READY===true');
const r=await p.evaluate(([seed,skill])=>{const log=[],R=rng(seed);requestAnimationFrame=()=>0;const stat={ovf:[],hits:0,modes:{},steps:0,minT:99};
 const click=id=>{const z=hits.find(q=>q.id===id);if(!z||!z.fn)return false;z.fn(z.x+z.w/2,z.y+z.h/2);stat.hits++;return true};
 const dtick=()=>{G.dt=.12;T+=.12;render();stat.modes[G.mode]=(stat.modes[G.mode]||0)+1;for(const z of hits)if(!z.sc&&(z.x<-1||z.y<-1||z.x+z.w>W+1||z.y+z.h>H+1))stat.ovf.push(G.mode+':'+z.id)};
 const any=f=>{const L=hits.filter(z=>z.fn&&!z.off&&!z.drag&&f(z));return L.length?L[Math.floor(R()*L.length)]:null};
 store.del('save');newGame();let guard=0,done=false,prev='',maxLines=0;const seen=[];
 while(guard++<60000&&!done){dtick();stat.steps++;const m=G.mode;if(m!==prev){seen.push(m+(m==='card'?S.night:''));prev=m}
  if(St.line&&['bar','date'].includes(m)){const tw=(port?W:404)-20-(St.line.who==='hero'?102:0);const n=wrap('t',St.line.text,m==='date'?W-20-(St.line.who==='hero'?102:0):tw).length;if(n>maxLines){maxLines=n;stat.long=St.line.text}}
  if(G.ov.length){const k=G.ov[G.ov.length-1].k;if(k==='tree')click('wt');if(k==='shop'&&R()<.6){const z=any(q=>q.id.startsWith('sh.'));if(z)z.fn()}if(k==='call'){const z=any(q=>q.id.startsWith('cl.'));if(z){z.fn();continue}}if(k==='book'){const z=any(q=>q.id.startsWith('bk')||q.id.startsWith('fl'));if(z)z.fn()}if(k==='people'){const z=any(q=>q.id.startsWith('pp'));if(z)z.fn();dtick()}if(R()<.5&&G.ov.length)closeOv();continue}
  if(m==='title'){done=true;break}
  if(m==='creator'){for(let i=0;i<40;i++){const z=any(q=>!['cr.ok','cr.n'].includes(q.id));z.fn(z.x+1,z.y+1);dtick()}G.cr.h.name='Рита';dtick();click('cr.ok');continue}
  if(m==='ask'){if(R()<.7&&!store.get('own'))click('a1');else click(R()<.8?'a1':'a3');continue}
  if(m==='home'){if(!S.watered){openOv('tree');continue}if(R()<.5){openOv(pick(R,['news','phone','shop','people','menu','music']));continue}if(S.night===3&&!S.dated&&ROMANCE.some(canDate)){openOv('call',{L:ROMANCE.filter(canDate)});continue}if(R()<.3)click('hm'+(S.night===3?7:6));continue}
  if(m==='tally'){if(T-G.t>1.6)click('ta');continue}
  if(m==='bar'&&St.ev&&St.ev.t==='order'){ if(R()<.05){openOv(R()<.5?'book':'people',{id:S.cur});continue}
    if(St.tech){const d=TECH[St.tech.k],q=(T-St.tech.t)/d.d;if(q>.62)click('stop');continue}
    if(!St.wantId){St.wantId=R()<skill?wantRecipe(St.ev.want)||(S.f.ripe?'whsour':'daiquiri'):Object.keys(REC)[Math.floor(R()*30)];St.junk=0}St.pin=St.wantId;dtick();
    if(R()>skill&&St.junk++<6){const z=any(q=>/^(ing|gl|d\.|jig|tab|ice|mud|t\.)/.test(q.id));if(z)z.fn();continue}
    const ns=nextStep(REC[St.pin],St.glass);if(hintId&&click(hintId)){if(hintId==='serve'||ns[0]==='serve'){St.wantId=null}}else{stat.stuck=(stat.stuck||0)+1;if(stat.stuck>400){log.push('застрял '+JSON.stringify(ns)+St.pin);break}click('serve')||click('undo');St.wantId=null}
    if(St.glass&&volOf(St.glass)>0&&R()<(1-skill)*.05){click('serve');St.wantId=null}continue}
  if(St.ev&&St.ev.t==='choice'){const op=St.ev.opts.map((o,i)=>o.open?i:-1).filter(i=>i>=0),lv=op.filter(i=>St.ev.opts[i].love);const i=lv.length&&R()<.8?lv[0]:op[Math.floor(R()*op.length)];click('ch'+i)||log.push('нет кнопки выбора');continue}
  if(m==='end'&&!G.end.ep[G.i])click('fin');else if(hits.some(z=>z.id==='tap'))click('tap');else if(G.enter)G.enter();
  if(R()<.004&&m==='bar'){/* перезагрузка посреди сцены */const e0=JSON.stringify([St.ev&&St.ev.t,St.line&&St.line.text,S.money,S.rel]);const sv=store.get('save');resume(sv);const e1=JSON.stringify([St.ev&&St.ev.t,St.line&&St.line.text,S.money,S.rel]);if(e0!==e1&&St.ev&&e0.slice(2,8)!=='served'&&St.ev.t!=='enter')stat.reload=(stat.reload||0)+1,log.push(e0.slice(0,160)+' => '+e1.slice(0,160))}
 }
 stat.ovf=[...new Set(stat.ovf)].slice(0,20);return JSON.stringify({done,seen:seen.join(' '),end:Object.keys(META.ends),stats:S.stats,money:S.money,love:S.f.love,dated:S.dated,exam:S.f.exam,truth:S.f.truth,fee:S.f.fee,friends:S.f.friends,used:S.f.usedlemon,maxLines,...stat,log:log.slice(0,6)})},[seed,skill]).catch(e=>'EVAL '+e.message);
console.log(process.argv.slice(2).join(' '),r,[...errs].slice(0,5).join('\n')||'без ошибок');await b.close()})();
