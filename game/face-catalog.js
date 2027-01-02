// IDs are append-only. Existing portrait numbers and saved character identities never move.
export const baseFaces=Object.freeze({consorts:100,maids:30,emperors:20,dowagers:20,guards:30,eunuchs:30,physicians:1})
export const faceCounts=Object.freeze({"consorts":135,"maids":85,"emperors":55,"dowagers":49,"guards":67,"eunuchs":61,"physicians":17})
export const isNewFace=(group,n)=>n>baseFaces[group] && n<=faceCounts[group]
export const faceIds=group=>Array.from({length:faceCounts[group]},(_,i)=>i+1)
