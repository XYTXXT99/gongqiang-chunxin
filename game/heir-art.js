// Each column follows one inherited face. A birthday changes only the row.
export function heirPortrait(k,turn,cls=''){
  const years=Math.floor((turn-k.born)/36)
  const stage=years<2?0:years<7?1:years<14?2:3
  const face=Number.isInteger(k.face)&&k.face>=0&&k.face<4?k.face:0
  const src='game/art/heirs-'+(k.boy?'boys':'girls')+'.webp'
  const extra=cls&&/^[a-zA-Z0-9 _-]+$/.test(cls)?' '+cls:''
  const position=face*100/3+'% '+stage*100/3+'%'
  return '<span class="heirArt'+extra+'" aria-hidden="true" style="background-image:url('+src+');background-size:400% 400%;background-repeat:no-repeat;background-position:'+position+'"></span>'
}
