// node shot.cjs WxH name "js to run" [delay ms] ...  несколько троек
const {chromium}=require('playwright');(async()=>{
const [vp,...rest]=process.argv.slice(2);const[w,h]=vp.split('x').map(Number);
const b=await chromium.launch();const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});const errs=new Set();
p.on('pageerror',e=>errs.add('ERR '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')errs.add('CON '+m.text().slice(0,300))});
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.waitForFunction('window.READY===true');
for(let i=0;i<rest.length;i+=3){const r=await p.evaluate(rest[i+1]).catch(e=>'EVAL '+e.message);if(typeof r==='string')console.log(r);await p.waitForTimeout(+rest[i+2]||400);await p.screenshot({path:rest[i]+'.png'})}
console.log([...errs].slice(0,8).join('\n')||'no errors');await b.close()})();
