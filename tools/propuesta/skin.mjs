// Aplica la capa "Cuarto oscuro" a las páginas que conservan su HTML.
// Idempotente: parte de main (git show) cada vez, así regenerar no acumula cambios.
import {execSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const sh=c=>execSync(c,{encoding:'utf8',maxBuffer:1<<28}).trim();
const files=sh("git ls-tree -r --name-only main").split('\n').filter(f=>f.endsWith('.html'));
const ink=/^(masterclass|marketools|ab)\//, paper=/^(blog|privacidad)\//;
let n=0;
for(const f of files){
  const mode=ink.test(f)?'ink':paper.test(f)?'paper':null; if(!mode) continue;
  if(f.includes('_plantilla')) {/* la plantilla también hereda la capa */}
  let s=sh(`git show main:${f}`);
  s=s.replace(/<html([^>]*)>/i,(m,a)=>/class=/.test(a)?m.replace(/class="/,`class="skin-${mode} `):`<html${a} class="skin-${mode}">`);
  const link='<link rel="stylesheet" href="/assets/nueva/skin.css">';
  if(/<\/head>/i.test(s)) s=s.replace(/<\/head>/i,link+'\n</head>'); else continue;
  s=s.replace(/<meta name="theme-color" content="[^"]*">/,`<meta name="theme-color" content="${mode==='ink'?'#0a0a0b':'#ffffff'}">`);
  fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s);n++;
}
console.log('skin aplicada a',n,'páginas');
