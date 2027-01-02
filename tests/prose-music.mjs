import assert from 'node:assert/strict'
import {plainProse} from '../game/prose.js'
import {createMusic,sceneMusic,tracks} from '../game/music.js'
import {existsSync,readFileSync} from 'node:fs'
assert.equal(plainProse('还有一处关节，须等回文。'),'还有一个地方没查清楚，得等回信。')
assert.equal(plainProse('两名小吏下阶时还在争执，说要等当夜巡卒补一份画押的供词。'),'两名小吏边走边争，说还得等那晚巡夜的侍卫补份供词，再签字确认。')
assert.equal(plainProse('威望 +8，银两 −6，行动 1。'),'威望 +8，银两 −6，行动 1。')
assert.equal(sceneMusic(null),'day')
assert.equal(sceneMusic({night:{stage:'talk'}}),'night')
assert.equal(sceneMusic({night:{},affair:{}}),'intrigue')
assert.equal(sceneMusic({festival:{stage:'offer'}}),'feast')
assert.equal(sceneMusic({royal:{kind:'vow'}}),'reflection')
assert.equal(sceneMusic({scheme:{page:2}}),'day')
for(const file of Object.values(tracks))assert.ok(existsSync(new URL('../game/music/'+file+'.mp3',import.meta.url)))
for(const face of [127,134]){
  const src=readFileSync(new URL('../assets/portraits/consorts/'+face+'.png',import.meta.url))
  assert.equal(src.readUInt32BE(16),384);assert.equal(src.readUInt32BE(20),384);assert.equal(src[25],6)
}
class Gain {
  constructor(){this.gain={value:0,setTargetAtTime(v){this.value=v},cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v}}}
  connect(){} disconnect(){}
}
const sources=[]
class Context {
  constructor(){this.state='suspended';this.destination={};this.currentTime=0}
  async resume(){this.state='running'}
  async suspend(){this.state='suspended'}
  createGain(){return new Gain()}
  createBufferSource(){const s={connect(){},disconnect(){},start(){this.started=true},stop(){this.stopped=true}};sources.push(s);return s}
  async decodeAudioData(){return {}}
}
const prefs=new Map()
let requests=0,isHidden=false
const music=createMusic({Context,fetchAudio:async()=>{requests++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}},prefGet:key=>prefs.get(key)??null,prefSet:(key,v)=>prefs.set(key,v),hidden:()=>isHidden})
const tick=()=>new Promise(r=>setTimeout(r,0))
assert.equal(requests,0)
await music.unlock();assert.equal(music.state().active,'day');assert.equal(sources.length,1);assert.equal(sources[0].loop,true)
music.scene('night');await tick();assert.equal(music.state().active,'night');assert.equal(sources[0].stopped,true)
music.scene('intrigue');await tick();assert.equal(music.state().active,'intrigue')
await music.unlock();assert.equal(sources.length,3)
music.setVolume(500);assert.equal(music.state().volume,100)
music.setVolume(25);assert.equal(prefs.get('volume'),25)
music.toggle();assert.equal(prefs.get('enabled'),0)
music.scene('day');await tick();assert.equal(sources.length,3)
music.toggle();await tick();assert.equal(music.state().active,'day');assert.equal(requests,3)
isHidden=true;music.visibility();await tick()
isHidden=false;music.visibility();await tick();assert.equal(music.state().active,'day')
console.log('PASS plain-language sample, unchanged numbers, five local soundtracks, redraw dimensions, gesture gating, crossfade, mute, volume, background resume and decoded buffer reuse')
