import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const code=read('app.js').replace(/^import .*$/m,'const invoke=()=>{throw Error("Modo web")}').replace(/async function checkForUpdates\(\)[\s\S]*?Object.assign\(window/,'function checkForUpdates(){}\nObject.assign(window')
let page=read('index.html').replace('<link rel="stylesheet" href="/agnes.css">',()=>'<style>'+read('agnes.css')+'</style>').replace('<script type="module" src="/app.js"></script>',()=>'<script>(function(){'+code+'})();</script>')
for(const name of ['seal','atlas'])page=page.replaceAll('/'+name+'.svg','data:image/svg+xml;base64,'+Buffer.from(read('public/'+name+'.svg')).toString('base64'))
writeFileSync('Agnes.html',page)

