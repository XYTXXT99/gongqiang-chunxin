// Reconstruct 0.22's larger court for fixed historical fixtures only.
// The playable game and the new campaign tests always use startSelection from game/.
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const {drawCandidates,advance,gateChoice,halls,ranks,results}=await import('../game/selection.js?v='+build)
const {linkEntrants}=await import('../game/kin.js?v='+build)
export {advance,gateChoice,halls,ranks,results}
export function startSelection(c,again=false){
  const s={version:1,...drawCandidates(c,again)}
  linkEntrants(c,s)
  return s
}
