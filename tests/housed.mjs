// Move fixtures past the no-cost arrival and morning audience only.
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const {act}=await import('../game/life.js?v='+build)
const {festivalStage}=await import('../game/festival.js?v='+build)
const {staffStage}=await import('../game/retinue.js?v='+build)

export function housed(c){
  for(let i=0;i<5;i++){
    const stage=staffStage(c.life)
    if(stage==='pick')act(c,'retinuePick',0)
    else if(stage==='cold')act(c,'retinueAnswer',0)
    else if(stage==='news')act(c,'retinueHear')
    else if(festivalStage(c.life)==='invite')act(c,'feastSkip')
    else break
  }
  return c
}
