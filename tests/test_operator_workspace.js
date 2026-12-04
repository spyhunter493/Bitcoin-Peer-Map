import assert from 'node:assert/strict';
import { FIXTURE_ADMIN_TOKEN } from './layout_server.ts';

/** Full-page navigation, investigation and revocation share one authenticated lifecycle. */
export default async function assertOperatorWorkspace(browser, baseUrl) {
    const context = await browser.newContext({ viewport:{width:1440,height:1000} });
    await context.addInitScript(()=>localStorage.setItem('bpm.antarcticaDisclaimerSeen','true'));
    let recording=false, recordingRevision=0;
    await context.route('**/api/history/settings',async route=>{if(route.request().method()==='POST'){const body=route.request().postDataJSON();assert.equal(body.expected_revision,recordingRevision);recording=body.enabled;recordingRevision++;}await route.fulfill({json:{revision:recordingRevision,enabled:recording,retention_days:30}});});
    await context.route('**/api/history/inspection',route=>route.fulfill({json:{connection:null,recording,observed_at:Date.now()/1000,linkage:'unavailable'}}));
    const page=await context.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    const historyQueries=[];
    page.on('request',request=>{const url=new URL(request.url());if(url.pathname==='/api/history/events')historyQueries.push(url.searchParams);});
    try {
        await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
        await page.locator('#peer-tbody tr[data-id]').first().waitFor();
        const essential=['id','network','direction','addr','subver','conntime_fmt','country','isp','ping_ms','tx_bps','rx_bps'];
        const columns=()=>page.locator('#peer-thead th[data-sort]').evaluateAll(headers=>headers.map(header=>header.dataset.sort));
        assert.deepEqual(await columns(),essential,'new browsers start with Essential columns');
        await page.locator('#btn-table-settings').click();await page.locator('#tsp-all-columns').click();assert.ok((await columns()).length>essential.length);
        await page.locator('#tsp-essential').click();assert.deepEqual(await columns(),essential);await page.keyboard.press('Escape');
        await page.evaluate(()=>{window.operatorTable=document.getElementById('peer-panel');});
        await page.locator('#peer-search').fill('outbound');
        const count=await page.locator('#peer-match-count').textContent();
        await page.locator('#btn-expand-peers').click();
        assert.equal(await page.locator('#peer-panel').evaluate(element=>element.parentElement.id),'workspace-peers-host');
        assert.equal(await page.evaluate(()=>window.operatorTable===document.getElementById('peer-panel')),true,'Expand reuses the live table DOM');
        assert.equal(await page.locator('#peer-panel').count(),1);
        assert.equal(await page.locator('#peer-search').inputValue(),'outbound');
        assert.equal(await page.locator('#peer-match-count').textContent(),count);
        await page.goBack();
        await page.waitForFunction(()=>document.body.dataset.workspace==='dashboard');
        assert.equal(await page.locator('#peer-search').inputValue(),'outbound');
        await page.locator('#peer-search').fill('');
        await page.getByRole('button',{name:'Details for peer 1',exact:true}).click();
        await page.locator('[data-inspector-tab="overview"][aria-selected="true"]').waitFor();
        assert.equal(await page.locator('#inspector-content .peer-popup-section').count()>0,true);
        assert.equal(historyQueries.length,0,'ordinary peer overview does not fetch private history');
        await page.locator('[data-inspector-tab="timeline"]').click();
        await page.locator('#inspector-unlock').click();
        await page.locator('#admin-token-input').fill(FIXTURE_ADMIN_TOKEN);
        await page.locator('#admin-token-submit').click();
        await page.waitForFunction(()=>document.getElementById('inspector-content')?.textContent.includes('related only by address'));
        await page.locator('#inspector-back').click();
        await page.waitForFunction(()=>document.body.dataset.workspace==='dashboard');
        await page.locator('button[data-workspace="monitoring"]').click();
        await page.locator('.monitoring-health-card').first().waitFor();
        assert.match(await page.locator('#monitoring-overview').textContent(),/BPM process/);
        assert.match(await page.locator('#monitoring-overview').textContent(),/BPM data volume/);
        for(const width of [1280,1920,390,640]){
            await page.setViewportSize({width,height:900});
            const geometry=await page.locator('#operator-workspace').evaluate(element=>{const rect=element.getBoundingClientRect();return{left:rect.left,right:rect.right,width:innerWidth,overflow:element.scrollWidth>element.clientWidth+1};});
            assert.ok(geometry.left>=0&&geometry.right<=geometry.width&&!geometry.overflow,`workspace fits ${width}px (640px covers a 1280px display at 200%): ${JSON.stringify(geometry)}`);
        }
        await page.setViewportSize({width:1440,height:1000});
        await page.locator('#monitoring-tab-history').click();
        await page.locator('#monitoring-history-results .monitoring-event').first().waitFor();
        await page.locator('#monitoring-recording-toggle').click();
        await page.waitForFunction(()=>document.getElementById('monitoring-recording-toggle')?.textContent==='Disable recording');
        await page.locator('#monitoring-tab-trends').click();
        const plot=page.locator('#monitoring-chart-peers svg');await plot.waitFor();
        await plot.focus();await page.keyboard.press('End');
        const readout=page.locator('#monitoring-chart-peers .monitoring-chart-readout');
        assert.match(await readout.textContent(),/Inbound:.*Outbound:/);
        await page.keyboard.press('Shift+ArrowLeft');
        await page.locator('#monitoring-chart-peers button').filter({hasText:'View related events'}).click();
        await page.locator('#monitoring-history-results').waitFor({state:'visible'});
        const query=historyQueries.at(-1);assert.ok(query.has('from')&&query.has('to'));assert.equal(query.has('window'),false);
        const selectedRange=[query.get('from'),query.get('to')];
        if(await page.locator('#monitoring-next').isEnabled()){await page.locator('#monitoring-next').click();await page.waitForTimeout(50);assert.deepEqual([historyQueries.at(-1).get('from'),historyQueries.at(-1).get('to')],selectedRange,'pagination freezes the selected time interval');}
        await page.locator('button[data-workspace="policy"]').click();
        await page.locator('#peer-policy-status').waitFor();
        await page.locator('[data-policy-tab="results"]').click();
        await page.locator('#policy-results-summary table').waitFor();
        assert.match(await page.locator('#policy-results-summary').textContent(),/Distinct targets/);
        assert.match(await page.locator('#policy-results-summary').textContent(),/12.5%/);
        await page.locator('button[data-workspace="tools"]').click();
        await page.locator('#node-info-modal').waitFor();
        await page.locator('[data-node-tool="metrics"]').click();
        await page.locator('#system-info-modal').waitFor();
        assert.equal(await page.locator('.modal-overlay').count(),0,'long node tools are full-page surfaces');
        await page.locator('button[data-workspace="monitoring"]').click();
        await page.locator('#monitoring-tab-history').click();
        await page.locator('#monitoring-history-refresh').click();
        await page.locator('#monitoring-history-results').waitFor({state:'visible'});
        await page.locator('#monitoring-tab-alerts').click();
        await page.locator('#monitoring-incidents .monitoring-alert').first().waitFor();
        await page.locator('#monitoring-incidents [data-alert-related]').first().click();
        await page.waitForFunction(()=>document.getElementById('monitoring-tab-history')?.getAttribute('aria-selected')==='true');
        assert.ok(historyQueries.at(-1).has('from'));
        assert.equal(await page.evaluate(()=>JSON.stringify(history.state).includes('198.51.100')||location.href.includes('198.51.100')),false,'private route parameters stay out of browser history/URL');
        await page.locator('#admin-lock').click();
        await page.waitForFunction(()=>document.body.dataset.workspace==='dashboard');
        assert.equal(await page.locator('#monitoring-modal').count(),0);
        assert.equal(await page.locator('#peer-policy-modal').count(),0);
        assert.equal(await page.locator('button[data-workspace="monitoring"]').isVisible(),false);
        assert.deepEqual(errors,[]);
    } finally {await context.close();}
    const customized=await browser.newContext({viewport:{width:1440,height:1000}});
    try{
        await customized.addInitScript(()=>{localStorage.setItem('bpm.antarcticaDisclaimerSeen','true');localStorage.setItem('bpm.peerTable.display',JSON.stringify({visibleColumns:['id','addr','lat'],autoFitColumns:false,userColumnWidths:{id:72,addr:212,lat:77},panelOpacity:40,maxPeerRows:12,showAntarcticaPeers:false}));});
        const page=await customized.newPage();await page.goto(baseUrl,{waitUntil:'domcontentloaded'});await page.locator('#peer-tbody tr[data-id]').first().waitFor();
        assert.deepEqual(await page.locator('#peer-thead th[data-sort]').evaluateAll(headers=>headers.map(header=>header.dataset.sort)),['id','addr','lat'],'upgrades retain customized columns');
        await page.locator('#btn-table-settings').click();await page.locator('#tsp-essential').click();
        const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bpm.peerTable.display')));
        assert.equal(saved.userColumnWidths.addr,212,'explicit Essential selection preserves stored custom widths');assert.equal(saved.panelOpacity,40);assert.equal(saved.maxPeerRows,12);assert.equal(saved.showAntarcticaPeers,false);
    }finally{await customized.close();}
}
