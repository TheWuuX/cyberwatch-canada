// Run with Node 24 using node --test tests/disclosures.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeReports} from '../app/api/disclosures.ts';
const now=new Date('2026-12-31T08:00:00Z');
test('mix database timestamps, calendar dates and unknown dates',()=>{
  const rows=mergeReports([{id:'old',publishedAt:null},{id:'middle',publishedAt:new Date('2026-12-17')}],'en',true,now);
  assert.deepEqual(rows.slice(0,3).map(r=>r.id),['sault-vch-202612','middle','cgmh-202611']);
  assert.equal(rows.at(-1).id,'old');
});
test('deduplicate source URLs and keep event and discovery separate',()=>{
  const rows=mergeReports([],'en',true,now);
  const translated=mergeReports(rows.map(r=>({...r,url:r.url+'?ref=copy'})),'fr',true,now);
  assert.equal(translated.length,rows.length);
  assert.equal(translated.find(r=>r.id==='ndmh-202609').incidentDate,null);
  assert.equal(translated[0].detectedAt,'2026-12-21');
  assert.equal(translated[0].incidentDate,'2026-12-20');
  assert.equal(translated[0].reportedAt,'2026-12-22');
  assert.ok(translated.every(r=>r.latitude==null && r.longitude==null));
});
test('older reports stay in the archive',()=>{
  const later=new Date('2027-07-01');
  assert.ok(mergeReports([],'en',false,later).some(r=>r.id==='ndmh-202609'));
  assert.ok(!mergeReports([],'en',true,later).some(r=>r.id==='ndmh-202609'));
});
