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
 await p.route('https://api.openai.com/**',route=>route.fulfill({json:{choices:[{message:{content:'Prueba correcta'}}]},headers:{'Access-Control-Allow-Origin':'*'}}))
 await p.goto(url)
 await p.fill('#prompt','Hola')
 await p.press('#prompt','Enter')
 await p.click('#cancel')
 assert.equal(await p.inputValue('#prompt'),'Hola')
 const path=await p.locator('.longitude').first().getAttribute('d')
 await p.waitForFunction(old=>document.querySelector('.longitude').getAttribute('d')!==old,path)
 for(const [width,height] of [[1440,900],[390,840]]){
 await p.setViewportSize({width,height})
 const box=await p.locator('#composer').boundingBox()
 assert(Math.abs(box.x+box.width/2-width/2)<2&&box.y+box.height/2<height/2)
 }
 await p.click('#send')
 await p.fill('#key','mock')
 await p.click('.gold')
 await p.getByText('Prueba correcta').waitFor()
 await p.click('#clear')
 assert(await p.locator('#prompt').isVisible())
 await p.close()
}
}finally{await browser.close();server.httpServer.close()}
