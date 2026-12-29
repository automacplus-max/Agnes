const $=s=>document.querySelector(s)
const canvas=$('canvas'),ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
const meridians=[...document.querySelectorAll('.longitude')]
const rand=Math.random
let stars=[],last=-100
function star(t){return {x:rand()*innerWidth,y:rand()*innerHeight,r:.32+rand()**3*.85,start:t,life:4500+rand()*12500,light:.42+rand()*.58}}
function resize(){
 const scale=Math.min(2,devicePixelRatio)
 canvas.width=innerWidth*scale;canvas.height=innerHeight*scale;ctx.scale(scale,scale)
 const t=performance.now()
 stars=Array.from({length:Math.min(3000,Math.max(340,Math.round(innerWidth*innerHeight/1050)))},()=>{const s=star(t);s.start-=rand()*s.life;return s})
 draw(t)
}
function draw(t){
 ctx.clearRect(0,0,innerWidth,innerHeight)
 ctx.fillStyle='#fff'
 for(let i=0;i<stars.length;i++){
 let s=stars[i]
 if(t>=s.start+s.life)s=stars[i]=star(t)
 const age=(t-s.start)/s.life
 const a=s.light*Math.sin(Math.PI*age)**.66*(.86+.14*Math.sin(9*Math.PI*age))
 ctx.globalAlpha=a
 ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,2*Math.PI);ctx.fill()
 if(s.r>.83){ctx.globalAlpha=a*.11;ctx.beginPath();ctx.arc(s.x,s.y,s.r*2.5,0,2*Math.PI);ctx.fill()}
 }
 meridians.forEach((m,i)=>{
 const angle=((i+.5)/meridians.length+t/145000)%1*Math.PI-Math.PI/2
 const x=230*Math.sin(angle)
 m.setAttribute('d','M0 -230 A'+Math.max(.01,Math.abs(x)).toFixed(2)+' 230 0 0 '+(x>0?1:0)+' 0 230')
 m.style.opacity=Math.min(1,4*Math.cos(angle))
 })
}
function tick(t){if(!reduced.matches&&t-last>40){last=t;draw(t)}requestAnimationFrame(tick)}
resize();addEventListener('resize',resize);requestAnimationFrame(tick)
const input=$('#prompt'),send=$('#send'),modal=$('dialog'),key=$('#key'),log=$('#messages'),statusBox=$('#status')
let token='',busy=false,history=[]
function fit(){
 input.style.height='auto';input.style.height=input.scrollHeight+'px'
 send.disabled=busy||!input.value.trim()
}
input.oninput=fit
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#composer').requestSubmit()}}
$('#cancel').onclick=()=>modal.close()
modal.onclose=()=>{key.value='';input.focus()}
$('#credentials').onsubmit=e=>{e.preventDefault();token=key.value.trim();modal.close();ask()}
$('#composer').onsubmit=e=>{e.preventDefault();ask()}
$('#clear').onclick=()=>{
 if(busy)return
 history=[];log.replaceChildren();log.hidden=$('#clear').hidden=true;document.body.classList.remove('talking');statusBox.textContent='';input.focus()
}
function append(m){
 const el=document.createElement('article');el.textContent=m.content;el.className=m.role;log.append(el)
}
async function ask(){
 const prompt=input.value.trim()
 if(!prompt||busy)return
 if(!token){modal.showModal();key.focus();return}
 busy=true;input.readOnly=true;fit();statusBox.textContent='Agnes está escribiendo…'
 const message={role:'user',content:prompt}
 try{
 const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-5-mini',store:false,messages:[{role:'system',content:'Eres Agnes. Responde en español neutro, con claridad y sin emojis.'},...history.slice(-22),message]}),signal:AbortSignal.timeout(90000)})
 if(!response.ok)throw Error()
 const answer=(await response.json()).choices[0].message.content
 if(!answer)throw Error()
 const reply={role:'assistant',content:answer}
 history.push(message,reply);input.value='';statusBox.textContent=''
 document.body.classList.add('talking');log.hidden=$('#clear').hidden=false
 append(message);append(reply);log.scrollTop=log.scrollHeight
 }catch{token='';statusBox.textContent='No se pudo enviar. Revisa la conexión, la clave y el saldo de la API.'}
 finally{busy=false;input.readOnly=false;fit();input.focus()}
}