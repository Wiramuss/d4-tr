// usage: node test_coverage.js  -> lists page strings that stay English
const fs=require('fs');
const {createTranslator}=require('./extension/translate.js');
const m=fs.existsSync('extension/data/manual.json')?require('./extension/data/manual.json'):{};
const t=createTranslator(require('./extension/data/game.json'),m);
const lines=fs.readFileSync(process.argv[3]||'samples.txt','utf8').split(/\r?\n/).filter(Boolean);
let ok=0;
for(const l of lines){const r=t.translate(l); if(r){ok++; if(process.argv[2]) console.log('+',l,'\n  ->',r);} else console.log('-',l);}
console.log(ok+'/'+lines.length);
