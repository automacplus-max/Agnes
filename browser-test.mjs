import {readFileSync} from 'node:fs'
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
 const frames=await p.evaluate(async()=>{
 const xs=[]
 for(let i=0;i<12;i++){
 await new Promise(requestAnimationFrame)
 xs.push(document.querySelector('#near .beacon')?.getAttribute('cx'))
 }
 return new Set(xs).size
 })
 assert(frames>=10)
 assert.equal(await p.locator('#tools,#clear,#transfer').count(),0)
 await p.fill('#prompt','Hola')
 await p.press('#prompt','Enter')
 await p.fill('#prompt','Chau')
 await p.click('#send')
 const replies=p.locator('article.assistant')
 assert.equal(await replies.count(),2)
 assert.equal(await replies.last().locator('tbody tr').count(),6)
 assert.equal(await replies.last().locator('ol li').count(),7)
 assert.equal(await replies.last().locator('ul li').count(),5)
 assert.equal(await replies.last().locator('u').innerText(),'¿qué tienes en mente hoy?')
 assert.equal(await replies.last().locator('h2').first().innerText(),'¡Hola! Qué gusto tenerte por aquí.')
 assert(await replies.last().locator('h2').first().evaluate(el=>el.getBoundingClientRect().top<innerHeight/2))
 assert.equal(await p.locator('canvas').evaluate(e=>getComputedStyle(e).opacity),'1')
 assert.equal(await p.locator('article.assistant').first().evaluate(e=>getComputedStyle(e,'::before').content),'none')
 await p.setViewportSize({width:390,height:840})
 await p.fill('#prompt','Otro')
 await p.click('#send')
 assert.equal(await p.locator('article.assistant').count(),3)
 assert(await p.locator('#messages').evaluate(el=>el.scrollWidth<=el.clientWidth))
 await replies.last().locator('u').scrollIntoViewIfNeeded()
 assert(await replies.last().locator('u').evaluate(el=>el.getBoundingClientRect().bottom<document.querySelector('#composer').getBoundingClientRect().top))
 await p.close()
}
for(const disableCanvas of [false,true]){
 const page=await browser.newPage()
 page.setDefaultTimeout(5000)
 await page.goto('http://127.0.0.1:4173/Octopus/')
 await page.setContent('<iframe sandbox="allow-scripts" style="width:900px;height:680px"></iframe>')
 const html=readFileSync('Agnes.html','utf8')
 await page.locator('iframe').evaluate((el,src)=>el.srcdoc=src,disableCanvas?html.replace('<body>','<body><script>HTMLCanvasElement.prototype.getContext=()=>null</script>'):html)
 const frame=page.frameLocator('iframe')
 const field=frame.locator('#prompt')
 await field.fill('Hola')
 await field.press('Enter')
 await frame.locator('article.assistant').first().waitFor()
 await field.fill('Chau')
 await frame.locator('#send').click()
 assert.equal(await frame.locator('article.assistant').count(),2)
 await field.fill('Texto')
 await field.press('Shift+Enter')
 assert.equal(await frame.locator('article.assistant').count(),2)
 await page.close()
}
}finally{await browser.close();server.httpServer.close()}
