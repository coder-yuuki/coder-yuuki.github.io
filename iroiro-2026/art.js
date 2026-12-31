// Reuse the same letterforms in the page header, exported PNG, and link preview.
export const glyphs = [
  'M1 16h12v39H1ZM7 0a6.6 6.6 0 1 1 0 13.2A6.6 6.6 0 1 1 7 0Z M20 16h12v6c3-5.6 7-7 13-7v12.1C36 26 32 30 32 38v17H20Z M68 15a20.7 20.5 0 1 1 0 41 20.7 20.5 0 1 1 0-41Z M68 25.6a8.8 9.9 0 1 0 0 19.8 8.8 9.9 0 1 0 0-19.8Z',
  'M195 41.5a7.2 7.2 0 1 1 0 14.4 7.2 7.2 0 1 1 0-14.4Z'
]
export const mark = [[glyphs[0],0],[glyphs[0],93],[glyphs[1],0]]
export const ink='#102f21'
export const demoColors=['#f9b8cc','#4fcbd5','#f78043','#112e56','#ffef98']
export function photoAt(ctx,photo,x,y,size){
  const {bmp}=photo
  const side=Math.min(bmp.width,bmp.height)
  ctx.drawImage(bmp,(bmp.width-side)/2,(bmp.height-side)/2,side,side,x,y,size,size)
}
export function logo(ctx,x,y,w) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(w/204,w/204)
  ctx.fillStyle=ink
  for(const [path,dx] of mark){
    ctx.save()
    ctx.translate(dx,0)
    ctx.fill(new Path2D(path),'evenodd')
    ctx.restore()
  }
  ctx.restore()
}
function dots(ctx,colors,x,y,r){
  colors.forEach((color,i)=>{
    ctx.beginPath()
    ctx.arc(x+i*2.55*r,y,r,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
  })
}
function centerTextColor(hex) {
  const [r,g,b] = hex.slice(1).match(/../g).map(v=>{
    const f=parseInt(v,16)/255
    return f<=.04045 ? f/12.92 : ((f+.055)/1.055)**2.4
  })
  return r*.2126+g*.7152+b*.0722 > .2 ? '#101910' : '#fff'
}
const yearFont = 'Georgia, "Times New Roman", serif'
const jpFont = '"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif'
export const displayPalette=colors=>[0,1,4,2,3].map(i=>colors[i])
export function paintBoard(ctx,photos,palette){
  ctx.imageSmoothingQuality='high'
  ctx.fillStyle='#fcfbf7'
  ctx.fillRect(0,0,1440,1800)
  logo(ctx,61,53,529)
  dots(ctx,palette,655,165,24)
  ctx.fillStyle=ink
  ctx.textAlign='right'
  ctx.font='italic 102px '+yearFont
  ctx.fillText('2026',1370,181)
  ctx.textAlign='left'
  ctx.font='500 50px '+jpFont
  ctx.fillText('わたしの一年、五つの色。',64,292)
  for(let i=0;i<9;i++){
    const x=i%3*480, y=360+Math.floor(i/3)*480
    ctx.fillStyle=i%2?'#fff':palette[i/2]
    ctx.fillRect(x,y,480,480)
    if(i%2)photoAt(ctx,photos[(i-1)/2],x,y,480)
  }
  ctx.fillStyle=centerTextColor(palette[2])
  ctx.textAlign='center'
  ctx.font='italic 120px '+yearFont
  ctx.fillText('2026',716,1118)
}
