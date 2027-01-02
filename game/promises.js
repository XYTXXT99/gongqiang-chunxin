// A pre-0.18 save only knows the last person who kept a promise.
// The most recent entry stays mirrored there for in-flight encounters.
export function faithOf(past,j){
  if(!past||!Number.isInteger(j)||j<0)return 0
  return past.friend===j?past.faith:(past.debts?.find(a=>a[0]===j)?.[1]??0)
}
