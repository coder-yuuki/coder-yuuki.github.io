import {pickSpotlight, startClock, WAIT_MS} from './spotlight.js'
import {extractColors} from './colors.js'
import {mark,displayPalette,photoAt,paintBoard,demoColors} from './art.js'

import {postFor,intentFor} from './share.js'
const $=id=>document.getElementById(id)
const make=tag=>document.createElement(tag)
const twoD=(canvas,read=false)=>canvas.getContext('2d',{willReadFrequently:read})
const newCanvas=(w,h=w)=>{
  const canvas=make('canvas')
  canvas.width=w
  canvas.height=h
  return canvas
}
const waitFrame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
const onClick=(id,fn)=>$(id).addEventListener('click',fn)
const svgNS='http://www.w3.org/2000/svg'
for(const [d,dx] of mark){
  const el=document.createElementNS(svgNS,'path')
  el.setAttribute('transform','translate('+dx+' 0)')
  el.setAttribute('d',d)
  el.setAttribute('fill-rule','evenodd')
  $('wordmark').append(el)
}
for (const host of document.querySelectorAll('.dots')) {
  for(let i=0;i<5;i++)host.append(make('i'))
}
for(const el of document.querySelectorAll('[data-open]'))el.onclick=() => $(el.dataset.open).showModal()
for(const el of document.querySelectorAll('[data-close]'))el.onclick=() => el.closest('dialog').close()
for(const dlg of document.querySelectorAll('dialog:not(#making)')){
  dlg.onclick=e=>{
    if(e.target!==dlg)return
    const r=dlg.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
  }
}
let pending=[],busy=false,timer,run=0,outputUrl,nativePayload,copyTimer
function view(name){
  for(const id of ['home','selection','result'])$(id).hidden=id!==name
  window.scrollTo(0,0)
  if(name==='result') $('result-title').focus({preventScroll:true})
  if(name==='selection') $('select-title').focus({preventScroll:true})
}
function say(text){
  clearTimeout(timer)
  const target=document.querySelector('dialog[open]')||document.body
  target.append($('toast'))
  $('toast').textContent=text
  $('toast').hidden=false
  timer=setTimeout(()=>{$('toast').hidden=true},4300)
}
function release(photos){
  for(const p of photos)if(p?.bmp){p.bmp.width=1;p.bmp.height=1}
}
function validImage(f){
  return (f.type.startsWith('image/')||/\.(jpe?g|png|webp|avif|heic|heif|gif|bmp)$/i.test(f.name))&&!/svg/i.test(f.type)&&!(/\.svgz?$/i.test(f.name))
}
async function readPhoto(file){
  if(!validImage(file))throw Error('画像ファイルを選んでください。')
  const url=URL.createObjectURL(file)
  const img=new Image()
  try{
    img.src=url
    await img.decode()
    const w=img.naturalWidth,h=img.naturalHeight
    if(!w||!h)throw Error()
    const scale=Math.min(1,2304/Math.max(w,h),Math.sqrt(3000000/(w*h)))
    const bmp=newCanvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))
    const ctx=twoD(bmp)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(img,0,0,bmp.width,bmp.height)
    return {bmp}
  }catch{throw Error('読み込めない画像があります。JPEGやPNGでお試しください。')}
  finally{img.removeAttribute('src'); URL.revokeObjectURL(url)}
}
function sampleColors(photos){
  const canvas=newCanvas(80),ctx=twoD(canvas,true)
  ctx.imageSmoothingQuality='high'
  return extractColors(photos.map(photo=>{
    ctx.clearRect(0,0,80,80)
    photoAt(ctx,photo,0,0,80)
    return ctx.getImageData(0,0,80,80).data
  }))
}
async function samples(){
  const img=new Image()
  img.src='./seasons.webp'
  await img.decode()
  const s=img.naturalWidth/2
  return Array.from({length:4},(_,i)=>{
    const bmp=newCanvas(Math.floor(s)-4)
    twoD(bmp).drawImage(img,(i%2)*s+2,Math.floor(i/2)*s+2,s-4,s-4,0,0,bmp.width,bmp.height)
    return {bmp}
  })
}
function drawSlots(){
  view('selection')
  const host=$('slots')
  host.replaceChildren()
  for(let i=0;i<4;i++){
    const photo=pending[i]
    if(!photo){
      const add=make('button')
      add.className='empty'
      add.setAttribute('aria-label','写真を追加')
      add.innerHTML='<svg class="icon"><use href="#i-image"/></svg>'
      add.onclick=pick
      host.append(add)
      continue
    }
    const item=make('div')
    const canvas=newCanvas(320)
    photoAt(twoD(canvas),photo,0,0,320)
    const del=make('button')
    del.className='close'
    del.setAttribute('aria-label',(i+1)+'枚目を取り消す')
    del.innerHTML='<svg class="icon"><use href="#i-x"/></svg>'
    del.onclick=()=>{
      if(busy)return
      release(pending.splice(i,1))
      drawSlots()
    }
    item.append(canvas,del)
    host.append(item)
  }
  $('select-count').textContent=pending.length+' / 4 枚'
  $('more').textContent=pending.length===4?'パレットを作る':'あと'+(4-pending.length)+'枚選ぶ'
}
const nextSpotlight=pickSpotlight(navigator)
let clock=null
function startMaking(){
  const item=nextSpotlight()
  $('promo').href=item.url
  $('promo-icon').src='./icons/'+item.icon
  $('promo-name').textContent=item.name
  $('promo-text').textContent=item.text
  $('promo-link').textContent=item.link
  $('make-title').textContent='色を集めています'
  $('collected').classList.add('busy')
  for(const dot of $('collected').children)dot.removeAttribute('style')
  $('making').style.setProperty('--duration',WAIT_MS+'ms')
  $('making').showModal()
  clock=startClock(left=>{
    $('countdown').textContent=left>0?'あと'+left+'秒で仕上がりを表示します':'処理が終わり次第、自動で表示します'
  })
  return clock
}
function cancelMaking(){
  if(!$('making').open)return
  run++
  clock?.cancel()
  clock=null
  busy=false
  $('making').close()
  if(pending.length)drawSlots()
}
$('making').oncancel=e=>{e.preventDefault();cancelMaking()}
onClick('cancel-make',cancelMaking)
async function take(files,demo=false){
  if(busy)return
  const token=++run
  const space=4-pending.length
  if(files.length>space){
    say('選べる写真は合計4枚です。あと'+space+'枚まで選んでください。')
    return
  }
  busy=true
  const creating=demo||files.length===space
  const countdown=creating?startMaking():null
  if(!creating){
    $('choose').disabled=$('more').disabled=true
    $('more').textContent='読み込み中…'
    $('choose').setAttribute('aria-busy','true')
  }
  const added=[]
  try{
    if(creating)await waitFrame()
    if(token!==run)return
    if(demo)added.push(...await samples())
    else for(const f of files){
      const photo=await readPhoto(f)
      added.push(photo)
      if(token!==run)break
    }
    if(token!==run){release(added);return}
    if(!creating){
      pending.push(...added)
      drawSlots()
      return
    }
    const photos=pending.concat(added)
    const palette=displayPalette(demo?demoColors:sampleColors(photos))
    $('collected').classList.remove('busy')
    palette.forEach((color,i)=>{$('collected').children[i].style.backgroundColor=color})
    $('make-title').textContent='5色がそろいました！'
    const [image]=await Promise.all([renderPNG(photos,palette),countdown.elapsed])
    if(token!==run){release(added);return}
    clock=null
    showResult(image,palette)
    $('slots').replaceChildren()
    pending=[]
    release(photos)
    $('making').close()
    view('result')
  }catch(e){
    if(token!==run){release(added);return}
    countdown?.cancel()
    clock=null
    if(creating)$('making').close()
    if(pending.length<4)pending.push(...added.filter(p=>!pending.includes(p)))
    if(pending.length)drawSlots()
    say(demo?'見本を読み込めませんでした。もう一度お試しください。':e.message||'写真を読み込めませんでした。')
  }finally{
    if(token===run){
      busy=false
      $('choose').disabled=$('more').disabled=false
      $('choose').removeAttribute('aria-busy')
      if(!creating&&pending.length<4)$('more').textContent='あと'+(4-pending.length)+'枚選ぶ'
    }
  }
}
function pick(){
  if(!busy)$('picker').click()
}
onClick('choose',pick)
onClick('more',()=>pending.length===4?take([]):pick())
onClick('cancel-selection',()=>{
  if(busy)return
  release(pending)
  pending=[]
  $('slots').replaceChildren()
  view(outputUrl?'result':'home')
})
onClick('demo',()=>take([],true))
$('picker').onchange=e=>{
  const files=[...e.target.files]
  e.target.value=''
  if(files.length)take(files)
}
window.addEventListener('dragover',e=>{
  e.preventDefault()
  if(!busy&&!document.querySelector('dialog[open]')&&e.dataTransfer.types.includes('Files'))$('drag').hidden=false
})
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drag').hidden=true})
window.addEventListener('drop',e=>{
  e.preventDefault()
  $('drag').hidden=true
  if(!busy&&!document.querySelector('dialog[open]')&&e.dataTransfer.files.length)take([...e.dataTransfer.files])
})
async function renderPNG(photos,palette){
  const canvas=newCanvas(1440,1800)
  try{
    paintBoard(twoD(canvas),photos,palette)
    const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(!image)throw Error('画像を作成できませんでした。もう一度お試しください。')
    return image
  }finally{canvas.width=canvas.height=1}
}
function prepareShare(image,post){
  if(!window.File||!navigator.share||!navigator.canShare)return null
  try{
    const files=[new File([image],'iroiro-2026.png',{type:'image/png'})]
    for(const payload of [{files,text:post},{files}]){
      try{if(navigator.canShare(payload))return payload}catch{}
    }
  }catch{}
  return null
}
function showShareOptions(){
  $('native').hidden=!nativePayload
  $('intent').hidden=!!nativePayload
  $('manual').hidden=!nativePayload
  $('save-guide').textContent=nativePayload?
    (nativePayload.text?'「Xでシェア」からXを選んでください。画像は長押しでも保存できます。':'投稿文をコピーしてから、共有先にXを選んで貼り付けてください。'):
    '先に画像を保存して、Xの投稿画面で添付してください。投稿文は自動で入ります。'
}
function resetResult(){
  clearTimeout(copyTimer)
  $('copy-label').textContent='コピー'
  $('finished').removeAttribute('src')
  for(const key of ['intent','manual','download'])$(key).removeAttribute('href')
  $('post-text').textContent=''
  if(outputUrl)URL.revokeObjectURL(outputUrl)
  outputUrl=null
  nativePayload=null
}
function showResult(image,palette){
  resetResult()
  const post=postFor(palette)
  $('post-text').textContent=post
  $('intent').href=$('manual').href=intentFor(post)
  outputUrl=URL.createObjectURL(image)
  $('download').href=$('finished').src=outputUrl
  nativePayload=prepareShare(image,post)
  showShareOptions()
}
onClick('native',async()=>{
  const payload=nativePayload
  if(!payload)return
  try{await navigator.share(payload)}
  catch(e){
    if(e.name==='AbortError'||nativePayload!==payload)return
    nativePayload=null
    showShareOptions()
    say('画像を保存し、Xの投稿画面で添付してください。')
  }
})
onClick('copy',async()=>{
  const post=$('post-text')
  try{
    await navigator.clipboard.writeText(post.textContent)
    $('copy-label').textContent='コピーしました'
    clearTimeout(copyTimer)
    copyTimer=setTimeout(()=>{$('copy-label').textContent='コピー'},2500)
  }catch{
    const range=document.createRange()
    range.selectNodeContents(post)
    const selection=window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    say('投稿文を選択しました。端末のコピー機能を使ってください。')
  }
})
onClick('again',()=>{
  resetResult()
  for(const dot of $('collected').children)dot.removeAttribute('style')
  view('home')
  $('choose').focus({preventScroll:true})
})
