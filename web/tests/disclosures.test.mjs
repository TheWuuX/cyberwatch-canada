// Run with Node 24 using node --test tests/disclosures.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeReports,businessReports} from '../app/api/disclosures.ts';
const now=new Date('2026-12-31T08:00:00Z');
test('mix database timestamps, calendar dates and unknown dates',()=>{
  const rows=mergeReports([{id:'old',publishedAt:null},{id:'middle',publishedAt:new Date('2026-12-17')}],'en',true,now);
  assert.deepEqual(rows.filter(r=>!r.business).slice(0,3).map(r=>r.id),['sault-vch-202612','middle','cgmh-202611']);
  assert.equal(rows.at(-1).id,'old');
});
test('deduplicate source URLs and keep event and discovery separate',()=>{
  const rows=mergeReports([],'en',true,now);
  const translated=mergeReports(rows.map(r=>({...r,url:r.url+'?ref=copy'})),'fr',true,now);
  assert.equal(translated.length,rows.length);
  assert.equal(translated.find(r=>r.id==='ndmh-202609').incidentDate,null);
  assert.equal(translated.find(r=>r.id==='sault-vch-202612').detectedAt,'2026-12-21');
  assert.equal(translated.find(r=>r.id==='sault-vch-202612').incidentDate,'2026-12-20');
  assert.equal(translated.find(r=>r.id==='sault-vch-202612').reportedAt,'2026-12-22');
  assert.ok(translated.every(r=>r.latitude==null && r.longitude==null));
});
test('older reports stay in the archive',()=>{
  const later=new Date('2027-12-31');
  assert.ok(mergeReports([],'en',false,later).some(r=>r.id==='ndmh-202609'));
  assert.ok(!mergeReports([],'en',true,later).some(r=>r.id==='ndmh-202609'));
});
test('businesses require a separate city reference and supporting reports',()=>{
 const reports=businessReports('en',now);
 assert.equal(new Set(reports.map(r=>r.city)).size,4);
 assert.equal(reports.filter(r=>r.city==='Montréal').length,2);
 assert.equal(businessReports('en',new Date('2026-02-01')).length,0);
 for(const r of reports){
  assert.ok(r.geo.includes('geonames.nrcan.gc.ca'));
  assert.ok(r.office.startsWith('https://'));
  assert.ok(new Set(r.reports.map(([,url])=>new URL(url).hostname)).size>=2);
 }
});
test('only the linked event gets the city and aliases do not inflate counts',()=>{
 const rows=mergeReports(['https://www.priv.gc.ca/en/opc-news/news-and-announcements/2026/nr-c_261217/', 'https://business.bell.ca/shop/medium-large/cybersecurity/cybernotice','https://example.org/other'].map((url,i)=>({id:i,publishedAt:'2026-12-20',category:'Canadian incident',title:'Bell Canada',url})),'en',true,now);
 assert.equal(rows.filter(r=>r.business && r.source==='Bell Canada').length,1);
 assert.equal(rows.find(r=>r.id===2).business,undefined);
});
import {readNotices,officialReports,bilingual} from '../app/api/intake.ts';
import {sourceKey} from '../app/api/disclosures.ts';
test('keep unrelated court cases apart and collapse regulator translations',()=>{
 assert.notEqual(sourceKey('https://example.org/case?id=1'),sourceKey('https://example.org/case?id=2'));
 assert.equal(sourceKey('https://www.priv.gc.ca/en/opc-news/news-and-announcements/2026/nr-c_261217/'),sourceKey('https://www.priv.gc.ca/fr/nouvelles-du-commissariat/nouvelles-et-annonces/2026/nr-c_261217/'));
});
test('only explicit regulator announcements qualify, once, without assigning a city',()=>{
 const en=readNotices('<item><title>Privacy Commissioner of Canada to investigate data breach at Example</title><link>https://www.priv.gc.ca/en/opc-news/news-and-announcements/2026/nr-c_261121/</link></item>','en',+now);
 const fr=readNotices('<entry><title>Le Commissaire enquêtera sur une atteinte chez Example</title><link href="https://www.priv.gc.ca/fr/nouvelles-du-commissariat/nouvelles-et-annonces/2026/nr-c_261121/"/></entry>','fr',+now);
 assert.equal(bilingual([...en,...fr],'fr').length,1);
 assert.equal(officialReports(en,'en',+now).length,0);
 const reports=officialReports([...en,...fr],'fr',+now);
 assert.equal(reports.length,1);assert.equal(reports[0].incidentDate,null);assert.ok(!reports[0].business);
 for(const title of ['Update on security','Privacy Commissioner of Canada to investigate possible data breach at Example']){
   assert.equal(officialReports([{...en[0],title},...fr],'en',+now).length,0);
 }
 assert.equal(readNotices('<item><title>Sample</title><link>https://example.org/en/opc-news/sample/</link></item>','en').length,0);
});
