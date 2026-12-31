const SITE='https://coder-yuuki.github.io/iroiro-2026/'
export const TAG='#2026年を画像4枚のカラーで振り返る'

// Match each colored tile to a heart, keeping the order on the finished image.
export function heart(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
  const high=Math.max(r,g,b),low=Math.min(r,g,b)
  const d=high-low,light=(high+low)/2
  if(high<.18)return '🖤'
  if(d<.085||light>.95)return light<.26?'🖤':light>.72?'🤍':'🩶'
  const h=((high===r?(g-b)/d:high===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360
  if(h>=319||h<13)return light>.64||h>=319&&h<342?'🩷':'❤️'
  if(h<45&&light<.39)return '🤎'
  if(h<41)return '🧡'
  if(h<69)return '💛'
  if(h<166)return '💚'
  if(h<208&&light>.41||h<225&&light>.73)return '🩵'
  if(h<253)return '💙'
  return '💜'
}
export function postFor(palette){
  return ['2026年の4枚を、5色にしてみた。',palette.map(heart).join(''),'',TAG,SITE].join('\n')
}
export function intentFor(post){
  return 'https://twitter.com/intent/tweet?text='+encodeURIComponent(post)
}
