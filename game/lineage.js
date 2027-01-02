// A birth order survives ward transfers, duplicate pet names and older saves.
export function title(d,k){
  const n=1+d.children.slice(0,d.children.indexOf(k)).filter(x=>x.boy===k.boy).length
  const digits='零一二三四五六七八九'
  const ord=n===1?'大':n<10?digits[n]:n<100?(n<20?'':digits[Math.floor(n/10)])+'十'+(n%10?digits[n%10]:''):n
  return ord+(k.boy?'皇子':'公主')
}
export function namedChild(d,k){
  if(!k.name)return title(d,k)
  return d.children.some(x=>x!==k&&x.name===k.name)?title(d,k)+k.name:k.name
}
