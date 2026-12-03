import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestSample } from '../../src/static/js/monitoring/charts.js';
import { render } from '../../src/static/js/monitoring/overview.js';
import { chart } from '../../src/static/js/monitoring/presentation.js';

test('chart nearest sample handles boundaries, sparse intervals and empty input',()=>{
    const samples=[10,20,100].map(time=>({time,first:1,second:null}));
    assert.equal(nearestSample([],10),-1);
    assert.equal(nearestSample(samples,0),0);
    assert.equal(nearestSample(samples,17),1);
    assert.equal(nearestSample(samples,80),2);
    assert.equal(nearestSample(samples,1000),2);
});
test('partial chart samples break continuity without presenting unknown traffic as zero',()=>{
    const html=chart([{time:1,first:10,second:1},{time:61,first:20,second:null,partial:true},{time:121,first:30,second:3}],{title:'Traffic',first:'Download',second:'Upload'});
    const first=html.match(/class="monitoring-line-first"/);
    assert.ok(first);
    assert.equal((html.match(/M/g)||[]).length>=5,true);
    assert.ok(!html.includes('NaN'));
});
test('operational overview distinguishes disabled optional services and stale data',()=>{
    const data={generated_at:1000,build:{version:'test',revision:'test'},peers:{connected:false,last_success_at:900,age_seconds:100,count:12},rpc:{active:0,queued:0,capacity:8,queue_limit:32,calls:1,failures:1,methods:[]},geoip:{state:'disabled'},policy:{mode:'off',state:'disabled',failure:false},recorder:{enabled:false,available:true,queued:0,dropped:0,error:null,started_at:null}};
    const html=render(data);
    assert.match(html,/Bitcoin node peer data/);assert.match(html,/Unavailable or stale/);assert.match(html,/BPM process/);assert.match(html,/BPM data volume/);assert.match(html,/Disabled services are not outages/);assert.match(html,/explicit administrator choice/);
    assert.ok(!html.includes('undefined'));
});
