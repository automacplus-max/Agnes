import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const server=await preview({base:'/Octopus/',preview:{host:'127.0.0.1',port:4173}})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
for(const url of ['http://127.0.0.1:4173/Octopus/',pathToFileURL('Agnes.html').href]){
 const p=await browser.newPage()
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(url)
 assert.equal(await p.locator('#login').count(),0)
 await p.fill('#prompt','Test privado')
 await p.click('[onclick="quickCapture()"]')
 await p.waitForFunction(()=>document.querySelector('#sync').textContent==='Local · sin cifrar')
 await p.reload()
 await p.locator('#nav').getByText('Notas',{exact:true}).click()
 await p.getByText('Test privado',{exact:true}).first().waitFor()
 await p.setViewportSize({width:390,height:820})
 await p.getByRole('button',{name:'Chat',exact:true}).click()
 assert(await p.locator('#prompt').isVisible())
 console.log('OK',url)
 await p.close()
 const t=await browser.newPage()
 t.setDefaultTimeout(5000)
 await t.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}}))
 t.on('dialog',d=>d.accept())
 await t.goto(url)
 await t.getByText('Temporal · exporta tus datos').waitFor()
 await t.locator('#prompt').waitFor()
 await t.close()
}
}finally{await browser.close();server.httpServer.close()}
