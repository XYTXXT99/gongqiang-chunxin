import {housed} from './housed.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir = '../game/',
  build = JSON.parse(fs.readFileSync(new URL('../version.json', import.meta.url))).build
const mod = (n) => import(dir + n + '.js?v=' + build)
const {canPlot}=await mod('inquest')
const { allocate, fresh } = await mod('character')
const { fineOf, pregnancyChance, traitsOf, positives, hiddenTraits, assignConsortTraits } =
  await mod('traits')
const { advance, startSelection } = await mod('selection')
const { act, calendar, sceneDate, begin, household, restoreGame, HOME, giftPrice, teaPrice } =
  await mod('life')
const { payScale,awaiting }=await mod('rank')
const { condition, canRise } = await mod('lantern')
const { places } = await mod('outings')
const { encounters } = await mod('exchanges')
const {question:visitQuestion,visitCost}=await mod('visit-tales')
const { renderChamber } = await mod('chamber')
// Seed test fixtures only. Never import this runner from the game.
let seed = 6578
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const roll = (n) => Math.floor(Math.random() * n)
const choose = (xs) => xs[roll(xs.length)]
const newGame = (king) => {
  for (let i = 0; i < 100; i++) {
    const c = fresh()
    allocate(c)
    c.stage = 'done'
    c.selection = startSelection(c)
    c.selection.king.id = king
    c.selection.gate = null
    for (const n of [1, 1, 1, 1, 1]) c.selection = advance(c, n)
    if (c.selection.step !== 5) continue
    c.life = begin(c)
    housed(c)
    return c
  }
  throw Error('未能生成游戏')
}
let steps = 0,
  checks = 0,
  turns = 0,
  night = {},
  events = {},
  spots = new Set(),
  population = [],
  visits = {},
  collisions = [],
  reloads = 0
const bump = (obj, key) => (obj[key] = (obj[key] || 0) + 1)
// Long campaigns: real actions, date/energy limits, round trips through the save format.
function run(king, length) {
  let c = newGame(king)
  let h = household(c),
    me = h.me,
    others = h.rows.filter((r) => r.i !== me)
  population.push(h.rows.length)
  const p = () => c.life.people[me]
  const go = (a, n) => {
    const ap = c.life.ap,
      prev = c.life.turn,
      silver = p().silver,
      old = c.life
    act(c, a, n)
    steps++
    const d = c.life
    if (a === 'rise') {
      if (d.people.length !== h.rows.length) {
        h = household(c)
        others = h.rows.filter(r => r.i !== me)
      }
      assert.equal(d.turn, prev + 1)
      assert.equal(d.ap, 5)
      assert.equal(d.at, HOME)
      const prior=old.people[me],post=prior.office+1
      // A quarterly acting allowance survives a rank change on the same
      // morning. Each upper grade is reviewed before the one below it; her
      // quarterly credit is then reset if she is asked to vacate her old seat.
      const reassigned=post>=7&&post<=8&&old.people.some(q=>q.office===post&&!q.dead)&&
        d.writs.some(w=>w.i===me&&w.from===prior.office&&w.to===prior.office-1&&w.text.includes('经复议'))
      const earned=(d.turn+6)%9===0&&post>=6&&post<=8&&prior.ready>=0&&
        d.turn-prior.ready>=3&&prior.hold<=d.turn&&prior.banUntil<=d.turn&&
        (p().serviceBook.acting>prior.serviceBook.acting||
          p().office===prior.office&&p().serviceBook.acting===999||reassigned||
          post===8&&p().office===post&&old.people.some(q=>q.office===post&&!q.dead)||
          p().office===post&&d.writs.some(w=>w.i===me&&w.text.includes('久任协理')))
      assert.equal(
        p().silver - silver,
        (d.turn % 3 === 0 ? payScale[prior.office] : 0)+(earned?post:0),
      )
      assert.equal(d.years.length, Math.min(100, Math.floor((d.turn + 6) / 36)))
      if (d.turn % 3 === 0) assert(d.people.every((v) => v.visitsMonth === 0))
    } else {
      assert.equal(d.turn, prev)
      assert.equal(
        d.ap,
        a === 'next' ? 0 : ap - (['do', 'observe', 'explore', 'knock'].includes(a) ? 1 : 0),
      )
    }
    const m = d.schemeMonth
    assert(m.major <= m.majorCap && m.majorCap <= 2 && m.minor <= m.minorCap && m.minorCap <= 4)
    assert(d.people.every(r => r.affection >= -100 && r.affection <= 1000))
    assert.equal(d.people.filter(r => r.milestone === 3).length, d.beloved === -1 ? 0 : 1)
    if (d.night) {
      assert.equal(d.ap, 0)
      assert.equal(sceneDate(d).phase, '亥时')
    }
    if (d.event || d.story) assert.equal(sceneDate(d).phase, calendar(d.turn, d.ap + 1).phase)
    if (d.ap === 0) assert(d.trip || d.night || d.story || d.event || d.affair || d.royal || d.nursery || p().dead)
    if (d.turn < 3 || steps % 19 === 0) {
      const json = JSON.stringify(c)
      const restored = restoreGame(JSON.parse(json))
      reloads++
      assert.deepEqual(JSON.parse(JSON.stringify(restored)), JSON.parse(json))
      c = restored
      const view = renderChamber(c)
      assert(!/undefined|NaN|null|\{她\}/.test(view.html), view.html)
      checks++
    }
    if (d.at >= 0 && !d.trip && !d.night && p().at !== d.at && collisions.length < 3)
      collisions.push([a, old.at, d.at, p().at])
  }
  for (let t = 0; t < length; t++) {
    const month = ((2 + Math.floor(t / 3)) % 12) + 1
    assert.equal(calendar(t).month, month)
    assert.equal(calendar(t).years, Math.floor((t + 6) / 36))
    housed(c)
    if (t % 14 === 0 && !c.life.royal && !c.life.nursery && !awaiting(c.life)) go('next')
    while (!c.life.night) {
      housed(c)
      const d = c.life,
        s = p()
      if (awaiting(d)&&!s.dead) {
        bump(events, 'edict')
        if (d.writs[0].kind==='ask') go('queenReply',0)
        else go('rankAccept')
        continue
      }
      if (d.nursery) {
        if (d.nursery.page === 'story') {
          bump(events, 'childhood')
          go('heirAnswer', 0)
        } else go('heirBack')
        continue
      }
      if (d.royal) {
        if (d.royal.answer < 0) {
          bump(events, d.royal.kind)
          go('royalReply', 0)
        } else go('royalClose')
        continue
      }
      if (d.affair) {
        bump(events, d.affair.stage)
        if (d.affair.stage === 'plead') go('schemePlead', 0)
        else if (d.affair.stage === 'defend') go('schemeDefend', 0)
        else go('schemeFinish')
        continue
      }
      if (s.dead) {
        assert.match(renderChamber(c).html, /旧档/)
        return
      }
      if (d.story) {
        bump(events, 'story')
        go('story', roll(places[d.at].events[d.story.id].options.length))
        continue
      }
      if (d.event) {
        bump(events, encounters[d.event.id].when)
        go('resolve', roll(3))
        continue
      }
      if (d.trip) {
        const { phase, peer } = d.trip
        bump(visits, phase)
        if (phase === 'gate') go('knock')
        else if (phase === 'met') {
          // The live visit UI offers a story or ordinary conversation, never both.
          const q=visitQuestion(household(c),d,peer)
          if(q&&roll(3)===0){
            const options=q.options.map((o,k)=>s.silver>=visitCost(o)?k:-1).filter(k=>k>=0)
            if(options.length){bump(events,q.final?'visitFinal':q.echo?'visitFollowup':'visitStory');go('storyVisit',choose(options));continue}
          }
          let k = roll(7)
          if (
            (k === 4 && d.links[me][peer] >= 0) ||
            (k === 5 && s.silver < teaPrice({...h.rows[me],level:s.office})) ||
            (k === 6 && !canPlot(d,me,'minor')) ||
            (k === 1 && s.silver < giftPrice({...h.rows[me],level:s.office}))
          )
            k = 2
          go('talk', k)
        } else go('dismiss')
        continue
      }
      // Returning to the desk may surface an unread palace report; read it
      // before selecting the next action, as the real UI requires.
      if (d.at !== HOME) {go('go', HOME);continue}
      const candidate = choose(others.filter((r) => !s.seen.includes(r.i) && !d.people[r.i].dead && d.people[r.i].banUntil <= t))
      const choice = roll(100)
      if (s.banUntil > t) go('do', 4)
      else if (d.ap === 5 && choice < 9) {
        go('go', 14)
        go('observe')
      } else if (choice < 30 && s.energy >= 8 && candidate)
        go('call', { invite: roll(2) === 1, peer: candidate.i })
      else if (choice < 64 && s.energy >= 6) {
        const at = roll(places.length)
        spots.add(at)
        const pos = places[at].actions
          .map((act, i) => (s.silver + (act.effect.silver ?? 0) >= 0 ? i : -1))
          .filter((i) => i >= 0)
        go('go', at)
        go('explore', choose(pos))
      } else go('do', s.energy >= 16 ? roll(4) : s.doctor ? 4 : choose([4, 5]))
    }
    if(c.life.night.stage==='intercept'){
      bump(night,'intercept')
      go('intercept',roll(2))
    }
    const d = c.life
    for (let i = 0; i < d.people.length; i++) {
      const state = d.people[i],
        v = fineOf(h.rows[i].p, state.gains)
      assert(v.every((x) => x >= 0 && x <= 999))
      assert(state.energy >= 0 && state.energy <= 100)
      assert(state.silver >= 0)
      assert.equal(d.links[i][i], 0)
      for (let j = 0; j < d.people.length; j++)
        assert(d.links[i][j] === d.links[j][i] && Math.abs(d.links[i][j]) <= 100)
      assert(traitsOf(h.rows[i].p).length <= 6)
    }
    bump(night, d.night.stage)
    if (d.night.rival >= 0) bump(night, d.night.target === d.night.rival ? 'win' : 'loss')
    if (d.night.stage === 'welcome') {
      const visitsBefore = p().visits,
        prior = condition(d, p())
      go('welcome', roll(3))
      go('talkNight', roll(3))
      go('showArt', roll(5))
      assert.equal(p().visits - visitsBefore, prior.pregnant ? 0 : 1)
      if (!canRise(h, c.life)) {
        bump(night, 'pulse')
        go('pulse')
        assert(p().confirmed === t)
      }
    }
    go('rise')
    turns++
  }
}
for (let i = 0; i < 6; i++) run(i, i === 1 ? 720 : 72)
assert.deepEqual(collisions, [])
assert.equal(spots.size, places.length)
console.log(
  JSON.stringify({
    population,
    turns,
    steps,
    checks,
    reloads,
    events,
    spots: spots.size,
    visits,
    night,
    collisions,
  }),
)

// Specific regressions: canceling an invitation, cumulative regard, pregnancy and fifth action.
seed = 999
const c = newGame(0),
  h = household(c),
  me = h.me,
  j = me === 0 ? 1 : 0,
  p = () => c.life.people[me],
  other = () => c.life.people[j]
other().at = 3
act(c, 'go', 13)
c.life.news = '仍在梧桐院'
for (let invite of [false, true]) {
  const data = structuredClone(c.life)
  act(c, 'call', { invite, peer: j })
  act(c, 'dismiss')
  assert.deepEqual(c.life, data)
}
act(c, 'call', { invite: true, peer: j })
act(c, 'knock')
assert.equal(c.life.trip.phase, 'out')
assert.equal(c.life.ap, 4)
assert.equal(p().energy, 87)
const afterKnock = other().at
act(c, 'dismiss')
assert.equal(other().at, afterKnock)
other().at = 14
const legacy = restoreGame(c)
assert.equal(legacy.life.people[j].at, 15)
act(c, 'go', 7)
const regard = household(c).rows[me].regard
c.life.story = { id: 0 }
act(c, 'story', 0)
assert.equal(household(c).rows[me].regard, regard + 1)
for (let i = 0; i < 115; i++) {
  c.life.story = { id: 0 }
  act(c, 'story', 0)
}
assert.equal(household(c).rows[me].regard, 100)
for (let i = 0; i < 115; i++) {
  c.life.story = { id: 0 }
  act(c, 'story', 1)
}
assert.equal(household(c).rows[me].regard, 0)
assert.equal(household(restoreGame(c)).rows[me].regard, 0)
for (let i = 0; i < 2000; i++) {
  const tc = { job: 0, rank: 4, ...assignConsortTraits({ job: 0, rank: 4 }) }
  assert(!traitsOf(tc).some((t) => t.pending))
  assert(traitsOf(tc).length <= 6)
}
const check = { job: 0, rank: 3, traits: [14, 17, 31], hidden: ['homesick'], stats: [5] }
assert.equal(traitsOf(check).filter((t) => t.pending).length, 2)
assert.equal(positives.filter((t) => t.pending).length, 1)
assert.equal(hiddenTraits.filter((t) => t.pending).length, 2)
assert.equal(pregnancyChance({ ...check, pregnant: true }, { stats: [5] }, 3), 0)
assert(pregnancyChance({ ...check, hidden: ['subfertility'] }, { stats: [8] }, 3) < 0.05)
assert(pregnancyChance(check, { stats: [4] }, 2) > pregnancyChance(check, { stats: [4] }, 1))
assert(pregnancyChance(check, { stats: [4] }, 1) < pregnancyChance(check, { stats: [8] }, 1))
assert(
  pregnancyChance(check, { stats: [4] }, 1) <
    pregnancyChance({ ...check, stats: [7] }, { stats: [4] }, 1),
)
assert.deepEqual(condition({ turn: 26 }, { confirmed: 0 }), { pregnant: true })
assert.deepEqual(condition({ turn: 27 }, { confirmed: 0 }), { postpartum: true })
assert.deepEqual(condition({ turn: 30 }, { confirmed: 0 }), {})
console.log(
  'PASS canceled calls preserve both parties, unsuccessful cost, 14→15 migration, 0..100 regard, 2k trait rolls, legacy dormant traits, fertility & recovery',
)
for (const fifth of [false, true]) {
  let seen = false
  for (let i = 0; i < 75 && !seen; i++) {
    const test = newGame(0)
    test.life.ap = fifth ? 1 : 5
    act(test, 'do', 2)
    if (!test.life.event) continue
    assert.match(test.life.news, /才学/)
    const back = restoreGame(test)
    const visitor = back.life.event.peer
    act(back, 'resolve', 0)
    assert.equal(restoreGame(back).life.people[visitor].at, HOME)
    assert.match(back.life.news, /情谊/)
    if (fifth) {
      assert(back.life.night)
      assert.match(back.life.news, /才学/)
    }
    if (!fifth) {
      act(back, 'call', { invite: false, peer: visitor })
      act(back, 'knock')
      assert.notEqual(back.life.trip.phase, 'out')
    }
    seen = true
  }
  assert(seen)
}
console.log('PASS day and fifth-action door continuity through saves')

for (const invite of [true, false]) {
  const base = newGame(0)
  const peer = household(base).rows.find((r) => r.i !== household(base).me).i
  let done = false
  for (let i = 0; i < 50 && !done; i++) {
    const data = restoreGame(base)
    act(data, 'call', { invite, peer })
    act(data, 'knock')
    if (data.life.trip.phase !== 'met') continue
    const restored = restoreGame(data)
    act(restored, 'dismiss')
    assert.match(restored.life.log[0].text, invite ? /送客/ : /告辞/)
    assert.equal(restored.life.people[peer].at, HOME)
    assert.equal(restored.life.ap, 4)
    done = true
  }
  assert(done)
}
console.log('PASS reciprocal visits, guest departure and host/visitor narratives')
