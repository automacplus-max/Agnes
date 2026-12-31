const $=s=>document.querySelector(s)
const reduced=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false}
const input=$('#prompt'),send=$('#send'),log=$('#messages'),form=$('#composer'),bar=$('#formats'),menu=$('#more'),back=$('#back')
const selection=()=>window.getSelection()
const element=n=>n?.nodeType===1?n:n?.parentElement
let target,noticeTimer,active=null
const stack=[]
function notify(text){
 const n=$('#notice');n.textContent=text;n.hidden=false
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.hidden=true,1800)
}
function fit(){
 send.classList.toggle('empty',!input.textContent.trim()&&!tray.childElementCount)
 input.classList.toggle('blank',!input.textContent&&!input.querySelector('li'))
}
function pop(node,rect){
 node.hidden=false
 const w=node.offsetWidth,h=node.offsetHeight
 node.style.left=Math.max(6,Math.min(innerWidth-w-6,rect.left+(rect.width-w)/2))+'px'
 node.style.top=Math.max(6,Math.min(innerHeight-h-6,rect.top>h+10?rect.top-h-7:rect.bottom+6))+'px'
}
function showMarks(){
 const s=selection()
 if(!s.rangeCount||s.isCollapsed||!input.contains(s.anchorNode)||!input.contains(s.focusNode)){bar.hidden=true;return}
 const rect=s.getRangeAt(0).getBoundingClientRect()
 pop(bar,rect)
 for(const btn of bar.children)btn.setAttribute('aria-pressed',String(document.queryCommandState(btn.dataset.mark)))
}
document.addEventListener('selectionchange',showMarks)
input.addEventListener('scroll',showMarks,{passive:true})
bar.onmousedown=e=>e.preventDefault()
bar.onpointerdown=e=>e.preventDefault()
function command(name,value=null){document.execCommand(name,false,value);fit()}
bar.onclick=e=>{
 const b=e.target.closest('button')
 if(b){command(b.dataset.mark);showMarks()}
}
const tray=$('#tray'),picker=$('#files'),viewer=$('#viewer')
let loading=0
function openPhoto(img){
 const big=viewer.querySelector('img')
 big.src=img.src;big.alt=img.alt;viewer.showModal()
}
viewer.onclick=()=>viewer.close()
viewer.onclose=()=>viewer.querySelector('img').removeAttribute('src')
$('#attach').onclick=()=>picker.click()
picker.onchange=()=>{attach([...picker.files]);picker.value=''}
function attach(files){
 for(const f of files){
 if(!/^image\/(jpeg|png|webp|gif|avif|bmp)$/i.test(f.type)){notify('Elige una imagen PNG, JPG, WebP, GIF, AVIF o BMP.');continue}
 const tile=document.createElement('div')
 tile.className='tile'
 const img=new Image();img.alt=f.name||'Imagen adjunta'
 const remove=document.createElement('button')
 remove.setAttribute('aria-label','Quitar imagen');remove.textContent='×'
 remove.onclick=()=>{tile.remove();fit();input.focus()}
 img.onclick=()=>openPhoto(img)
 tile.append(img,remove);tray.append(tile)
 const reader=new FileReader()
 loading++
 reader.onloadend=async()=>{
 try{
 if(!reader.result)throw Error()
 img.src=reader.result;await img.decode()
 }catch{tile.remove();notify('No se pudo abrir la imagen.')}
 finally{loading--;fit()}
 }
 reader.readAsDataURL(f)
 }
 input.focus()
}
document.addEventListener('paste',e=>{
 const files=Array.from(e.clipboardData?.files||[])
 if(files.length){e.preventDefault();attach(files)}
 else if(input.contains(e.target)){e.preventDefault();command('insertText',e.clipboardData.getData('text/plain'))}
})
form.ondragover=e=>e.preventDefault()
form.ondrop=e=>{e.preventDefault();attach([...e.dataTransfer.files])}

input.oninput=fit
function listStart(){
 const s=selection()
 if(!s.rangeCount||!s.isCollapsed||!input.contains(s.anchorNode)||element(s.anchorNode).closest('li'))return false
 const r=s.getRangeAt(0).cloneRange()
 const block=element(s.anchorNode).closest('div,p')
 r.setStart(block&&input.contains(block)?block:input,0)
 const mark=r.toString()
 if(!/^(?:\d{1,6}\. |[a-zA-Z]\. |[-*] )$/.test(mark+' '))return false
 s.removeAllRanges();s.addRange(r)
 command('delete')
 const bullet=mark==='-'||mark==='*'
 command(bullet?'insertUnorderedList':'insertOrderedList')
 const ol=element(selection().anchorNode)?.closest('ol')
 if(ol){
 if(/^\d/.test(mark))ol.start=parseInt(mark,10)
 else{ol.type=mark[0]===mark[0].toLowerCase()?'a':'A';ol.start=mark.toLowerCase().charCodeAt(0)-96}
 }
 fit();return true
}
function newline(){
 const li=element(selection().anchorNode)?.closest('li')
 if(li&&!li.textContent.trim()){
 command(li.parentElement.tagName==='OL'?'insertOrderedList':'insertUnorderedList')
 }else command('insertParagraph')
 input.scrollTop=input.scrollHeight
}
input.addEventListener('keydown',e=>{
 if(e.isComposing||e.keyCode===229)return
 if(e.ctrlKey||e.metaKey){
 const mark=({b:'bold',i:'italic',u:'underline',x:e.shiftKey?'strikeThrough':null})[e.key.toLowerCase()]
 if(mark){e.preventDefault();command(mark);showMarks();return}
 }
 if(e.key===' '&&listStart()){e.preventDefault();return}
 if(e.key==='Enter'){e.preventDefault();if(e.shiftKey)newline();else sendMessage()}
})
input.addEventListener('beforeinput',e=>{
 if(e.isComposing)return
 if(e.inputType==='insertText'&&e.data===' '&&listStart())e.preventDefault()
 if(e.inputType==='insertParagraph'){e.preventDefault();sendMessage()}
})
function clean(node){
 if(node.nodeType===3)return document.createTextNode(node.data)
 const tag=node.localName
 const copy=document.createElement(['div','p','br','ul','ol','li','b','strong','i','em','u','s','strike'].includes(tag)?tag:'span')
 if(tag==='ol'){copy.start=node.start;copy.type=node.type||'1'}
 for(const child of node.childNodes)copy.append(clean(child))
 return copy
}
function start(){
 if(!log.hidden)return
 const first=form.getBoundingClientRect()
 document.body.classList.add('talking');log.hidden=false
 const end=form.getBoundingClientRect()
 if(!reduced.matches&&form.animate)form.animate([{transform:'translateY('+(first.top-end.top)+'px)'},{transform:'none'}],{duration:330,easing:'ease-out'})
}
const icons={
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V4a2 2 0 0 0-2-2H5a3 3 0 0 0-3 3v8a2 2 0 0 0 2 2h1"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3"/>',
 more:'<path stroke-width="3.7" d="M4 12h.01M12 12h.01M20 12h.01"/>'
}
function article(role,body){
 const a=document.createElement('article');a.className=role
 body.className='body';a.append(body)
 const small=role==='user'&&body.textContent.trim().length<20
 if(small)a.classList.add('compact')
 const actions=document.createElement('div');actions.className='actions'
 for(const [key,label] of Object.entries({copy:'Copiar',download:'Descargar',more:'Más opciones'})){
 if(small&&key==='download')continue
 const b=document.createElement('button')
 b.title=label;b.setAttribute('aria-label',label);b.dataset.act=key
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg>'
 actions.append(b)
 }
 a.append(actions);return a
}
function anchor(turn){
 log.scrollTop+=turn.getBoundingClientRect().top-log.getBoundingClientRect().top-14
}
function finish(){
 if(active)active.complete()
}
function make(tag,text,cls){
 const node=document.createElement(tag)
 if(text!=null)node.textContent=text
 if(cls)node.className=cls
 return node
}
function row(text){
 const label=make('label',null,'task')
 const check=make('input');check.type='checkbox'
 label.append(check,make('span',text))
 return label
}
function progress(list){
 const all=list.querySelectorAll('[type=checkbox]')
 const n=Array.from(all).filter(x=>x.checked).length
 list.querySelector('output').textContent=n+' de '+all.length+' completadas'
 list.querySelector('progress').max=all.length
 list.querySelector('progress').value=n
}
function checklist(items){
 const card=make('div',null,'widget checklist')
 const meter=make('progress')
 meter.setAttribute('aria-label','Avance de la lista')
 const lines=make('div',null,'tasks')
 items.forEach(s=>lines.append(row(s)))
 const add=make('form',null,'addTask')
 const field=make('input');field.placeholder='Añadir una tarea';field.required=true;field.maxLength=400;field.setAttribute('aria-label',field.placeholder)
 add.append(field,make('button','Añadir'))
 card.append(make('output'),meter,lines,add);progress(card)
 return card
}
function questionnaire(fields){
 const form=make('form',null,'widget questionnaire')
 for(const title of fields){
 const label=make('label',title)
 const select=/^(prioridad|urgencia)$/i.test(title)
 const input=make(select?'select':'input')
 input.name=title
 if(select)for(const name of ['Normal','Alta','Baja'])input.append(new Option(name,name))
 else{
 input.type=/fecha|plazo/i.test(title)?'date':/^(e-?mail|correo electrónico)$/i.test(title)?'email':'text'
 input.maxLength=500;input.placeholder='Escribe aquí'
 }
 input.required=true;label.append(input);form.append(label)
 }
 form.append(make('button','Guardar respuestas'))
 return form
}
function interaction(question){
 const q=question.trim(),fragment=document.createDocumentFragment()
 const wantsForm=/\b(formulario|cuestionario|ficha para rellenar)s?\b/i.test(q)
 const wantsList=/\b(check\s?list|lista de (tareas|pendientes|verificaci[oó]n|control|compras)|lista con (ticks|casillas)|lista interactiva)\b|^lista(?:\s*:|$)/i.test(q)
 if(!wantsForm&&!wantsList)return null
 const values=q.replace(/^[^:\n]*(?::|\n|$)/,'').split(/[,;\n]+/).map(s=>s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/,'').trim()).filter(Boolean).slice(0,30)
 const office=/aduan|embarque|buque|despacho|importaci[oó]n/i.test(q)
 if(wantsForm){
 const fields=values.length&&!wantsList?values:office?['Referencia','Cliente','Buque','Fecha de llegada']:['Objetivo','Responsable','Fecha límite','Prioridad']
 fragment.append(make('h2',office?'Datos del embarque':'Formulario'),questionnaire(fields))
 }
 if(wantsList){
 const items=values.length?values:office?['Revisar la factura comercial','Comparar la lista de empaque','Confirmar los datos del transporte']:['Definir el objetivo','Reunir la información','Revisar el resultado']
 fragment.append(make(wantsForm?'h3':'h2','Lista de tareas'),checklist(items))
 }
 return fragment
}
log.addEventListener('change',e=>{
 const list=e.target.closest('.checklist')
 if(list)progress(list)
})
log.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target
 if(f.matches('.addTask')){
 const field=f.querySelector('input'),list=f.closest('.checklist')
 if(!field.value.trim())return
 list.querySelector('.tasks').append(row(field.value.trim()));field.value='';progress(list);field.focus()
 }else if(f.matches('.questionnaire')){
 const summary=make('dl',null,'summary')
 for(const field of f.querySelectorAll('input,select')){
 if(!field.value.trim()){field.focus();return}
 summary.append(make('dt',field.name),make('dd',field.value.trim()))
 }
 const edit=make('button','Editar respuestas')
 edit.type='button';edit.className='editAnswers';summary.append(edit)
 f.hidden=true;f.after(summary);notify('Guardado en este chat')
 }
})
log.addEventListener('click',e=>{
 if(e.target.closest('.editAnswers')){
 const box=e.target.closest('.summary')
 box.previousElementSibling.hidden=false;box.remove()
 }
})
function snapshot(body){
 const clone=body.cloneNode(true)
 clone.querySelectorAll('form[hidden],.editAnswers,.addTask,progress').forEach(n=>n.remove())
 for(const el of clone.querySelectorAll('.task')){
 el.replaceWith(make('p',(el.firstChild.checked?'☑ ':'☐ ')+el.textContent))
 }
 for(const el of clone.querySelectorAll('.questionnaire')){
 const dl=make('dl')
 el.querySelectorAll('input,select').forEach(field=>dl.append(make('dt',field.name),make('dd',field.value)))
 el.replaceWith(dl)
 }
 return clone
}

const modelButton=$('#model')
let serverUrl=localStorage.getItem('agnes.serverUrl')||'http://127.0.0.1:8000'
let serverToken=localStorage.getItem('agnes.serverToken')||''
let serverConversation=localStorage.getItem('agnes.conversationId')||''
async function serverRequest(path,options={}){
 const headers={'Content-Type':'application/json',...(options.headers||{})}
 if(serverToken)headers.Authorization='Bearer '+serverToken
 const response=await fetch(serverUrl.replace(/\/$/,'')+path,{...options,headers})
 let data={}
 try{data=await response.json()}catch{}
 if(!response.ok)throw Error(data.detail||'Error de conexión con el servidor.')
 return data
}
async function restoreServerConversation(){
 if(!serverToken)return
 try{
  await serverRequest('/auth/me')
  modelButton.textContent='Servidor conectado'\n  const conversations=await serverRequest('/conversations')
  if(!conversations.length)return
  const selected=conversations.find(item=>item.id===serverConversation)||conversations[0]
  serverConversation=selected.id;localStorage.setItem('agnes.conversationId',serverConversation)
  const messages=await serverRequest('/conversations/'+serverConversation+'/messages')
  if(!messages.length)return
  log.replaceChildren();log.hidden=false;document.body.classList.add('talking')
  for(const item of messages)log.append(article(item.role==='assistant'?'assistant':'user',make('div',item.content,'nanoText')))
  log.scrollTop=log.scrollHeight;modelButton.textContent='Servidor conectado'
 }catch(error){
  if(/Sesión no válida|Inicia sesión/i.test(error.message)){serverToken='';localStorage.removeItem('agnes.serverToken')}
  notify(error.message)
 }
}
async function configureServer(){
 const enteredUrl=prompt('Dirección de tu servidor AGNES:',serverUrl)
 if(!enteredUrl)return
 serverUrl=enteredUrl.trim().replace(/\/$/,'')
 try{const health=await fetch(serverUrl+'/health');if(!health.ok)throw Error()}catch{notify('No se pudo conectar con AGNES Server.');return}
 const email=prompt('Correo de tu cuenta AGNES:')
 if(!email)return
 const password=prompt('Contraseña (mínimo 12 caracteres):')
 if(!password)return
 let token
 if(confirm('¿Es la primera vez que creas tu cuenta en este servidor? Pulsa Aceptar para registrarla.')){
  const setupKey=prompt('Clave REGISTRATION_KEY configurada en el servidor:')
  if(!setupKey)return
  try{
   const response=await fetch(serverUrl+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json','X-Agnes-Setup-Key':setupKey},body:JSON.stringify({email,password,setup_key:setupKey})})
   const data=await response.json();if(!response.ok)throw Error(data.detail||'No se pudo crear la cuenta.')
   token=data.access_token
  }catch(error){notify(error.message);return}
 }else{
  try{
   const response=await fetch(serverUrl+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})})
   const data=await response.json();if(!response.ok)throw Error(data.detail||'No se pudo iniciar sesión.')
   token=data.access_token
  }catch(error){notify(error.message);return}
 }
 serverToken=token;localStorage.setItem('agnes.serverUrl',serverUrl);localStorage.setItem('agnes.serverToken',token)
 serverConversation='';localStorage.removeItem('agnes.conversationId')
 modelButton.textContent='Servidor conectado';notify('AGNES está conectada al servidor.')
 await restoreServerConversation()
}
modelButton.onclick=configureServer
if(serverToken){modelButton.textContent='Comprobando servidor…';restoreServerConversation()}
const accepts=images=>({
 expectedInputs:[{type:'text',languages:['es']},...(images?[{type:'image'}]:[])],
 expectedOutputs:[{type:'text',languages:['es']}]
})
const unavailable='El modelo no está disponible en este equipo. Abre Agnes en Chrome de escritorio actualizado y revisa la compatibilidad en chrome://on-device-internals.'
async function state(images=false){
 if(!window.LanguageModel?.availability)return 'unavailable'
 try{return await window.LanguageModel.availability(accepts(images))}catch{return 'unavailable'}
}
function label(s){
 modelButton.textContent=({available:'Disponible',downloadable:'Descargar',downloading:'Descargando',unavailable:'No disponible'}[s]||s)
}
function settings(images,signal){
 return {...accepts(images),signal,monitor(m){m.addEventListener('downloadprogress',e=>label('Descargando '+Math.floor(e.loaded*100)+' %'))}}
}
let preparing=false
async function prepare(){
 if(preparing)return
 preparing=true
 let session
 try{
 const s=await state();label(s)
 if(s==='unavailable'){alert(unavailable);return}
 if(s==='available'){notify('El modelo está disponible en Chrome.');return}
 if(s==='downloadable'&&!confirm('Chrome descargará el modelo en este equipo. Puede ocupar varios GB. Continúa solo si tienes permiso y espacio disponible.'))return
 label('Preparando…')
 session=await window.LanguageModel.create(settings(false))
 label('available');notify('El modelo está listo.')
 }catch{label(await state());alert('Chrome no pudo preparar el modelo. Comprueba el espacio libre y los permisos del navegador.')}
 finally{session?.destroy();preparing=false}
}
modelButton.onclick=prepare
state().then(label)
function nano(turn,body,a,question){
 const controller=new AbortController()
 const {signal}=controller
 let session,frame,streamText='',displayed=0,ended=false,first=true
 function stop(){
 if(active!==run)return
 cancelAnimationFrame(frame);controller.abort()
 session?.destroy();session=null
 if(!streamText.trim()&&!a.dataset.error){body.textContent='Respuesta interrumpida.';a.dataset.error='1'}
 else if(streamText)body.textContent=streamText
 a.classList.remove('writing');active=null
 }
 const run={complete:stop}
 active=run
 function fail(message){
 if(signal.aborted)return
 a.dataset.error='1';streamText='';body.textContent=message;stop()
 }
 function paint(){
 frame=null
 if(signal.aborted)return
 if(first){body.replaceChildren();first=false}
 const next=Math.min(streamText.length,displayed+24)
 if(next>displayed){
 const span=make('span',streamText.slice(displayed,next),'glyph')
 body.append(span);displayed=next
 }
 if(displayed<streamText.length)frame=requestAnimationFrame(paint)
 else if(ended)stop()
 }
 async function generate(){
 const images=Array.from(turn.firstChild.querySelectorAll('.gallery img'))
 const s=await state(images.length>0)
 if(signal.aborted)return
 if(s!=='available'){
 if(images.length&&s==='unavailable')return fail('Chrome no admite el análisis de imágenes en este equipo. Intenta enviar solo texto.')
 label(s)
 return fail(s==='unavailable'?unavailable:'Pulsa «Descargar» debajo del chat para preparar el modelo. Después selecciona Reintentar en el menú del mensaje.')
 }
 const history=Array.from(log.querySelectorAll('section')).filter(t=>t!==turn&&t.children.length===2&&!t.lastChild.dataset.error).slice(-4)
 const initialPrompts=[{role:'system',content:'Eres Agnes. Responde en español neutro con claridad y sin emojis. No inventes información. No tienes acceso a internet ni puedes actuar fuera de este chat.'}]
 for(const t of history){
 const q=t.firstChild.firstChild.innerText.trim(),r=t.lastChild.firstChild.innerText.trim()
 if(q&&r)initialPrompts.push({role:'user',content:q.slice(-700)},{role:'assistant',content:r.slice(-1600)})
 }
 const created=await window.LanguageModel.create({...settings(!!images.length,signal),initialPrompts})
 if(signal.aborted){created.destroy();return}
 session=created
 const prompt=images.length?[{role:'user',content:[{type:'text',value:question||'Describe las imágenes adjuntas.'},...images.map(value=>({type:'image',value}))]}]:question
 const stream=session.promptStreaming(prompt,{signal})
 for await(const chunk of stream){
 if(signal.aborted)return
 streamText+=chunk
 if(!frame)frame=requestAnimationFrame(paint)
 }
 if(!streamText.trim())return fail('El modelo no devolvió texto. Prueba otra pregunta.')
 ended=true;if(!frame)frame=requestAnimationFrame(paint)
 }
 body.classList.add('nanoText')
 body.append(make('span','Pensando…','thinking'))
 generate().catch(err=>fail(err.name==='QuotaExceededError'?'El texto supera el contexto disponible. Prueba una consulta más corta.':'Chrome no pudo completar la respuesta. Revisa la disponibilidad del modelo y vuelve a intentarlo.'))
}

async function serverAnswer(turn,body,a,question){
 let cancelled=false
 active={complete(){cancelled=true;a.classList.remove('writing');active=null}}
 body.classList.add('nanoText');body.textContent='Consultando el servidor…'
 try{
  const result=await serverRequest('/chat',{method:'POST',body:JSON.stringify({message:question,conversation_id:serverConversation||null})})
  if(cancelled)return
  serverConversation=result.conversation_id;localStorage.setItem('agnes.conversationId',serverConversation)
  body.textContent=result.reply
 }catch(error){
  if(cancelled)return
  body.textContent=error.message
  if(/Sesión no válida|Inicia sesión/i.test(error.message)){serverToken='';localStorage.removeItem('agnes.serverToken');modelButton.textContent='Conectar servidor'}
 }
 a.classList.remove('writing');active=null
}
function answer(turn){
 const body=document.createElement('div'),a=article('assistant',body)
 const question=turn.firstChild.firstChild.innerText
 const original=interaction(question)
 const complex=question.length>180||(question.match(/\?/g)||[]).length>1||question.split('\n').length>4
 turn.append(a);anchor(turn)
 a.classList.add('writing')
 if(!original&&serverToken&&!turn.firstChild.querySelector('.gallery img')){serverAnswer(turn,body,a,question);return}
 if(!original)return nano(turn,body,a,question)
 let frame=0
 function complete(){
 cancelAnimationFrame(frame)
 body.replaceChildren(original.cloneNode(true));a.classList.remove('writing');active=null
 }
 active={complete}
 if(reduced.matches){complete();return}
 if(complex){const label=document.createElement('span');label.className='thinking';label.textContent=question.length>500?'Analizando…':'Pensando…';body.append(label)}
 const begin=performance.now()+(complex?850:130)
 const chunks=[]
 function flatten(parent,node){
 if(node.nodeType===3){
 if(node.data.trim())chunks.push({parent,node})
 }else{
 if(node.classList.contains("widget")){chunks.push({parent,clone:node});return}
 const clone=node.cloneNode(false)
 chunks.push({parent,clone})
 for(const child of node.childNodes)flatten(clone,child)
 }
 }
 for(const node of original.childNodes)flatten(body,node)
 let i=0,count=0,last=0,part,offset,budget=0
 function write(now){
 if(now<begin){frame=requestAnimationFrame(write);return}
 if(!i)body.replaceChildren()
 const delta=last?Math.min(24,now-last):1
 last=now
 budget+=delta*1.55
 const limit=Math.floor(budget)
 while(i<chunks.length&&count<limit){
 const c=chunks[i]
 if(c.clone){c.parent.append(c.clone);i++;continue}
 if(!part){part=document.createTextNode('');offset=0;c.parent.append(part)}
 const piece=c.node.data.slice(offset,offset+limit-count)
 const tail=document.createDocumentFragment()
 for(const letter of piece){
 const glyph=make('span',letter,'glyph')
 glyph.style.animationDelay=(-Math.max(0,limit-count)/1.55)+'ms'
 tail.append(glyph);count+=letter.length
 }
 const batch=Array.from(tail.childNodes)
 const dest=part
 c.parent.append(tail)
 setTimeout(()=>{dest.appendData(piece);batch.forEach(el=>el.remove())},95)
 offset+=piece.length
 if(offset===c.node.length){part=null;i++}
 }
 if(i<chunks.length)frame=requestAnimationFrame(write)
 else{a.classList.remove('writing');active=null}
 }
 frame=requestAnimationFrame(write)
}
function addTurn(body){
 finish();start()
 const turn=document.createElement('section');turn.append(article('user',body));log.append(turn);answer(turn)
}
function sendMessage(){
 if(loading){notify("Preparando imágenes…");return}
 if(!tray.childElementCount&&!input.textContent.trim()){input.focus();return}
 const content=clean(input)
 if(tray.childElementCount){
 const gallery=document.createElement('div')
 gallery.className='gallery'
 for(const img of tray.querySelectorAll('img'))gallery.append(img.cloneNode())
 content.prepend(gallery);tray.replaceChildren()
 }
 input.replaceChildren();fit();bar.hidden=true
 addTurn(content);input.focus({preventScroll:true})
}
send.onclick=sendMessage
function branch(end){
 finish()
 const old=[...log.children],next=[]
 for(const section of old){
 const clone=section.cloneNode(false)
 next.push(clone)
 for(const msg of section.children){
 clone.append(msg.cloneNode(true))
 if(msg===end)break
 }
 if(section===end.parentNode)break
 }
 stack.push({old,position:log.scrollTop})
 log.replaceChildren(...next);back.hidden=false
 anchor(next.at(-1));input.focus({preventScroll:true})
}
back.onclick=()=>{
 finish();const saved=stack.pop()
 log.replaceChildren(...saved.old);back.hidden=!stack.length;log.scrollTop=saved.position
}
function plain(body){
 const box=body.cloneNode(true)
 for(const li of box.querySelectorAll('li')){
 const list=li.parentNode,n=(list.start||1)+Array.from(list.children).indexOf(li)
 let label=String(n)
 if(list.type==='a'||list.type==='A'){
 let v=n;label=''
 while(v>0){label=String.fromCharCode((list.type==='a'?97:65)+(v-1)%26)+label;v=Math.floor((v-1)/26)}
 }
 li.prepend(list.tagName==='UL'?'• ':label+'. ')
 }
 box.style.cssText='position:fixed;left:-10000px;white-space:pre-wrap;list-style:none'
 document.body.append(box);const text=box.innerText;box.remove();return text
}
async function copy(body){
 if(body.querySelector('.widget'))body=snapshot(body)
 const text=plain(body)||'Imagen adjunta'
 const photo=body.querySelector('img')
 if(photo&&!body.textContent.trim()&&body.querySelectorAll('img').length===1){
 try{
 const c=document.createElement('canvas');c.width=photo.naturalWidth;c.height=photo.naturalHeight
 c.getContext('2d').drawImage(photo,0,0)
 await navigator.clipboard.write([new ClipboardItem({'image/png':new Promise(resolve=>c.toBlob(resolve))})])
 notify('Imagen copiada');return
 }catch{}
 }
 try{
 if(!navigator.clipboard?.write||!window.ClipboardItem)throw Error()
 await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([body.innerHTML],{type:'text/html'})})])
 }catch{
 try{await navigator.clipboard.writeText(text)}catch{
 const r=document.createRange();r.selectNodeContents(body);const s=selection();s.removeAllRanges();s.addRange(r)
 if(!document.execCommand('copy')){notify('Pulsa Ctrl+C para copiar');return}
 s.removeAllRanges()
 }
 }
 notify('Mensaje copiado')
}
function download(msg){
 const html='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Agnes</title><style>body{font:16px/1.6 system-ui;color:#162e45;max-width:700px;margin:4% auto;padding:20px;overflow-wrap:anywhere}img{max-width:100%;display:block;margin:8px auto}table{border-collapse:collapse}td,th{border:1px solid #bcc6ce;padding:8px}blockquote{border-left:3px solid #b69357;padding-left:16px}div{white-space:pre-wrap}</style><body>'+snapshot(msg.firstChild).innerHTML+'</body></html>'
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.download='Agnes-'+msg.classList[0]+'-'+Date.now()+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
log.onclick=e=>{
 if(e.target.matches('.gallery img')){openPhoto(e.target);return}
 const b=e.target.closest('[data-act]');if(!b)return
 const msg=b.closest('article'),act=b.dataset.act
 if(act==='copy')copy(msg.firstChild)
 if(act==='download')download(msg)
 if(act==='more'){
 menu.querySelector('[data-act=download]').hidden=!msg.classList.contains('compact')
 const toggle=target===msg&&!menu.hidden;target=msg
 if(toggle)menu.hidden=true;else pop(menu,b.getBoundingClientRect())
 }
}
menu.onclick=e=>{
 const act=e.target.closest('button')?.dataset.act;if(!act)return
 menu.hidden=true
 if(act==='download'){download(target);return}
 if(act==='branch'){branch(target);return}
 finish()
 const turn=target.parentNode
 if(turn!==log.lastElementChild){branch(turn.firstChild);answer(log.lastElementChild)}
 else{turn.querySelector('.assistant')?.remove();answer(turn)}
}
document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!e.target.closest('[data-act="more"]'))menu.hidden=true})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.hidden=bar.hidden=true})
log.addEventListener('scroll',()=>menu.hidden=true,{passive:true})
fit();$('#status').textContent=''
function startBackground(){
const canvas=$('canvas'),ctx=canvas.getContext('2d')
const meridians=[...document.querySelectorAll('.longitude')]
const globe=$('.atlas')
const dots=[0,1].map(i=>{
 const el=document.createElement('span')
 el.className='satellite';el.setAttribute('aria-hidden','true')
 el.append(document.createElement('i'));el.firstChild.className='beacon'
 document.body.append(el);return el
})
function orbit(){
 const scale=globe.getBoundingClientRect().width/640,theta=-34*Math.PI/180
 dots.forEach((dot,i)=>{
 dot.style.setProperty("--size",scale*10+"px")
 const frames=[]
 let distance=0
 for(let k=0;k<=960;k++){
 const angle=k*Math.PI/480+Math.PI*i+.32
 const x=308*Math.cos(angle),y=74*Math.sin(angle)
 const tx=scale*(x*Math.cos(theta)-y*Math.sin(theta)),ty=scale*(x*Math.sin(theta)+y*Math.cos(theta))
 if(k)distance+=Math.hypot(x-frames[k-1].x,y-frames[k-1].y)
 frames.push({x,y,offset:distance,transform:'translate3d('+tx+'px,'+ty+'px,0)',opacity:y>=0?1:Math.max(0,Math.min(1,(Math.hypot(x,y)-226)/8))})
 }
 const keys=frames.map(({offset,transform,opacity})=>({offset:offset/distance,transform,opacity}))
 const t=dot.getAnimations()[0]?.currentTime||0
 dot.getAnimations().forEach(a=>a.cancel())
 dot.style.transform=keys[0].transform;dot.style.opacity=keys[0].opacity
 if(!reduced.matches)dot.animate(keys,{duration:26000,iterations:Infinity}).currentTime=t
 })
}
const rand=Math.random
let stars=[],spare=[],lastSky=-Infinity,previous=null,clock=0
function star(point,t){
 return {...point,r:.32+rand()**3*.85,start:t,life:4500+rand()*12500,light:.42+rand()*.58}
}
function resize(){
 orbit()
 if(!ctx)return
 const scale=Math.min(1.5,devicePixelRatio||1)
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
 meridians.forEach((m,i)=>{
  const angle=((i+.5)/meridians.length+t/145000)%1*Math.PI-Math.PI/2
  m.setAttribute('transform','scale('+Math.sin(angle)+',1)')
  m.style.opacity=Math.min(1,4*Math.cos(angle))
 })
}
function tick(t){
 if(previous!==null)clock+=Math.min(34,Math.max(0,t-previous))
 previous=t
 if(ctx&&clock-lastSky>=50)sky(clock)
 if(!reduced.matches)requestAnimationFrame(tick)
}
atlas(0)
function spin(){
 for(const [i,m] of meridians.entries()){
 m.getAnimations().forEach(a=>a.cancel())
 if(!reduced.matches){
 const keys=Array.from({length:121},(_,k)=>{
 const angle=(k/120-.5)*Math.PI
 return {transform:'scaleX('+Math.sin(angle)+')',opacity:Math.min(1,4*Math.cos(angle))}
 })
 m.animate(keys,{duration:145000,delay:-145000*(i+.5)/meridians.length,iterations:Infinity})
 }
 }
}
spin();resize()
addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>previous=null)
if(!reduced.matches)requestAnimationFrame(tick)
reduced.addEventListener?.('change',()=>{spin();orbit();if(!reduced.matches){previous=null;requestAnimationFrame(tick)}})
}
try{startBackground()}catch(err){console.warn('Agnes: fondo estático',err)}
