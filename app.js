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
 const globe=document.querySelector('.atlas').getBoundingClientRect()
 ctx.save();ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1
 ctx.beginPath();ctx.arc(globe.left+globe.width/2,globe.top+globe.width/2,globe.width*230/640,0,Math.PI*2);ctx.fill();ctx.restore()
 meridians.forEach((m,i)=>{
 const angle=((i+.5)/meridians.length+t/145000)%1*Math.PI-Math.PI/2
 const x=230*Math.sin(angle)
 m.setAttribute('d','M0 -230 A'+Math.max(.01,Math.abs(x)).toFixed(2)+' 230 0 0 '+(x>0?1:0)+' 0 230')
 m.style.opacity=Math.min(1,4*Math.cos(angle))
 })
}
function tick(t){if(!reduced.matches&&t-last>40){last=t;draw(t)}requestAnimationFrame(tick)}
resize();addEventListener('resize',resize);requestAnimationFrame(tick)
const input=$('#prompt'),send=$('#send'),log=$('#messages'),statusBox=$('#status'),form=$('#composer')
let manual=false,replying=false,latest='',turn=0,timer
function fit(){
 input.style.height='auto';input.style.height=input.scrollHeight+'px'
 send.disabled=!input.value.trim()
}
input.oninput=fit
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}}
function append(role,content){
 const item=document.createElement('article')
 item.className=role;item.textContent=content
 log.append(item);log.scrollTop=log.scrollHeight
 return item
}
function start(){
 if(document.body.classList.contains('talking'))return
 const before=form.getBoundingClientRect()
 document.body.classList.add('talking')
 log.hidden=$('#clear').hidden=false;$('#tools').hidden=true
 $('#transfer').hidden=!manual
 statusBox.textContent=manual?'Intercambio manual con ChatGPT':'Demostración · Respuestas de ejemplo'
 fit()
 const after=form.getBoundingClientRect()
 if(!reduced.matches)form.animate([{transform:'translateY('+(before.top-after.top)+'px)',width:before.width+'px',alignSelf:'center'},{transform:'translateY(0)',width:after.width+'px',alignSelf:'center'}],{duration:430,easing:'cubic-bezier(.2,.7,.2,1)'})
}
function mode(value){
 manual=value;document.body.classList.toggle('manual',value)
 $('#bridge').textContent=value?'Volver a la prueba':'Usar ChatGPT'
 $('#example').hidden=value
 statusBox.textContent=value?'Intercambio manual. Copia tu mensaje en este chat de ChatGPT y pega la respuesta en Agnes.':''
 input.focus()
}
$('#bridge').onclick=()=>mode(!manual)
function pasteMode(value){
 replying=value
 input.placeholder=value?'Pega aquí la respuesta de ChatGPT…':'Pregúntale a Agnes…'
 $('#reply').textContent=value?'Cancelar':'Pegar respuesta'
 send.setAttribute('aria-label',value?'Añadir respuesta':'Enviar')
}
$('#clear').onclick=()=>{
 clearTimeout(timer);turn=0;latest='';log.replaceChildren()
 log.hidden=$('#clear').hidden=$('#transfer').hidden=true;$('#tools').hidden=false
 document.body.classList.remove('talking')
 input.value='';pasteMode(false);mode(manual);fit()
}
const samples=[
 ['Agnes, ¿qué tengo pendiente para hoy?', 'Tienes tres pendientes para esta mañana.\n\n1. Revisar la factura comercial.\n2. Comparar los bultos con la lista de empaque.\n3. Confirmar la llegada del buque Agnes.\n\n¿Quieres que empecemos por la factura?'],
 ['Sí, ¿qué reviso primero?', 'Empieza por el número y la fecha de la factura. Después compara la descripción, la cantidad y el valor de cada artículo con la documentación que recibiste.']
]
$('#example').onclick=()=>{
 start();for(const [q,a] of samples){append('user',q);append('assistant',a)}
 log.scrollTop=0;input.focus()
}
form.onsubmit=e=>{
 e.preventDefault();const text=input.value.trim()
 if(!text)return
 input.value='';fit();start()
 if(replying){append('assistant',text);pasteMode(false);statusBox.textContent='Respuesta añadida manualmente';input.focus();return}
 latest=text;append('user',text)
 if(manual){statusBox.textContent='Copia el mensaje, envíalo en ChatGPT y vuelve para pegar la respuesta.'}
 else{
 const sample=turn++%2
 const answer=/^(hola|buen[ao]s?)/i.test(text)?'Hola, Facundo. ¿Qué quieres preparar hoy?':/factura|aduana|pendiente/i.test(text)?samples[sample][1]:['Podemos empezar por lo más importante. ¿Qué te gustaría tener listo al final del día?','¿Prefieres que lo organicemos en una lista breve o paso a paso?'][sample]
 const item=append('assistant','Escribiendo…')
 setTimeout(()=>{if(item.isConnected){const end=log.scrollHeight-log.scrollTop-log.clientHeight<60;item.textContent=answer;if(end)log.scrollTop=log.scrollHeight}},550)
 }
 input.focus()
}
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(latest);statusBox.textContent='Mensaje copiado. Pégalo en la conversación de ChatGPT que quieras usar.'}
 catch{const selection=getSelection();const range=document.createRange();range.selectNodeContents([...log.querySelectorAll('.user')].at(-1));selection.removeAllRanges();selection.addRange(range);statusBox.textContent='Texto seleccionado. Usa Ctrl+C para copiarlo.'}
}
$('#reply').onclick=()=>{
 if(input.value.trim()){statusBox.textContent='Deja el campo vacío antes de cambiar de modo.';return}
 pasteMode(!replying);input.focus()
 statusBox.textContent=replying?'Pega con Ctrl+V y pulsa Enter para añadir la respuesta.':'Intercambio manual'
}
