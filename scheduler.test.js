const test = require('node:test');
const assert = require('node:assert/strict');
const {rank, calendar, clock, slots} = require('./docs/scheduler.js');
const member = (indices,required=false) => ({
  required, free:Array.from({length:slots},(_,i)=>indices.includes(i))
});

test('different people cannot cover alternating half hours',()=>{
  assert.deepEqual(rank([member([0]), member([1])],60),[]);
});
test('required attendee can veto a majority slot',()=>{
  const hits=rank([member([2],true),member([1]),member([1])],30);
  assert.deepEqual(hits.map(o=>o.start),[2]);
  assert.equal(hits[0].missing.length,2);
});
test('order by attendance, then time',()=>{
  const hits=rank([member([1,2,3]),member([2])],30);
  assert.deepEqual(hits.map(o=>o.start),[2,1,3]);
});
test('last valid window ends at 21:00',()=>{
  const [o]=rank([member([22,23])],60);
  assert.equal(clock(o.end),'21:00');
});
test('invalid duration',()=>{
  for (const minutes of [0,45,750]) assert.throws(()=>rank([],minutes),RangeError);
});
test('no members',()=>assert.deepEqual(rank([],60),[]));
test('ICS is UTC even across the end of February',()=>{
  const file=calendar('2028-02-29',{start:1,end:3},new Date(0));
  assert.match(file,/DTSTART:20280229T013000Z\r\nDTEND:20280229T023000Z/);
  assert.ok(file.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!file.includes('ATTENDEE'));
});
test('cross-check all availability pairs in a four-slot day',()=>{
  const bits = mask => [0,1,2,3].filter(i=>mask & (1<<i));
  for(let a=0;a<16;a++) for(let b=0;b<16;b++) for(let length=1;length<=4;length++) {
    const actual=rank([member(bits(a),true),member(bits(b),true)],length*30);
    const oracle=[];
    for(let i=0;i<=4-length;i++) {
      const window=((1<<length)-1)<<i;
      if((a&b&window)===window) oracle.push(i);
    }
    assert.deepEqual(actual.map(o=>o.start),oracle);
  }
});
