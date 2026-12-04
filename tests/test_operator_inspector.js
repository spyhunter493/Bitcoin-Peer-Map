import assert from 'node:assert/strict';
import { FIXTURE_ADMIN_TOKEN } from './layout_server.ts';

/** Identity reuse, draft continuity and late-response revocation use a deterministic snapshot. */
export default async function assertOperatorInspector(browser, baseUrl) {
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    await context.addInitScript(()=>localStorage.setItem('bpm.antarcticaDisclaimerSeen','true'));
    const seed=await(await context.request.get(baseUrl+'/api/peers?include_status=true')).json();
    const selected=seed.peers.find(peer=>peer.id===1), host=selected.ip;
    const connectionId='11111111-2222-4333-8444-555555555555', otherId='22222222-3333-4444-8555-666666666666';
    const coverage={recording:true,started_at:Date.now()/1000-86400,oldest_at:Date.now()/1000-600,newest_at:Date.now()/1000-1,gaps:0,dropped:0,incomplete:false};
    let hold=false, release=null, started=null, finished=null, annotationWrites=0;
    await context.route('**/api/peers?include_status=true',route=>route.fulfill({json:seed}));
    await context.route('**/api/history/inspection',async route=>{
        const tuple=route.request().postDataJSON();
        assert.equal(tuple.id,selected.id);assert.equal(tuple.addr,selected.addr);assert.equal(tuple.conntime,selected.conntime);assert.equal(tuple.inbound,selected.direction==='IN');
        await route.fulfill({json:{recording:true,observed_at:Date.now()/1000,linkage:'exact_connection',connection:{id:connectionId,epoch_id:'fixture-epoch',peer_id:selected.id,address:selected.addr,host,reported_connected_at:selected.conntime,first_observed_at:coverage.started_at,last_observed_at:Date.now()/1000,network:selected.network,direction:selected.direction==='IN'?'inbound':'outbound',connection_type:selected.connection_type,transport:selected.transport_protocol_type,software:selected.subver,baseline:true,departure_observed_at:null,departure_lower_at:null,ended_at:null,end_reason:null,return_connection_id:null,return_observed_at:null,return_ambiguous:false}}});
    });
    const otherConnection={id:otherId,epoch_id:'older-epoch',peer_id:2,address:`${host}:54321`,host,reported_connected_at:selected.conntime-3600,first_observed_at:coverage.started_at-100,last_observed_at:coverage.started_at+100,network:selected.network,direction:'inbound',connection_type:'inbound',transport:'v2',software:'Another client',baseline:false,departure_observed_at:coverage.started_at+100,departure_lower_at:coverage.started_at+90,ended_at:coverage.started_at+100,end_reason:'Observed absent',return_connection_id:null,return_observed_at:null,return_ambiguous:false};
    await context.route('**/api/history/connections?*',route=>route.fulfill({json:{connections:[otherConnection],next_cursor:null,coverage}}));
    await context.route('**/api/history/connection?*',route=>route.fulfill({json:otherConnection}));
    await context.route('**/api/history/events?*',async route=>{
        const query=new URL(route.request().url()).searchParams; const requestedConnection=query.get('connection_id'); const addressScope=query.has('host');
        const delayed=hold;if(delayed){started?.();await new Promise(resolve=>{release=resolve;});}
        try{await route.fulfill({json:{events:[{id:'event-1',time:Date.now()/1000-60,source:'peer',kind:'arrived',address:selected.addr,peer_id:selected.id,reason:delayed?'LATE_INSPECTOR_SECRET':addressScope?'LEGACY_ADDRESS_EVENT':requestedConnection===otherId?'OTHER_CONNECTION_EVENT':'EXACT_CONNECTION_EVENT',connection_id:addressScope?null:requestedConnection,linkage:addressScope?'legacy_unlinked':'exact_connection',host}],next_cursor:null,coverage}});}catch{/* Revocation aborts the held response. */}finally{if(delayed)finished?.();}
    });
    await context.route('**/api/peer-policy',async route=>{
        const response=await route.fetch();const data=await response.json();data.config.keep_addresses=[host];await route.fulfill({response,json:data});
    });
    await context.route('**/api/peer-policy/annotations',route=>{
        if(route.request().method()==='POST')annotationWrites++;
        return route.fulfill({json:{revision:7,annotations:[{address:host,label:'Saved label',note:'Saved note'}]}});
    });
    const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
    try{
        await page.goto(baseUrl,{waitUntil:'domcontentloaded'});await page.locator('#peer-tbody tr[data-id="1"]').waitFor();
        await page.getByRole('button',{name:'Details for peer 1',exact:true}).click();
        await page.locator('[data-inspector-tab="timeline"]').click();await page.locator('#inspector-unlock').click();
        await page.locator('#admin-token-input').fill(FIXTURE_ADMIN_TOKEN);await page.locator('#admin-token-submit').click();
        await page.waitForFunction(()=>document.getElementById('inspector-content')?.textContent.includes('EXACT_CONNECTION_EVENT'));
        await page.locator('#inspector-timeline-scope').selectOption('address');
        await page.waitForFunction(()=>document.getElementById('inspector-content')?.textContent.includes('LEGACY_ADDRESS_EVENT'));
        assert.match(await page.locator('#inspector-content').textContent(),/related only by address/);assert.match(await page.locator('#inspector-content').textContent(),/Connection linkage unavailable/);
        await page.locator(`[data-inspect-connection="${otherId}"]`).click();
        await page.waitForFunction(()=>document.getElementById('inspector-content')?.textContent.includes('OTHER_CONNECTION_EVENT'));
        await page.goBack();await page.waitForFunction(()=>document.getElementById('inspector-content')?.textContent.includes('LEGACY_ADDRESS_EVENT'));
        assert.equal(await page.locator('#inspector-timeline-scope').inputValue(),'address','Back restores the previous connection and scope');
        await page.locator('#inspector-timeline-scope').selectOption('connection');await page.waitForFunction(()=>document.getElementById('inspector-content')?.textContent.includes('EXACT_CONNECTION_EVENT'));
        await page.locator('[data-inspector-tab="notes"]').click();await page.locator('#inspector-notes').waitFor();
        await page.locator('#inspector-notes input[name="label"]').fill('Unsaved private label');await page.locator('#inspector-notes textarea[name="note"]').fill('Unsaved private note');
        await page.locator('button[data-workspace="monitoring"]').click();await page.locator('.monitoring-health-card').first().waitFor();
        await page.goBack();await page.locator('#inspector-notes').waitFor();
        assert.equal(await page.locator('#inspector-notes input[name="label"]').inputValue(),'Unsaved private label','Back restores the unsaved inspector draft from memory');
        const draft=await page.locator('#inspector-notes textarea').elementHandle();await page.locator('#inspector-notes textarea').focus();
        await page.evaluate(async()=>{const revision=document.body.dataset.assetRevision;const {dashboard}=await import(`/static/v/${revision}/js/core/dashboard-state.js`);dashboard.replace(dashboard.peers.map(peer=>peer.id===2?{...peer,bytessent:peer.bytessent+10}:peer));document.dispatchEvent(new Event('bpm:peers-updated'));});
        assert.equal(await draft.evaluate(element=>element.isConnected&&document.activeElement===element),true,'an unrelated peer update preserves the active notes control');
        assert.equal(await page.locator('#inspector-notes textarea').inputValue(),'Unsaved private note');
        await page.evaluate(async()=>{const revision=document.body.dataset.assetRevision;const {dashboard}=await import(`/static/v/${revision}/js/core/dashboard-state.js`);dashboard.replace(dashboard.peers.map(peer=>peer.id===1?{...peer,conntime:peer.conntime+1,session_id:'replacement-session'}:peer));document.dispatchEvent(new Event('bpm:peers-updated'));});
        await page.locator('#inspector-status').waitFor({state:'visible'});
        assert.equal(await page.locator('#inspector-notes textarea').inputValue(),'Unsaved private note');
        await page.locator('[data-inspector-tab="overview"]').click();
        assert.equal(await page.locator('#inspector-disconnect').count(),0,'a reused peer ID cannot leave an actionable current-connection control');
        await page.evaluate(async original=>{const revision=document.body.dataset.assetRevision;const{dashboard}=await import(`/static/v/${revision}/js/core/dashboard-state.js`);dashboard.replace(dashboard.peers.map(peer=>peer.id===1?{...peer,conntime:original.conntime,session_id:original.session_id}:peer));document.dispatchEvent(new Event('bpm:peers-updated'));},selected);
        await page.locator('[data-inspector-tab="notes"]').click();await page.locator('#inspector-notes').waitFor();await page.locator('[data-inspector-tab="overview"]').click();
        assert.equal(await page.locator('#inspector-disconnect').count(),0,'an ended selection is not silently reactivated by a later identical tuple');
        assert.equal(await page.locator('#inspector-status').isVisible(),true);
        assert.equal(annotationWrites,0,'drafts and snapshot changes never write operator metadata');
        hold=true;const ready=new Promise(resolve=>{started=resolve;});const complete=new Promise(resolve=>{finished=resolve;});
        await page.locator('[data-inspector-tab="timeline"]').click();await ready;
        await page.locator('#admin-lock').click();await page.waitForFunction(()=>document.body.dataset.workspace!=='inspector');
        release?.();release=null;await complete;
        assert.equal(await page.locator('#workspace-inspector-host').textContent(),'');
        assert.equal(await page.evaluate(()=>document.body.textContent.includes('LATE_INSPECTOR_SECRET')),false);
        assert.equal(await page.evaluate(()=>[...Object.values(localStorage),...Object.values(sessionStorage)].some(value=>value.includes('Unsaved private'))),false,'private drafts never enter browser storage');
        await page.goBack();
        assert.equal(await page.locator('#workspace-inspector-host').textContent(),'','Back cannot restore a revoked private context');
        assert.deepEqual(errors,[]);
    }finally{release?.();await context.close();}
}
