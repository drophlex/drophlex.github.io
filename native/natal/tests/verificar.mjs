import {planets,tuning} from './orbital.mjs'
import assert from 'node:assert/strict'
assert.throws(()=>tuning(0))
for(const [i,p] of planets.entries()){
 for(const key of ['jpl','original']){
  const v=p[key]
  assert(v.hz>=130&&v.hz<260&&Math.abs(v.cents)<=50)
  assert(Math.abs(v.temperedHz*2**(v.cents/1200)-v.hz)<1e-8)
 }
 assert(Math.abs(p.original.hz-[141.27,221.23,136.10,144.72,183.58,147.85,207.36,211.43][i])<.006)
}
for(const k of ['jpl','original'])console.log(k,Math.abs(planets[5][k].hz-planets[3][k].hz))
