const {test}=require('node:test')
const assert=require('node:assert/strict')
const {frameMonitor}=require('./app/player')

test('detecta avance sin fotogramas y conserva el último punto visible',()=>{
  const monitor=frameMonitor()
  monitor.sample(1,30)
  monitor.sample(15,31)
  for(let t=32;t<43;t++)assert.equal(monitor.sample(15,t),undefined)
  assert.equal(monitor.sample(15,43),31)
  assert.equal(monitor.sample(16,44),undefined)
})

test('ignora contadores inactivos, reinicios, saltos y pausas',()=>{
  for(const value of [0,1,undefined,NaN]){
    const monitor=frameMonitor()
    for(let t=0;t<60;t++)assert.equal(monitor.sample(value,t),undefined)
  }
  const monitor=frameMonitor()
  for(const t of [50,10]){
    monitor.sample(1,25)
    monitor.sample(2,26)
    assert.equal(monitor.sample(2,t),undefined)
    for(let i=0;i<50;i++)assert.equal(monitor.sample(2,t+i),undefined)
    monitor.reset()
  }
  monitor.sample(1,1)
  monitor.sample(2,2)
  for(let i=0;i<100;i++)assert.equal(monitor.sample(2,2),undefined)
  monitor.reset()
  for(let t=3;t<60;t++)assert.equal(monitor.sample(2,t),undefined)
})

test('solo atraviesa huecos breves con suficiente vídeo a continuación',()=>{
  const {nextBuffered}=require('./app/player')
  const ranges=(...pairs)=>({length:pairs.length,start:i=>pairs[i][0],end:i=>pairs[i][1]})
  assert.equal(nextBuffered(ranges([0,10],[10.2,15]),10),10.2+.02)
  for(const r of [ranges(),ranges([0,13]),ranges([10.5,17]),ranges([10.1,10.4])])
    assert.equal(nextBuffered(r,10),null)
})
