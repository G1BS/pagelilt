'use strict'
const $=id=>document.getElementById(id), synth=window.speechSynthesis
const paths={link:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',doc:'M5 2h10l4 4v16H5z M9 10h6m-6 4h6m-6 4h4',pdf:'M5 2h10l4 4v16H5z M9 17q5-13 3-9t5 8q-5-3-10 1',paste:'M9 4H5v17h14V4h-4 M9 2h6v5H9z M9 11h6m-6 4h5'}
const icon=k=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
for(let n=-20;n<=20;n++){
 const b=document.createElement('b')
 b.style.height=4+58*Math.exp(-n*n/145)*(.25+.75*Math.cos(n*.38)**2)+'px'
 b.style.opacity=1-Math.abs(n)/25
 document.querySelector('.wave').append(b)
}
let prefs={theme:'Light',size:19,width:1040,voice:'',speed:1,volume:1},recent=[]
try{Object.assign(prefs,JSON.parse(localStorage.readerPrefs||'{}'))}catch{}
try{recent=JSON.parse(localStorage.readerHistory||'[]')}catch{}
if(!prefs.compact){
 if(prefs.width===720)prefs.width=1040
 if(prefs.size===22)prefs.size=19
 prefs.compact=true
}
let book,nodes=[],state='idle',token=0,voices=[],utterance
function save(key,value){
 try{localStorage.setItem(key,JSON.stringify(value))}
 catch{$('notice').textContent='Browser storage unavailable or full. Changes may be lost on reload.'}
}
function historySave(){save('readerHistory',recent)}
function appearance(){
 const root=document.documentElement
 root.dataset.theme=prefs.theme
 root.style.setProperty('--size',prefs.size+'px')
 root.style.setProperty('--width',prefs.width+'px')
}
const englishVoice=v=>/^en(?:[-_]|$)/i.test(v.lang)
const indianVoice=v=>/^en[-_](?:Latn[-_])?IN(?:[-_]|$)/i.test(v.lang)
function automaticVoice(){
 return voices.find(indianVoice)||voices.find(v=>v.default)||voices[0]
}
function loadVoices(){
 voices=(synth?.getVoices()||[]).filter(englishVoice)
  .sort((a,b)=>Number(indianVoice(b))-Number(indianVoice(a))||a.name.localeCompare(b.name))
 const picker=$('voice')
 const india=voices.some(indianVoice)
 picker.replaceChildren(new Option(india?'Auto · English (India)':'Auto · English',''))
 for(const v of voices){
  picker.add(new Option(v.name+' · '+(indianVoice(v)?'English (India)':v.lang),v.voiceURI))
 }
 picker.value=voices.some(v=>v.voiceURI===prefs.voice)?prefs.voice:''
 $('voiceHint').textContent=india?'Auto prefers Indian English.':
  'No Indian English voice detected. Add English (India) in your device’s speech settings, then reopen PageLilt.'
}
loadVoices()
synth?.addEventListener('voiceschanged',loadVoices)
for(const id of ['speed','rate'])for(const n of [.5,.75,1,1.25,1.5,1.75,2,2.5,3])$(id).add(new Option(n+'×',n))
for(const id of [...Object.keys(prefs).filter(k=>k!=='compact'),'rate']){
 const key=id==='rate'?'speed':id
 if(key!=='voice')$(id).value=prefs[key]
 $(id).oninput=()=>{
 prefs[key]=typeof prefs[key]==='number'?Number($(id).value):$(id).value
 $('rate').value=$('speed').value=prefs.speed
 appearance();save('readerPrefs',prefs)
 if(['speed','voice','volume'].includes(key)&&state!=='idle'){
 if(state==='playing')speak()
 else stop()
 }
 }
}
appearance()
$('settings').onclick=()=>{loadVoices();$('options').showModal()}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
function library(){
 stop();book=null;$('reader').hidden=true;$('home').hidden=false
 const list=$('history');list.replaceChildren()
 if(!recent.length)list.textContent='Articles you open will appear here on this device.'
 for(const item of recent){
 const b=document.createElement('button');b.className='row'
 b.innerHTML='<i>'+icon('doc')+'</i><span></span>›'
 const s=b.querySelector('span');s.textContent=item.title
 const meta=document.createElement('small');meta.textContent=item.kind+' · '+(item.done?'Finished':'Sentence '+(item.index+1));s.append(meta)
 b.onclick=()=>openBook(item);list.append(b)
 }
 window.scrollTo(0,0)
}
$('brand').onclick=()=>{if(book){window.history.replaceState(null,'','#home');navigate()}else location.hash='home'}
$('back').onclick=()=>{window.history.replaceState(null,'','#library');navigate()}
$('preferences').onclick=$('settings').onclick
function update(){
 $('play').textContent=state==='playing'?'Ⅱ':'▶'
 $('play').ariaLabel=state==='playing'?'Pause':state==='paused'?'Resume':'Play'
 if(!book)return
 const p=$('seek');p.max=nodes.length-1;p.value=book.index
 p.style.setProperty('--played',(book.done?100:100*book.index/Math.max(1,p.max))+'%')
 p.setAttribute('aria-valuetext','Sentence '+(book.index+1)+' of '+nodes.length)
 $('position').textContent=(book.index+1)+' / '+nodes.length
 $('prev').disabled=!book.index;$('next').disabled=book.index===nodes.length-1
}
function focusSentence(){
 document.querySelector('.active')?.classList.remove('active')
 const n=nodes[book.index];n.classList.add('active')
 const rect=n.getBoundingClientRect()
 if(rect.top<80||rect.bottom>$('player').getBoundingClientRect().top-24)n.scrollIntoView({block:'center'})
 update();historySave()
}
function stop(){
 token++;synth?.cancel();if(synth?.paused)synth.resume()
 state='idle';update()
}
function speak(){
 if(!synth){$('notice').textContent='Speech is unavailable in this browser.';return}
 stop();const current=token
 if(book.done)book.index=0
 book.done=false;state='playing';focusSentence()
 const u=utterance=new SpeechSynthesisUtterance(nodes[book.index].textContent.trim())
 u.voice=voices.find(v=>v.voiceURI===prefs.voice)||automaticVoice()||null
 u.lang=u.voice?.lang.replaceAll('_','-')||'en-IN'
 u.rate=prefs.speed;u.volume=prefs.volume

 u.onend=()=>{
 if(current!==token)return
 if(book.index+1<nodes.length){book.index++;speak()}
 else{book.done=true;state='idle';update();historySave()}
 }
 u.onerror=e=>{if(current===token){state='idle';update();$('notice').textContent='Speech failed ('+e.error+'). Try another voice.'}}
 synth.speak(u)
}
$('play').onclick=()=>{
 if(state==='playing'){state='paused';synth.pause()}
 else if(state==='paused'){state='playing';synth.resume()}
 else speak()
 update()
}
$('seek').onchange=()=>{
 const i=Number($('seek').value)
 if(state==='playing')jump(i)
 else{stop();book.index=i;book.done=false;focusSentence()}
}
$('stop').onclick=stop
function jump(i){book.index=i;book.done=false;speak()}
$('prev').onclick=()=>jump(book.index-1)
$('next').onclick=()=>jump(book.index+1)
// Old imports contain flattened navigation with no DOM or source URL left.
// Keep original blocks so the reader can always restore the full text.
function articleRows(item){
 if(!/(^|\.)moneycontrol\.com$/i.test(item.kind))return item.blocks
 const rows=item.blocks
 const marker=rows.findIndex(([,t])=>/\[utm_campaign\]\s*=>|^Did our AI summary help\?|^50\+ Live Trades/i.test(t.trim()))
 const menu=rows.slice(0,80).filter(([,t])=>/^(My Alerts|My Portfolio|My Watchlist|Go Ad-Free|My Account|Sensex Today)$/i.test(t.trim())).length
 if(marker<0&&menu<3)return rows
 const first=rows.findIndex(([tag,t],i)=>i>marker&&tag==='p'&&t.length>=85&&/[.!?।]/.test(t)&&!t.includes('=>'))
 if(first<0)return rows
 const result=[]
 let related=false
 for(const row of rows.slice(first)){
 const t=row[1].trim()
 if(/^(Discover the latest Business News|Subscribe to Tech Newsletters|Trending news$)/i.test(t))break
 if(/^Related stories$/i.test(t)){related=true;continue}
 if(related&&t.length>35&&!/[.!?]$/.test(t))continue
 related=false
 if(/^(Array\s*\(|50\+ Live Trades|Live Trades 50\+|Advertisement$|Also Read\s*:|Click Here To Read All)/i.test(t))continue
 result.push(row)
 if(/Moneycontrol advises users to check/i.test(t))break
 }
 return result.length?result:rows
}
const original=document.createElement('button')
$('details').after(original)
original.onclick=()=>{
 book.showOriginal=!book.showOriginal
 book.index=0;book.done=false;book.cleaned=!book.showOriginal
 openBook(book)
}
function openBook(item){
 if(location.hash!=='#read')window.history.pushState({from:location.hash||'#home'},'','#read')
 stop();book=item;nodes=[]
 let segmenter
 try{segmenter=new Intl.Segmenter(item.lang||undefined,{granularity:'sentence'})}catch{}
 const article=document.querySelector('article');article.replaceChildren()
 const clean=articleRows(item)
 original.hidden=clean===item.blocks
 original.textContent=item.showOriginal?'Hide site menus':'Show original'
 const rows=item.showOriginal?item.blocks:clean
 if(rows!==item.blocks&&!item.cleaned){
 // Map the saved sentence to the retained text, falling back to the opening.
 let old=0,kept=0,mapped=0
 const retained=new Set(rows)
 for(const row of item.blocks){
 const count=Array.from(segmenter?segmenter.segment(row[1]):row[1].split(/(?<=[.!?])(?=\s)/)).filter(x=>(x.segment??x).trim()).length
 if(item.index<old+count){mapped=retained.has(row)?kept+item.index-old:kept;break}
 old+=count;if(retained.has(row))kept+=count
 }
 item.index=mapped;item.cleaned=true;item.done=false
 }
 for(const [tag,text] of rows){
 const block=document.createElement(tag==='h2'?'h2':'p')
 const parts=segmenter?segmenter.segment(text):text.split(/(?<=[.!?])(?=\s)/)
 for(const part of parts){
 const t=part.segment??part;if(!t.trim())continue
 const n=document.createElement('span'),i=nodes.length
 n.textContent=t;n.onclick=()=>jump(i);nodes.push(n);block.append(n)
 }
 article.append(block)
 }
 recent=[item,...recent.filter(x=>x!==item)].slice(0,8)
 item.index=Math.min(item.index,nodes.length-1)
 const words=rows.map(x=>x[1]).join(' ').trim().split(/\s+/).length
 $('details').textContent=item.kind+'   /   '+words.toLocaleString()+' words   /   '+Math.ceil(words/180)+' min read'
 $('title').textContent=item.title;$('status').textContent=$('notice').textContent=''
 $('home').hidden=true;$('reader').hidden=false
 focusSentence();if(!item.index)window.scrollTo(0,0)
}
function add(title,blocks,kind,lang){
 blocks=blocks.filter(x=>x[1].trim())
 if(!blocks.length)throw Error('No readable text found. Scans need OCR. Try pasting the text.')
 openBook({title:title.trim()||blocks[0][1].slice(0,80),blocks,kind,lang,index:0})
}
const lines=t=>t.split(/\r?\n+/).filter(x=>x.trim()).map(x=>[/^#{1,6} /.test(x)?'h2':'p',x.replace(/^#{1,6} /,'').trim()])
$('paste').onclick=()=>$('editor').showModal()
$('draft').onsubmit=e=>{
 e.preventDefault();if(!$('bodyText').value.trim())return
 add($('heading').value,lines($('bodyText').value),'Pasted text')
 $('editor').close();e.target.reset()
}
function blocks(root){
 root.querySelectorAll('script,style,nav,aside,footer,form,button,[hidden]').forEach(n=>n.remove())
 root.querySelectorAll('br').forEach(n=>n.replaceWith('\n'))
 const result=[]
 for(const n of root.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,pre,blockquote')){
 if(n.querySelector('p,li,blockquote'))continue
 result.push([/^H/.test(n.tagName)?'h2':'p',n.textContent.trim()])
 }
 return result.length?result:lines(root.textContent)
}
function importPage(html,source){
 // Keep imported markup detached. Only plain text reaches the reader.
 const t=document.createElement('template');t.innerHTML=html
 const page=document.implementation.createHTMLDocument('')
 page.body.append(t.content)
 const title=page.querySelector('meta[property="og:title"]')?.content||page.querySelector('h1')?.textContent.trim()||page.body.querySelector('title')?.textContent
 page.querySelectorAll('script,style,iframe,object,embed,link,base,img,video,audio,form,nav,aside,noscript,template,footer,[hidden],[aria-hidden=true],[id*=widget i],.advertisement,.related-news,.social-share').forEach(n=>n.remove())
 const body=page.querySelector('.available-content .body.markup')||page.querySelector('[itemprop="articleBody"],#contentdata,.article-body,.story-body')
 if(body)page.body.replaceChildren(body)
 const parsed=window.Readability && new Readability(page.cloneNode(true),{disableJSONLD:true,charThreshold:150}).parse()
 if(parsed?.content)t.innerHTML=parsed.content
 const root=parsed?.content?t.content:body||page.querySelector('article,main')
 if(!root)throw Error()
 const headline=title||parsed?.title||source
 const clean=blocks(root).filter(([,text])=>text.trim()!==headline&&!/^(also read|read more|advertisement|sponsored links)\s*(:|$)/i.test(text))
 // Moneycontrol places a summary and feedback prompt before the article.
 const feedback=clean.findIndex(([,text])=>/^Did our AI summary help\?$/i.test(text.trim()))
 const start=source.endsWith('.moneycontrol.com')&&feedback>=0&&feedback+1<clean.length?feedback+1:0
 add(headline,clean.slice(start),source,parsed?.lang)
 $('fallback').hidden=true
}
$('copyArticle').onclick=()=>$('paste').click()
$('savedPage').onclick=()=>$('htmlFile').click()
$('htmlFile').onchange=async()=>{
 const file=$('htmlFile').files[0]
 if(!file)return
 $('htmlFile').value=''
 try{importPage(await file.text(),file.name)}
 catch{$('reason').textContent='No readable article found in this file. Copy the visible article and choose Paste text.'}
}
$('url').oninput=()=>{$('fallback').hidden=true;$('status').textContent=''}
$('link').onsubmit=async e=>{
 e.preventDefault()
 const url=new URL($('url').value)
 $('fallback').hidden=true
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password){
  $('status').textContent='Enter a public HTTP or HTTPS address without login details.'
  return
 }
 $('source').href=url.href
 $('status').textContent='Opening article…'
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),15000)
 const submit=$('link').querySelector('button')
 submit.disabled=true
 let message
 try{
  const response=await fetch(url,{credentials:'omit',signal:controller.signal,referrerPolicy:'no-referrer'})
  if(!response.ok)message='The website returned HTTP '+response.status+'. Check the address and your access to the page.'
  else if(!response.headers.get('content-type')?.includes('html'))message='This link returned a file. Download it and use the document upload option.'
  else{
   const html=await response.text()
   try{importPage(html,url.hostname)}
   catch{message='The page loaded, but PageLilt could not find readable article text.'}
  }
 }catch{
  if(controller.signal.aborted)message='The page took too long to respond. Try again.'
  else if(!navigator.onLine)message='You appear to be offline. Reconnect to open web links.'
  else message='Your browser could not fetch '+url.hostname+'. The site may restrict access from other apps, or the connection failed.'
 }finally{
  clearTimeout(timer)
  submit.disabled=false
  $('status').textContent=''
  if(message){$('reason').textContent=message;$('fallback').hidden=false}
 }
}
async function pdf(data){
 const lib=await import('./vendor/pdf.mjs')
 lib.GlobalWorkerOptions.workerSrc=new URL('./vendor/worker.mjs',location.href).href
 const file=await lib.getDocument({data,isEvalSupported:false}).promise,out=[]
 try{
 for(let i=1;i<=file.numPages;i++){
 const page=await file.getPage(i),content=await page.getTextContent()
 let paragraph='',last
 for(const t of content.items){
 if(!t.str?.trim())continue
 if(last&&Math.abs(last.transform[5]-t.transform[5])>1.7*Math.max(last.height,t.height)){
 out.push(['p',paragraph]);paragraph=''
 }
 paragraph+=(paragraph?' ':'')+t.str.trim();last=t
 }
 if(paragraph)out.push(['p',paragraph])
 }
 return out
 }finally{await file.destroy()}
}
async function docx(arrayBuffer){
 if(!window.mammoth)await new Promise((resolve,reject)=>{
 const s=document.createElement('script');s.src='./vendor/mammoth.js';s.onload=resolve;s.onerror=reject;document.head.append(s)
 })
 const html=await mammoth.convertToHtml({arrayBuffer},{externalFileAccess:false,convertImage:mammoth.images.imgElement(()=>({}))})
 const t=document.createElement('template');t.innerHTML=html.value;return blocks(t.content)
}
for(const id of ['pdf','doc'])$(id).onclick=()=>{
 $('file').accept=id==='pdf'?'.pdf':'.docx,.txt';$('file').click()
}
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return
 $('file').value='';$('status').textContent='Reading document…'
 try{
 const ext=f.name.split('.').pop().toLowerCase()
 if(!['pdf','docx','txt'].includes(ext))throw Error('Choose PDF, DOCX or TXT.')
 const data=ext==='txt'?lines(await f.text()):await (ext==='pdf'?pdf:docx)(await f.arrayBuffer())
 add(f.name.replace(/\.[^.]+$/,''),data,ext.toUpperCase())
 }catch(e){$('status').textContent='Import failed. '+e.message+' Try Paste text.'}
}
function navigate(){
 const shelf=location.hash==='#library'
 if(location.hash==='#read'&&recent.length){openBook(recent[0]);return}
 $('imports').hidden=shelf
 document.querySelector('.recent h2').textContent=shelf?'Your library':'Recently opened'
 for(const link of document.querySelectorAll('nav a')){
  if(link.hash===(shelf?'#library':'#home'))link.setAttribute('aria-current','page')
  else link.removeAttribute('aria-current')
 }
 library()
}
window.addEventListener('hashchange',navigate)
navigate()

let installPrompt
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 installPrompt=event
})
$('install').onclick=async()=>{
 if(!installPrompt){$('guide').showModal();return}
 const prompt=installPrompt
 installPrompt=null
 await prompt.prompt()
}
window.addEventListener('appinstalled',()=>{$('install').hidden=true})
if('serviceWorker' in navigator && location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js')
 .then(()=>navigator.serviceWorker.ready)
 .then(()=>{$('offline').textContent='Ready for offline reading. New web articles and some voices need a connection.'})
 .catch(()=>{$('offline').textContent='Offline setup failed. Reconnect and reload to try again.'})
}else $('offline').textContent='Installation and offline reading require HTTPS or localhost.'
