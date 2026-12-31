// Stay local: the page does not remember the device or ask any provider about it.
const catalog={
  koepick:{
    icon:'koepick.png', name:'こえぴっく', url:'https://koepick.com/',
    text:'縦にスワイプして、好きな声を探そう。音声作品を登録なしで無料試聴。',
    link:'声を聴いてみる'
  },
  nyan:{
    icon:'nyanvoice.webp', name:'にゃんボイス', url:'https://nyanvoice.com/',
    text:'買った音声作品をひとつのアプリに。好きな声優やタグで探して再生。',
    link:'アプリを見る'
  },
  wari:{
    icon:'waripair.webp', name:'わりペア', url:'https://apps.apple.com/jp/app/id6757074358',
    text:'食材は半分こ、おやつは自分持ち。品物ごとに分けられる、ふたりの割り勘アプリ。',
    link:'App Storeで見る'
  }
}
export function rotation(device,seed=Math.random()){
  const ua=device.userAgent||''
  const model=device.platform||''
  if(/android/i.test(ua))return ['koepick']
  if(/iPad/i.test(ua+' '+model)||(/Macintosh|MacIntel/.test(ua+' '+model)&&device.maxTouchPoints>1))return ['nyan']
  if(/iPhone|iPod/i.test(ua+' '+model))return seed<.5 ? ['nyan','wari','koepick']:['wari','nyan','koepick']
  return ['koepick']
}
export function pickSpotlight(device){
  const order=rotation(device)
  let n=0
  return ()=>catalog[order[n++%order.length]]
}

export const WAIT_MS=10000
// Render time and the countdown run concurrently. A delayed tick never adds
// a second full countdown. Cancel resolves the promise so photos can be released.
export function startClock(tick,now=()=>performance.now(),later=setTimeout,stop=clearTimeout){
  const end=now()+WAIT_MS
  let timer,done,settled=false
  const elapsed=new Promise(resolve=>{done=resolve})
  function update(){
    if(settled)return
    const left=Math.max(0,end-now())
    const seconds=Math.ceil(left/1000)
    tick(seconds)
    if(!left){
      settled=true
      done()
      return
    }
    timer=later(update,Math.max(1,Math.ceil(left-(seconds-1)*1000)))
  }
  update()
  return {elapsed,cancel(){
    if(settled)return
    settled=true
    stop(timer)
    done()
  }}
}
