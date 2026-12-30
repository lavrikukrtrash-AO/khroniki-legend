const fs=require('fs'),D=__dirname+'/../';
const src=['00_data','10_story','11_love','20_core','22_mix'].map(f=>fs.readFileSync(D+'src/'+f+'.js','utf8').replace(/^'use strict';/,'')).join('\n');
new Function(src+`;globalThis.X={REC,judge,perfectGlass,bestRecipe,grams,NIGHTS,parseScript,newGlass,scoreRecipe}`)();
const{REC,judge,perfectGlass,bestRecipe}=X;let bad=0;const T=(n,c)=>{if(!c){bad++;console.log('FAIL',n)}};
for(const id in REC){const g=perfectGlass(id);const j=judge(id,g);T(id+' '+JSON.stringify(j),j.kind==='perfect'&&j.score===100);T('best '+id+bestRecipe(g).id,bestRecipe(g).id===id);
 // ближайший соседний рецепт не засчитывается
 for(const o in REC)if(o!==id){const k=judge(o,g).kind;if(k==='perfect'||k==='ok')console.log('путается',o,'<-',id,k,judge(o,g).score)}}
let g=perfectGlass('negroni');g.mix.gin=40;console.log('negroni+10 джина',judge('negroni',g).score,judge('negroni',g).kind);
g=perfectGlass('negroni');g.meth='shake';g.q=.4;console.log('взболтанный негрони',judge('negroni',g).score,judge('negroni',g).notes.join('|'));
g=perfectGlass('boulev');T('alt',judge('negroni',g,['boulev']).kind==='alt');T('noalt',judge('negroni',g).kind==='bad');
T('zero',judge('tag:zero',{...perfectGlass('shirley')}).kind==='perfect');g=X.newGlass();g.g='high';g.mix={cola:120};T('zero2',judge('tag:zero',g).kind==='zero');T('zero3',judge('tag:zero',perfectGlass('cuba')).kind==='bad');
T('sour egg',judge('whsour+egg',perfectGlass('whsour')).kind==='ok');T('sour egg2',judge('whsour+egg',perfectGlass('whsour',{egg:20})).kind==='perfect');
T('tag',judge('tag:sour',perfectGlass('daiquiri')).kind==='perfect');T('any',judge('any',perfectGlass('sunrise')).kind==='perfect');T('empty',judge('any',X.newGlass()).kind==='bad');
g=perfectGlass('french75');g.post={};console.log('f75 без доливки',judge('french75',g).score);
console.log('fails',bad,'granms',Object.keys(REC).map(k=>k+':'+X.grams(REC[k].r).toFixed(0)).join(' '));
