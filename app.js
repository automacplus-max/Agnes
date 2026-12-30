const $=s=>document.querySelector(s)
const reduced=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false}
const input=$('#prompt'),send=$('#send'),log=$('#messages'),statusBox=$('#status'),form=$('#composer')

function fit(){
 input.style.height='auto';input.style.height=input.scrollHeight+'px'
 send.classList.toggle('empty',!input.value.trim())
}
input.oninput=fit
input.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.keyCode===13)&&!e.shiftKey&&!e.isComposing){
  e.preventDefault()
  sendMessage()
 }
})
input.addEventListener('beforeinput',e=>{
 if(e.inputType==='insertParagraph'&&!e.isComposing){e.preventDefault();sendMessage()}
})
send.addEventListener('click',sendMessage)
function append(role,content){
 const item=document.createElement('article')
 item.className=role
 if(role==='assistant')item.append($('#answer').content.cloneNode(true))
 else item.textContent=content
 log.append(item)
 return item
}
function start(){
 if(document.body.classList.contains('talking'))return
 const before=form.getBoundingClientRect()
 document.body.classList.add('talking')
 log.hidden=false
 fit()
 const after=form.getBoundingClientRect()
 try{if(!reduced.matches&&form.animate)form.animate([{transform:'translateY('+(before.top-after.top)+'px)',width:before.width+'px',alignSelf:'center'},{transform:'translateY(0)',width:after.width+'px',alignSelf:'center'}],{duration:430,easing:'cubic-bezier(.2,.7,.2,1)'})}catch{}
}
function sendMessage(){
 const text=input.value.trim()
 if(!text){input.focus();return}
 input.value='';fit();start()
 const question=append('user',text)
 const response=append('assistant')
 const anchor=question.offsetHeight>log.clientHeight*.35?response:question
 log.scrollTop+=anchor.getBoundingClientRect().top-log.getBoundingClientRect().top-24
 input.focus({preventScroll:true})
}

fit()
statusBox.textContent=''
function startBackground(){
const canvas=$('canvas'),ctx=canvas.getContext('2d')
const meridians=[...document.querySelectorAll('.longitude')]
const satellites=[0,1].map(i=>{
 const dot=document.createElementNS('http://www.w3.org/2000/svg','circle')
 dot.setAttribute('r',i?'4.4':'5.6')
 dot.setAttribute('fill','#ffe4af')
 dot.setAttribute('stroke','none')
 dot.classList.add('beacon')
 return dot
})
const near=$('#near'),far=$('#far')
function orbit(t){
 satellites.forEach((dot,i)=>{
 const angle=2*Math.PI*t/24000+Math.PI*i+.32
 const y=74*Math.sin(angle)
 const layer=y<0?far:near
 if(dot.parentNode!==layer)layer.append(dot)
 dot.setAttribute('cx',308*Math.cos(angle))
 dot.setAttribute('cy',y)
 })
}

const rand=Math.random
let stars=[],spare=[],lastSky=-Infinity,previous=null,clock=0
function star(point,t){
 return {...point,r:.32+rand()**3*.85,start:t,life:4500+rand()*12500,light:.42+rand()*.58}
}
function resize(){
 if(!ctx)return
 const scale=Math.min(2,devicePixelRatio||1)
 const w=innerWidth,h=innerHeight
 canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale)
 const rect=$('.atlas').getBoundingClientRect()
 const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2,radius=rect.width*230/640+4
 const target=Math.min(3000,Math.max(340,Math.round(w*h/1050)))
 const cells=new Map(),pitch=12,columns=Math.ceil(w/pitch)+2
 spare=[]
 for(let attempt=0;attempt<target*20&&spare.length<target*2;attempt++){
  const x=rand()*w,y=rand()*h
  if((x-cx)**2+(y-cy)**2<radius**2)continue
  const key=Math.floor(y/pitch)*columns+Math.floor(x/pitch)
  let free=true
  for(let i=-1;i<=1&&free;i++)for(let k=-1;k<=1;k++){
   const bucket=cells.get(key+i*columns+k)
   if(bucket&&bucket.some(other=>(x-other.x)**2+(y-other.y)**2<pitch*pitch)){free=false;break}
  }
  if(free){const point={x,y};if(!cells.has(key))cells.set(key,[]);cells.get(key).push(point);spare.push(point)}
 }
 stars=spare.splice(0,Math.min(target,Math.ceil(spare.length*.8))).map(point=>{
  const s=star(point,clock);s.start-=rand()*s.life;return s
 })
 sky(clock)
}
function sky(t){
 lastSky=t
 ctx.clearRect(0,0,innerWidth,innerHeight)
 ctx.fillStyle='#fff'
 for(let i=0;i<stars.length;i++){
  let s=stars[i]
  if(t>=s.start+s.life){
   const index=Math.floor(rand()*spare.length)
   const next=spare[index]||s
   if(spare.length)spare[index]={x:s.x,y:s.y}
   stars[i]=s=star(next,t)
  }
  const age=(t-s.start)/s.life
  const a=s.light*Math.sin(Math.PI*age)**.66*(.86+.14*Math.sin(9*Math.PI*age))
  ctx.globalAlpha=a
  ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,2*Math.PI);ctx.fill()
  if(s.r>.83){ctx.globalAlpha=a*.11;ctx.beginPath();ctx.arc(s.x,s.y,s.r*2.5,0,2*Math.PI);ctx.fill()}
 }
}
meridians.forEach(m=>{
 m.setAttribute('d','M0 -230 A230 230 0 0 1 0 230')
 m.setAttribute('vector-effect','non-scaling-stroke')
})
function atlas(t){
 orbit(t)
 meridians.forEach((m,i)=>{
  const angle=((i+.5)/meridians.length+t/145000)%1*Math.PI-Math.PI/2
  m.setAttribute('transform','scale('+Math.sin(angle)+',1)')
  m.style.opacity=Math.min(1,4*Math.cos(angle))
 })
}
function tick(t){
 if(previous!==null)clock+=Math.min(34,Math.max(0,t-previous))
 previous=t
 atlas(clock)
 if(ctx&&clock-lastSky>=50)sky(clock)
 if(!reduced.matches)requestAnimationFrame(tick)
}
atlas(0);resize()
addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>previous=null)
if(!reduced.matches)requestAnimationFrame(tick)
reduced.addEventListener?.('change',()=>{if(!reduced.matches){previous=null;requestAnimationFrame(tick)}})
}
try{startBackground()}catch(err){console.warn('Agnes: fondo estático',err)}
