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
 await p.fill('#pass','demo-test-123456')
 await p.fill('#repeat','demo-test-123456')
 await p.click('#enter')
 await p.fill('#prompt','Test privado')
 await p.click('[onclick="quickCapture()"]')
 await p.waitForFunction(()=>document.querySelector('#sync').textContent==='Guardado')
 await p.reload()
 await p.fill('#pass','demo-test-123456')
 await p.click('#enter')
 await p.locator('#nav').getByText('Notas',{exact:true}).click()
 await p.getByText('Test privado',{exact:true}).first().waitFor()
 await p.setViewportSize({width:390,height:820})
 await p.getByRole('button',{name:'Chat',exact:true}).click()
 assert(await p.locator('#prompt').isVisible())
 console.log('OK',url)
 await p.close()
}
}finally{await browser.close();server.httpServer.close()}
