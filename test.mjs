import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {webcrypto} from 'node:crypto'
const code=readFileSync('app.js','utf8').replace(/^import .*$/m,'').split('Object.assign(window')[0]
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
const nodes={}
const document={getElementById:id=>nodes[id]??={value:'',reset(){},focus(){}}}
const window={addEventListener(){}}
const run=new AsyncFunction('assert','document','window','crypto','setInterval','localStorage','fetch',`
`+code+`
boot()
for(const m of modules){go(m);assert.ok($('view').innerHTML)}
assert.ok($('nav').innerHTML.includes('go(&quot;Inicio'))
data.notes.push({name:'Private note'})
data.memory.push({name:'Confidential'})
token='session-only'
$('prompt').value='Hola'
await ask()
assert.equal(data.messages.at(-1).content,'Respuesta')
assert.ok(!JSON.stringify(data).includes(token))
data=validate(JSON.parse(localStorage.getItem(KEY)))
assert.equal(data.notes[0].name,'Private note')
switchThread(-1)
assert.equal(data.messages.length,0)
switchThread(0)
assert.equal(data.messages.length,2)
assert.ok(!validate({projects:[{id:"' onclick=",name:"test"}]}).projects[0].id.includes("'"))
`)
await run(assert,document,window,webcrypto,()=>{}, {getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}},async(url,opts)=>{
 assert.equal(url,'https://api.openai.com/v1/chat/completions')
 assert.ok(!opts.body.includes('Confidential'))
 return {ok:true,json:async()=>({choices:[{message:{content:'Respuesta'}}]})}
})
console.log('Portable workspace tests passed')
