// No network calls, no real browser data. Run "node tools/check.mjs" from the project.
import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const tests=readdirSync(new URL('../tests/',import.meta.url)).filter(n=>n.endsWith('.mjs')&&n!=='housed.mjs').sort()
let failed=0
for(const file of tests){
  const proc=spawnSync(process.execPath,['tests/'+file],{cwd:root,encoding:'utf8',timeout:240000})
  if(proc.status!==0){
    console.error('FAIL',file,proc.error||'',proc.stdout,proc.stderr)
    failed++
  }else console.log('PASS',file)
}
console.log(tests.length-failed,'/',tests.length,'passed')
if(failed)process.exitCode=1
