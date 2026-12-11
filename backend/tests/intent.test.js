import test from 'node:test';
import assert from 'node:assert/strict';
import {computeIntent,intentLabel} from '../services/intent.js';
test('the five specified events total 80 points',()=>{
 const events=['homepage_visit','product_page_visit','pricing_page_visit','brochure_download','contact_form_submission'].map(type=>({type}));
 assert.equal(computeIntent(events).score,80);
 assert.equal(intentLabel(80),'High Intent');
});
test('scoring is capped at 100',()=>assert.equal(computeIntent(Array(30).fill({type:'pricing_page_visit'})).score,100));
test('score bands',()=>{
 assert.equal(intentLabel(39),'Low Intent');
 assert.equal(intentLabel(40),'Medium Intent');
 assert.equal(intentLabel(69),'Medium Intent');
 assert.equal(intentLabel(70),'High Intent');
});
