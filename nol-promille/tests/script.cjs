const fs=require('fs'),D=__dirname+'/../';
const src=['00_data','10_story','11_love','20_core'].map(f=>fs.readFileSync(D+'src/'+f+'.js','utf8').replace(/^'use strict';/,'')).join('\n');
const A=JSON.parse(fs.readFileSync(D+'assets/atlas.json'));
new Function('A',src+`;globalThis.X={parseScript,NIGHTS,LOVE_FRI,DATES,WHO,REC,HERO0,slur,MORE,TALK,GUEST,TEMPER,HAIR,FIT,WEAR,EARS,MARKS,BEARD,run,compile,ownVisit,freeShift,finale,beforeFriday,newState,sub,get S(){return S},set S(v){S=v},txt}`)(A);
var {parseScript,NIGHTS,LOVE_FRI,DATES,REC}=X; let bad=[];
const ex={}; for(const k in A.chars) ex[k]=new Set(Object.keys(A.chars[k].face).map(x=>x.replace(/\d$/,'')));
const HX={norm:1,smile:1,warm:1,dead:1,wow:1,sad:1,sharp:1,laugh:1,shy:1};
let say=0,ord=0,chars=0; const gl=new Set(Object.keys(A.fonts.t.g)); const miss=new Set();
const chk=(t)=>{for(const c of t) if(!gl.has(c)&&c!=='%') miss.add(c)};
function walk(ns,w){for(const n of ns){ if(n.t==='say'){say++;chars+=n.text.length;chk(n.text);if(n.who==='hero'||n.who==='own'){if(!HX[n.ex]&&n.ex)bad.push([w,n.who,n.ex])}else if(n.who&&!ex[n.who].has(n.ex))bad.push([w,n.who,n.ex,n.text])}
 if(n.t==='order'){ord++;for(const x of n.want.split(',')){const y=x.replace('+egg','');if(!REC[y]&&!y.startsWith('tag:')&&y!=='any')bad.push([w,'want',x])} for(const[a,b]of n.alt){a.forEach(z=>REC[z]||bad.push([w,'alt',z]));walk(b,w)} if(!n.sec.ok||!n.sec.mid||!n.sec.bad)bad.push([w,'sec',n.id]);Object.values(n.sec).forEach(b=>walk(b,w))}
 if(n.t==='if'){walk(n.a,w);walk(n.b,w)} if(n.t==='choice')n.opts.forEach(o=>{chk(o.text);walk(o.body,w)})}}
NIGHTS.forEach((n,i)=>{const b=ord;walk(parseScript(n.text),'night'+i);console.log(n.day,ord-b,'orders')});
for(const k in LOVE_FRI)walk(parseScript(LOVE_FRI[k]),'fri '+k); for(const k in DATES)walk(parseScript(DATES[k].t),'date '+k);
for(const k in X.MORE){X.MORE[k].ex.forEach(e=>ex[k].has(e)||bad.push(['more',k,e]))} for(const k in X.TALK)X.TALK[k].forEach(([e])=>ex[k].has(e)||bad.push(['talk',k,e]));
for(const k in X.GUEST)X.GUEST[k].fav.forEach(f=>REC[f]||bad.push(['fav',k,f]));
for(const t in X.TEMPER){X.S=X.newState();X.S.own={name:'Рем',sex:1,temper:t,fav:'sour'};walk(parseScript(X.ownVisit(0)),'own');walk(parseScript(X.ownVisit(1)),'own')}
const at=A.hero.at; for(const[l,p]of[[X.HAIR,'hf.'],[X.WEAR,'w.'],[X.EARS,'a.']])l.forEach(([k])=>k&&(at[p+k]||(k==='buzz'&&['f','m','b'].every(q=>at[p+k+'.'+q]))||bad.push(['layer',p+k])));
console.log({say,ord,chars,bad,miss:[...miss].join('')});
for(const id of Object.keys(X.GUEST))for(const l of [1,2,3])console.log(id,l,X.slur(id,'Знаете, я двадцать лет хожу этой дорогой один, и ничего не меняется.',l));
// симуляция ночей случайными ответами
function sim(seed,q){X.S=X.newState();X.S.seed=seed;X.S.own={name:'Рем',sex:0,temper:'shy',fav:'sour'};let r=((a)=>()=>{a=(a*16807)%2147483647;return a/2147483647})(seed);let nO=0;
 for(let n=0;n<5;n++){if(n==4)X.beforeFriday();X.S.night=n;const g=X.run(X.compile(NIGHTS[n].text));let v;for(;;){const e=g.next(v);v=undefined;if(e.done)break;const y=e.value;if(y.t==='enter')X.S.cur=y.who;if(y.t==='choice'){const op=y.opts.map((o,i)=>o.open?i:-1).filter(i=>i>=0);v=op[Math.floor(r()*op.length)]}
  if(y.t==='order'){nO++;v={kind:r()<q?'perfect':r()<.6?'ok':r()<.7?'mid':'bad',rec:null,score:90,grams:16,lemon:1}} if(y.t==='say'&&/undefined|NaN|[<>|%]/.test(y.text))console.log('!!',y.text)} X.S.money+=90;X.S.tree++; X.S.dr={}}
 return [X.finale(),X.S.money,nO,JSON.stringify(X.S.rom),X.S.f.exam,X.S.f.truth]}
for(let i=1;i<9;i++)console.log(sim(i*991,i/9).join(' '));
X.S.own={name:'Рем',sex:0,temper:'bold',fav:'sour'};let g=X.freeShift(5),v,k=0;for(;;){const e=g.next(v);v=undefined;if(e.done)break;if(e.value.t==='choice')v=0;if(e.value.t==='order')v={kind:'ok',grams:18,score:85};if(e.value.t==='say'&&k++<14)console.log(e.value.who,':',e.value.text)}
