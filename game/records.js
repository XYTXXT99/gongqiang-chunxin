export function record(d,text,kind=0){
  const entry={turn:d.turn,text:text.slice(0,600),kind}
  d.log.unshift(entry)
  if(d.log.length>400)d.log.length=400
  if(kind===6){
    d.important.unshift({...entry})
    if(d.important.length>100)d.important.length=100
  }
}
