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
 const box=await p.locator('#composer').boundingBox()
 assert(box.height<=50)
 const x=await p.locator('.beacon').first().getAttribute('cx')
 await p.waitForFunction(old=>document.querySelector('.beacon').getAttribute('cx')!==old,x)
 assert.equal(await p.locator('#far').evaluate(e=>e.parentNode.getAttribute('mask')),'url(#behind)')
 assert.equal(await p.locator('circle[r="230"][fill="none"]').count(),1)
 await p.click('#example')
 await p.fill('#prompt','Chau')
 await p.press('#prompt','Enter')
 await p.fill('#prompt','1234')
 await p.click('#send')
 assert.deepEqual(await p.locator('article.assistant').allTextContents(),Array(3).fill('Mensaje recibido. Esta es una respuesta de prueba.'))
 await p.waitForFunction(()=>document.querySelector('#composer').getAnimations().length===0)
 const end=await p.locator('#composer').boundingBox()
 assert(end.y>box.y+100)
 await p.click('#clear')
 await p.setViewportSize({width:390,height:840})
 await p.click('#bridge')
 await p.fill('#prompt','Mensaje manual')
 await p.click('#send')
 await p.click('#reply')
 await p.fill('#prompt','Respuesta manual')
 await p.press('#prompt','Enter')
 await p.locator('article.assistant').getByText('Respuesta manual').or(p.locator('article.assistant')).first().waitFor()
 assert.equal(await p.locator('article.assistant').innerText(),'Respuesta manual')
 await p.close()
}
}finally{await browser.close();server.httpServer.close()}
