const {createTranslator}=require('./extension/translate.js');
const t=createTranslator(require('./extension/data/game.json'),{});
for (const s of process.argv.slice(2)) console.log(JSON.stringify(s),'=>',t.translate(s));
