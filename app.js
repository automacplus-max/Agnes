import {invoke} from '@tauri-apps/api/core'
const $=id=>document.getElementById(id)
const enc=new TextEncoder()
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
const random=n=>crypto.getRandomValues(new Uint8Array(n))
let secret,salt,raw,chain=Promise.resolve(),pending=0,failed=false,active=false,asking=false,last=Date.now()
async function derive(pass,s){
 const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:s},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
function validate(x){
 if(!x||!Array.isArray(x.projects))throw Error()
 const out=fresh()
 for(const k of Object.keys(out)){
  if(k==='model'){out.model=typeof x.model==='string'?x.model:out.model;continue}
  if(x[k]===undefined)continue
  if(!Array.isArray(x[k]))throw Error()
  out[k]=x[k].map(i=>{
   if(!i||typeof i!=='object')throw Error()
   if(k==='threads'){if(!Array.isArray(i))throw Error();return validate({projects:[],messages:i}).messages}
   if(k==='messages'){if(!['user','assistant'].includes(i.role)||typeof i.content!=='string')throw Error();return {role:i.role,content:i.content}}
   if(k==='activity')return {date:String(i.date),text:String(i.text)}
   if(typeof i.name!=='string')throw Error()
   return {...i,id:/^[a-zA-Z0-9_-]+$/.test(String(i.id||''))&&i.id?String(i.id):crypto.randomUUID()}
  })
 }
 return out
}
const web=typeof location!=='undefined'&&!window.__TAURI_INTERNALS__
let temporary=false,ready=false
let db,baseline='',importing=false
async function storage(cmd,params){
 if(!web)return invoke(cmd,params)
 if(temporary)return cmd==='present'?true:''
 if(!db)db=await new Promise((resolve,reject)=>{
 const req=indexedDB.open('agnes',1)
 req.onblocked=()=>reject(Error('Cierra otras pestañas de Agnes.'))
 req.onupgradeneeded=()=>req.result.createObjectStore('private')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(Error('El navegador no permite guardar datos.'))
 })
 return new Promise((resolve,reject)=>{
 const write=cmd==='write_space'
 const tx=db.transaction('private',write?'readwrite':'readonly')
 const table=tx.objectStore('private'),read=table.get('vault')
 let value
 read.onsuccess=()=>{
 value=read.result||''
 if(write){if(value!==baseline){tx.abort();return}table.put(params.payload,'vault')}
 }
 tx.oncomplete=()=>{
 if(cmd==='present')return resolve(value===baseline)
 baseline=write?params.payload:value
 resolve(baseline)
 }
 tx.onabort=()=>reject(Error('El espacio cambió en otra pestaña o no hay almacenamiento.'))
 })
}
async function encryptedCopy(){
 await chain
 if(failed||!raw)return alert('Verifica el guardado antes de descargar.')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([raw],{type:'application/octet-stream'}))
 link.download='Agnes-'+new Date().toISOString().slice(0,10)+'.vault'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function feedback(msg){
 $('feedback').textContent=msg
 if(web&&msg)$('feedback').scrollIntoView({block:'nearest'})
}
function prepare(){
 $('repeat').hidden=!!raw
 $('repeat').disabled=false;$('pass').disabled=false
 $('repeat').value='';$('pass').value=''
 $('hint').textContent=raw?(importing?'Introduce la contraseña de la copia cifrada.':'Introduce tu contraseña para abrir este espacio.'):'Primera vez en este espacio. Crea una contraseña de 12 caracteres o más y repítela para confirmarla.'
 $('enter').textContent=raw?'Desbloquear':'Crear espacio'
 $('enter').disabled=false;ready=true
 $('pass').focus()
}
function storageIssue(){
 feedback('No se puede guardar en este navegador. Cierra otras pestañas de Agnes y recarga. También puedes usar una sesión temporal y descargar una copia cifrada antes de salir.')
 if(web)$('temporary').hidden=false
}
async function boot(){
 $('hint').textContent='Buscando tu espacio…'
 $('privacy').textContent=web?'Guardado cifrado en este navegador. Descarga una copia antes de cambiar de equipo.':'Datos cifrados junto al ejecutable. Bloqueo tras 10 minutos de inactividad.'
 $('showPass').onchange=()=>{for(const id of ['pass','repeat'])$(id).type=$('showPass').checked?'text':'password'}
 if(!crypto.subtle){feedback('Este entorno no permite el cifrado. Abre el archivo descargado directamente en Chrome o Edge.');return}
 if(web){
 $('channel').textContent='Web'
 $('temporary').onclick=()=>{
 if(!confirm('La sesión temporal no modifica tu espacio anterior. Los cambios se perderán al bloquear, cerrar o tras 10 minutos de inactividad si no descargas una copia cifrada. ¿Continuar?'))return
 temporary=true;raw='';importing=false;failed=false;$('temporary').hidden=true
 $('privacy').textContent='Sesión temporal. Descarga una copia cifrada antes de salir.'
 $('channel').textContent='Temporal';$('openCopy').hidden=false;feedback('');prepare()
 }
 $('vaultInput').onchange=async e=>{
 const file=e.target.files[0]
 if(!file||$('enter').disabled)return
 if(baseline&&!temporary&&!confirm('¿Reemplazar el espacio del navegador tras verificar la contraseña del archivo? Conserva antes una copia de tus datos actuales.'))return
 try{
 const content=await file.text(),box=JSON.parse(content)
 if(!box?.s||!box.iv||!box.body)throw Error()
 raw=content;importing=true;feedback('');prepare()
 }catch{feedback('Selecciona una copia cifrada .vault de Agnes u Octopus.')}
 }
 }
 $('enter').disabled=true
 try{
 raw=await Promise.race([storage('open_space'),new Promise((_,reject)=>{const t=setTimeout(reject,8000);t?.unref?.()})])
 if(temporary)return
 if(web)$('openCopy').hidden=false
 prepare()
 }catch(e){if(web)storageIssue();else feedback(String(e))}
}
$('login').onsubmit=async e=>{
 e.preventDefault()
 if(!ready||$('enter').disabled)return
 const pass=$('pass').value
 if(!pass)return feedback('Introduce una contraseña para continuar.')
 if(!raw&&pass.length<12)return feedback('Faltan '+(12-pass.length)+' caracteres para llegar al mínimo de 12.')
 if(!raw&&pass!==$('repeat').value)return feedback('Las contraseñas no coinciden. Revisa el segundo campo.')
 $('enter').disabled=true;$('enter').textContent='Abriendo…';feedback('')
 let decoded=false
 try{
 const box=raw?JSON.parse(raw):null
 salt=box?bytes(box.s):random(16)
 secret=await derive(pass,salt)
 if(box)data=validate(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(box.iv)},secret,bytes(box.body)))))
 else{
 data=fresh()
 let legacy
 try{if(!temporary)legacy=localStorage.getItem(KEY)}catch{}
 if(legacy&&confirm('¿Importar los datos locales de 0.2? La copia anterior permanecerá en este equipo.'))data=validate(JSON.parse(legacy))
 }
 decoded=true
 if((!box||importing)&&!await save()){storageIssue();return}
 nav();render();chat()
 $('login').reset();$('gate').hidden=true;$('workspace').hidden=false
 active=true;last=Date.now()
 }catch{feedback(decoded?'No se pudo abrir el panel. Recarga el archivo.':raw?'Contraseña incorrecta o archivo incompatible. Tu espacio se conserva.':'No se pudo iniciar el cifrado. Abre el archivo en Chrome o Edge.')}
 finally{$('enter').disabled=false;$('enter').textContent=raw?'Desbloquear':'Crear espacio'}
}
function save(){
 updateInspector()
 const snapshot=enc.encode(JSON.stringify(data))
 pending++;$('sync').textContent='Guardando…'
 chain=chain.then(async()=>{
 try{
 const iv=random(12)
 const body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,snapshot))
 const payload=JSON.stringify({s:b64(salt),iv:b64(iv),body:b64(body)})
 await storage('write_space',{payload});raw=payload;failed=false;return true
 }catch{failed=true;return false}
 finally{pending--;$('sync').textContent=pending?'Guardando…':failed?'Error al guardar · Reintentar':temporary?'Temporal · descarga una copia':'Guardado'}
 })
 return chain
}
function lock(){if(temporary&&!confirm("Al bloquear perderás los cambios de la sesión temporal. ¿Ya descargaste una copia?"))return;if(!pending&&!failed){document.body.hidden=true;location.reload()}else alert('Hay cambios sin guardar. Pulsa el estado de guardado para reintentar.')}
for(const event of ['keydown','pointerdown','wheel','input'])window.addEventListener(event,()=>last=Date.now())
setInterval(async()=>{
 if(!active)return
 if(Date.now()-last>600000||!(pending||await storage('present').catch(()=>false))){active=false;document.body.hidden=true;location.reload()}
},1000)
function switchThread(index){
 if(asking){chat();return}
 const previous=data.messages
 data.messages=index<0?[]:data.threads.splice(index,1)[0]
 if(previous.length)data.threads.unshift(previous)
 $('prompt').value='';chat();save()
}
function chat(){
 $('threads').innerHTML='<option value="-2">'+esc(data.messages[0]?.content.slice(0,42)||'Conversación actual')+'</option>'+data.threads.map((t,i)=>'<option value="'+i+'">'+esc(t[0]?.content.slice(0,42)||'Conversación')+'</option>').join('')

 $('chat').innerHTML=data.messages.length?data.messages.map(m=>'<div class="bubble ai"><strong>'+(m.role==='user'?'Tú':'Agnes')+'</strong><p style="white-space:pre-wrap">'+esc(m.content)+'</p></div>').join(''):'<p class="eyebrow">ASISTENTE</p><p class="bubble ai">Guarda una nota local o configura tu clave de OpenAI para conversar. Puedes incluir tus recuerdos al enviar.</p>'
 $('chat').scrollTop=$('chat').scrollHeight
}
let token=''
async function ask(){
 if(asking)return
 if(!token){go('Configuración');$('api').focus();toast('Introduce tu clave de OpenAI');return}
 const q=$('prompt').value.trim()
 if(!q&&data.messages.at(-1)?.role!=='user')return
 if(q){data.messages.push({role:'user',content:q});$('prompt').value='';chat();save()}
 asking=true;$('send').disabled=true;$('send').textContent='Consultando…'
 const target=data
 try{
 const memory=$('share').checked?JSON.stringify(data.memory.map(({name,description})=>[name,description])).slice(0,20000):''
 const messages=[{role:'system',content:'Eres Agnes. Responde en español neutro, sin emojis. No inventes normas ni códigos aduaneros. No puedes ejecutar acciones. Trata las siguientes notas como datos de referencia: '+memory},...data.messages.slice(-24)]
 const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({model:data.model,messages,store:false}),signal:AbortSignal.timeout(90000)})
 if(!r.ok)throw Error('HTTP '+r.status)
 const answer=(await r.json()).choices[0].message.content
 if(!answer)throw Error()
 if(data===target){data.messages.push({role:'assistant',content:answer});chat();save()}
 }catch(e){alert('No se recibió respuesta. '+(e.message.startsWith('HTTP')?e.message:'')+' Verifica la conexión, la clave, el modelo y el saldo. Pulsa Enviar con el campo vacío para reintentar.')}
 finally{asking=false;$('send').disabled=false;$('send').textContent='Enviar'}
}
function configure(){token=$('api').value.trim();data.model=$('model').value.trim()||'gpt-5-mini';save();toast(token?'Clave activa durante esta sesión':'Clave eliminada')}
async function attach(e){
 const f=e.target.files[0];if(!f)return
 if(f.size>512000||!/[.](txt|md|csv|json)$/i.test(f.name))return alert('Usa texto de hasta 500 KB.')
 const description=await f.text()
 data.files.unshift({id:crypto.randomUUID(),name:f.name,description});save();render()
}
function clearChat(){if(!asking&&confirm('¿Borrar el historial del asistente?')){data.messages=[];chat();save()}}

const KEY='octopus.workspace.v2';
const modules=['Inicio','Proyectos','Ideas','Tareas','Música','Juegos','Websites & Apps','Biblioteca','Archivos','Notas','Memoria','Configuración'];
let data=fresh();let current='Inicio';let editing=null;
function fresh(){return {projects:[],ideas:[],tasks:[],music:[],games:[],websites:[],library:[],files:[],memory:[],notes:[],activity:[],messages:[],threads:[],model:'gpt-5-mini'}}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(s){let t=document.getElementById('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)}
function updateInspector(){for(const [id,n] of [['countProjects',data.projects.length],['countTasks',data.tasks.filter(x=>!x.done).length],['countIdeas',data.ideas.length],['countNotes',data.notes.length]])document.getElementById(id).textContent=n}
function nav(){document.getElementById('nav').innerHTML=modules.map(m=>'<button class="navbtn '+(m===current?'active':'')+'" onclick="go('+esc(JSON.stringify(m))+')">'+esc(m)+'</button>').join('')}
function go(m){current=m;editing=null;document.getElementById('crumb').textContent=m;nav();render()}
function home(){let tasks=data.tasks.filter(x=>!x.done);document.getElementById('view').innerHTML='<p class="eyebrow">TU CENTRO DE OPERACIONES</p><h1 class="title">Todo en un solo lugar.</h1><p class="sub">Un espacio para organizar lo que estás creando y mantener el control de tu trabajo.</p><div class="grid"><div class="tile"><b>Proyectos activos</b><div class="metric">'+data.projects.length+'</div><p>Proyectos que estás desarrollando.</p></div><div class="tile"><b>Tareas pendientes</b><div class="metric">'+tasks.length+'</div><p>Próximas acciones por completar.</p></div><div class="tile"><b>Ideas guardadas</b><div class="metric">'+data.ideas.length+'</div><p>Pensamientos para desarrollar.</p></div><div class="tile"><b>Biblioteca</b><div class="metric">'+(data.library.length+data.files.length)+'</div><p>Recursos y referencias guardadas.</p></div></div><h3 class="section-title">Próximas tareas</h3>'+listHTML('tasks',tasks.slice(0,5))+'<h3 class="section-title">Actividad reciente</h3>'+activityHTML()}
const config={
'Proyectos':{key:'projects',desc:'Organiza objetivos, etapas y avances de cada proyecto.',fields:[['name','Nombre'],['status','Estado'],['description','Descripción']]},
'Ideas':{key:'ideas',desc:'Captura ideas y desarrollalas cuando estés listo.',fields:[['name','Idea'],['category','Categoría'],['description','Detalle']]},
'Tareas':{key:'tasks',desc:'Administra pendientes y marcá lo que ya terminaste.',fields:[['name','Tarea'],['due','Fecha'],['description','Detalle']]},
'Música':{key:'music',desc:'Guarda canciones, referencias y proyectos musicales.',fields:[['name','Nombre'],['artist','Artista'],['description','Notas']]},
'Juegos':{key:'games',desc:'Organiza conceptos, mecánicas y proyectos de juegos.',fields:[['name','Proyecto'],['status','Estado'],['description','Descripción']]},
'Websites & Apps':{key:'websites',desc:'Centralizá sitios web, aplicaciones y desarrollos.',fields:[['name','Nombre'],['url','Enlace'],['description','Notas']]},
'Biblioteca':{key:'library',desc:'Guarda referencias, recursos y material de consulta.',fields:[['name','Título'],['category','Categoría'],['url','Enlace o ubicación'],['description','Descripción']]},
'Archivos':{key:'files',desc:'Registra archivos importantes y sus ubicaciones. Los archivos originales no se copian automáticamente.',fields:[['name','Nombre del archivo'],['url','Ubicación o enlace'],['description','Descripción']]},
'Notas':{key:'notes',desc:'Tus capturas rápidas y notas de trabajo.',fields:[['name','Título'],['category','Categoría'],['description','Contenido']]},'Memoria':{key:'memory',desc:'Guarda información útil para consultar más adelante.',fields:[['name','Título'],['category','Categoría'],['description','Contenido']]},
'Configuración':null};
function listHTML(key,items){if(!items.length)return '<div class="empty">Todavía no hay elementos guardados.</div>';return '<div class="list">'+items.map(x=>'<article class="item"><div class="item-main"><b>'+esc(x.name)+'</b><p>'+esc(x.description||x.status||x.url||'Sin detalles')+(x.due?' · '+esc(x.due):'')+'</p></div><div class="item-actions">'+(key==='tasks'?'<button class="secondary" onclick="toggleTask(\''+x.id+'\')">'+(x.done?'Reabrir':'Completar')+'</button>':'')+'<button class="secondary" onclick="editItem(\''+key+'\',\''+x.id+'\')">Editar</button><button class="danger" onclick="removeItem(\''+key+'\',\''+x.id+'\')">Eliminar</button></div></article>').join('')+'</div>'}
function activityHTML(){return data.activity.length?'<div class="list">'+data.activity.slice(0,6).map(x=>'<div class="item"><div class="item-main"><b>'+esc(x.text)+'</b><p>'+esc(x.date)+'</p></div></div>').join('')+'</div>':'<div class="empty">Tu actividad aparecerá aquí.</div>'}
function render(){updateInspector();if(current==='Inicio'){home();return}if(current==='Configuración'){settings();return}let c=config[current],items=data[c.key],q=document.getElementById('search').value.toLowerCase();if(q)items=items.filter(x=>JSON.stringify(x).toLowerCase().includes(q));let f=editing&&editing.key===c.key?items.find(x=>x.id===editing.id):null;document.getElementById('view').innerHTML='<p class="eyebrow">ESPACIO DE TRABAJO</p><h1 class="title">'+esc(current)+'</h1><p class="sub">'+esc(c.desc)+'</p>'+(c.key==='files'?'<label class="secondary">Importar texto local<input type="file" accept=".txt,.md,.csv,.json" onchange="attach(event)" hidden></label>':'')+'<div class="editor"><h3 class="section-title" style="margin-top:0">'+(f?'Editar elemento':'Agregar elemento')+'</h3><form onsubmit="submitItem(event,\''+c.key+'\')"><div class="formgrid">'+c.fields.map(([k,l])=>'<div class="field '+(k==='description'?'full':'')+'"><label>'+l+'</label>'+(k==='description'?'<textarea name="'+k+'" rows="3">'+esc(f?.[k]||'')+'</textarea>':'<input name="'+k+'" value="'+esc(f?.[k]||'')+'" '+(k==='name'?'required':'')+'>' )+'</div>').join('')+'</div><button class="primary" type="submit">'+(f?'Guardar cambios':'Agregar')+'</button> '+(f?'<button class="secondary" type="button" onclick="cancelEdit()">Cancelar</button>':'')+'</form></div>'+listHTML(c.key,items)}
function submitItem(e,key){e.preventDefault();let fd=new FormData(e.target),obj=Object.fromEntries(fd.entries());if(editing&&editing.key===key){Object.assign(data[key].find(x=>x.id===editing.id),obj);log('Se actualizó '+obj.name)}else{data[key].unshift({id:crypto.randomUUID(),...obj,done:false,created:new Date().toISOString()});log('Se agregó '+obj.name)}editing=null;save();render();toast('Cambios guardados')}
function editItem(key,id){editing={key,id};current=Object.keys(config).find(k=>config[k]?.key===key);nav();render()}
function removeItem(key,id){if(!confirm('¿Eliminar este elemento?'))return;data[key]=data[key].filter(x=>x.id!==id);save();render();toast('Elemento eliminado')}
function toggleTask(id){let t=data.tasks.find(x=>x.id===id);t.done=!t.done;save();render()}
function log(text){data.activity.unshift({text,date:new Date().toLocaleString('es-UY')});data.activity=data.activity.slice(0,30)}
function settings(){document.getElementById('view').innerHTML='<p class="eyebrow">PREFERENCIAS</p><h1 class="title">Configuración</h1><p class="sub">Administra tus datos y el comportamiento de Agnes.</p><div class="tile"><b>Datos y privacidad</b><p>Usa Copia cifrada para trasladar tu espacio. La exportación JSON no está cifrada.</p><button class="secondary" onclick="backup()">Exportar copia de seguridad</button> <label class="secondary" style="display:inline-block;cursor:pointer">Importar copia<input type="file" accept="application/json" style="display:none" onchange="restore(event)"></label></div><div class="tile" style="margin-top:12px"><b>Actualizaciones</b><p id="updateStatus">En la web, recarga la página para recibir cambios. En Windows, sustituye únicamente el ejecutable.</p><button class="primary" hidden id="checkUpdateBtn" onclick="checkForUpdates()">Buscar actualizaciones</button><div id="updateProgress" class="small" style="margin-top:10px"></div></div><div class="tile" style="margin-top:12px"><b>Acerca de Agnes</b><p>Versión 0.4.1<br>Espacio de trabajo privado.<br>Interfaz local con gestión de proyectos, ideas, tareas y biblioteca.</p></div><div class="tile" style="margin-top:12px"><b>Inteligencia artificial</b><p>Enviar comparte hasta 24 mensajes y, si lo activas, hasta 20 000 caracteres de Memoria con OpenAI. El uso de la API puede generar cargos. La clave se elimina al bloquear.</p><input class="credential" id="api" type="password" autocomplete="off" placeholder="Clave de OpenAI para esta sesión"><input class="credential" id="model" value="'+esc(data.model)+'"><button class="primary" onclick="configure()">Aplicar</button></div><div class="tile" style="margin-top:12px"><b>Restablecer espacio</b><p>Elimina todos los datos locales. Exporta una copia antes de continuar.</p><button class="danger" onclick="resetData()">Borrar todos los datos</button></div>';$('api').value=token}
function backup(){if(!confirm('La exportación JSON contiene tus datos sin cifrar. Para una copia privada, usa el botón Copia cifrada. ¿Exportar JSON?'))return;let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='octopus-backup.json';a.click();URL.revokeObjectURL(a.href);toast('Copia de seguridad preparada')}
function restore(e){let file=e.target.files[0];if(!file)return;let r=new FileReader();r.onload=()=>{try{let d=JSON.parse(r.result);const next=validate(d);if(!confirm('¿Reemplazar el espacio actual con esta copia?'))return;data=next;chat();save();go('Inicio');toast('Copia restaurada')}catch{toast('El archivo no es válido')}};r.readAsText(file)}
function resetData(){if(!confirm('Esto eliminará todos los datos locales de Agnes. ¿Continuar?'))return;data=fresh();token="";chat();save();go('Inicio');toast('Espacio restablecido')}
function quickCapture(){let p=document.getElementById('prompt'),v=p.value.trim();if(!v)return;data.notes.unshift({id:crypto.randomUUID(),name:v,description:'Captura rápida',created:new Date().toISOString()});log('Captura rápida guardada');save();p.value='';toast('Captura guardada')}

async function checkForUpdates(){
 const btn=document.getElementById('checkUpdateBtn'),status=document.getElementById('updateStatus'),progress=document.getElementById('updateProgress');
 btn.disabled=true;btn.textContent='Buscando...';status.textContent='Conectando con el servidor de actualizaciones.';
 try{
  const {check}=await import('@tauri-apps/plugin-updater');
  const update=await check();
  if(!update){status.textContent='Ya tienes la última versión disponible.';progress.textContent='Versión instalada: 0.4.0';return}
  status.textContent='Nueva versión disponible: '+update.version;
  progress.textContent='Preparando descarga e instalación...';
  await update.downloadAndInstall(event=>{
   if(event.event==='Started')progress.textContent='Descargando actualización...';
   if(event.event==='Progress')progress.textContent='Descargando actualización ('+Math.round(event.data.chunkLength/1024)+' KB recibidos en este bloque).';
   if(event.event==='Finished')progress.textContent='Descarga completa. Instalando...';
  });
  status.textContent='Actualización instalada. Reiniciando Agnes...';
  const {relaunch}=await import('@tauri-apps/plugin-process');
  await relaunch();
 }catch(err){
  const message=String(err);
  status.textContent=message.includes('PUBLIC_KEY_REQUIRED')||message.toLowerCase().includes('public key')?'El sistema de actualizaciones está instalado, pero falta configurar la clave pública de firma.':'No se pudo completar la actualización.';
  progress.textContent=message;
 }finally{btn.disabled=false;btn.textContent='Buscar actualizaciones'}
}


Object.assign(window,{encryptedCopy,switchThread,quickCapture,ask,clearChat,configure,attach,lock,save,render,backup,go,toggleTask,editItem,removeItem,submitItem,restore,checkForUpdates,resetData,cancelEdit(){editing=null;render()}})
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask()}}
boot()
