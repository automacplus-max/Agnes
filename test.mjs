import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {webcrypto} from 'node:crypto'
const code=readFileSync('app.js','utf8').replace(/^import .*$/m,'').split('Object.assign(window')[0]
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
const nodes={}
const document={getElementById:id=>nodes[id]??={value:'',reset(){},focus(){}}}
const window={addEventListener(){}}
const run=new AsyncFunction('assert','document','window','crypto','setInterval','localStorage','fetch',`
let payload=''
async function invoke(cmd,params){
 if(cmd==='open_space')return payload
 if(cmd==='write_space')payload=params.payload
}
`+code+`
await boot()
const login=async pass=>{ $('pass').value=$('repeat').value=pass;await $('login').onsubmit({preventDefault(){}}) }
await login('testing-password')
assert.ok(active)
for(const m of modules){go(m);assert.ok($('view').innerHTML)}
assert.ok($('nav').innerHTML.includes('go(&quot;Inicio'))
data.notes.push({name:'Private note'})
data.memory.push({name:'Confidential'})
token='session-only'
$('prompt').value='Hola'
await ask()
await chain
assert.equal(data.messages.at(-1).content,'Respuesta')
assert.ok(!JSON.stringify(data).includes(token))
assert.ok(!payload.includes('Private note'))
data=fresh();active=false
await login('bad password')
assert.ok(!active)
await login('testing-password')
assert.equal(data.notes[0].name,'Private note')
assert.equal(data.messages.length,2)
switchThread(-1)
assert.equal(data.messages.length,0)
switchThread(0)
await chain
assert.equal(data.messages.length,2)
active=false
const broken=JSON.parse(payload)
broken.body=(broken.body.startsWith('A')?'B':'A')+broken.body.slice(1)
raw=JSON.stringify(broken)
await login('testing-password')
assert.ok(!active)
assert.ok(!validate({projects:[{id:"' onclick=",name:"test"}]}).projects[0].id.includes("'"))
`)
await run(assert,document,window,webcrypto,()=>{}, {getItem:()=>null},async(url,opts)=>{
 assert.equal(url,'https://api.openai.com/v1/chat/completions')
 assert.ok(!opts.body.includes('Confidential'))
 return {ok:true,json:async()=>({choices:[{message:{content:'Respuesta'}}]})}
})
console.log('Portable workspace tests passed')
