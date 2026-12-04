import assert from 'node:assert/strict';

export default async function assertPeerLifecycle(browser, baseUrl) {
    for (const privateMode of [false, true]) {
        const context=await browser.newContext({viewport:{width:1638,height:900}});
        await context.addInitScript(()=>{
            localStorage.setItem('bpm.antarcticaDisclaimerSeen','true');
            const interval=window.setInterval.bind(window);window.setInterval=(handler,ms,...args)=>{if(ms===10000){window.testPeerPoll=handler;return interval(handler,3600000,...args);}return interval(handler,ms,...args);};
            window.testDocumentListeners={mousemove:new Set(),mouseup:new Set()};const add=document.addEventListener.bind(document),remove=document.removeEventListener.bind(document);
            document.addEventListener=(type,listener,...args)=>{window.testDocumentListeners[type]?.add(listener);return add(type,listener,...args);};
            document.removeEventListener=(type,listener,...args)=>{window.testDocumentListeners[type]?.delete(listener);return remove(type,listener,...args);};
        });
        const page=await context.newPage();
        try{
            const seed=await(await page.request.get(baseUrl+'/api/peers?include_status=true')).json();let peers=seed.peers;
            await page.route('**/api/peers?include_status=true',route=>route.fulfill({json:{peers,status:{...seed.status,last_success_at:Date.now()/1000,age_seconds:0}}}));
            await page.goto(baseUrl,{waitUntil:'domcontentloaded'});await page.locator('#peer-tbody tr[data-id]').first().waitFor();
            if(privateMode){await page.locator('#pn-mini-trigger').click();await page.locator('#pn-detail-panel.visible').waitFor();}
            const row=page.locator('#peer-tbody tr[data-id]').first();const peerId=Number(await row.getAttribute('data-id'));
            const listeners=()=>page.evaluate(()=>Object.fromEntries(Object.entries(window.testDocumentListeners).map(([key,value])=>[key,value.size])));
            const before=await listeners();
            for(let index=0;index<25;index++){
                await row.dispatchEvent('click');await page.locator('#workspace-inspector:not([hidden])').waitFor();
                await page.locator('#inspector-back').click();await page.waitForFunction(()=>document.body.dataset.workspace==='dashboard');
                assert.deepEqual(await listeners(),before,'repeated inspector navigation does not add document drag listeners');
            }
            await page.locator('#zoom-in').focus();await row.dispatchEvent('click');await page.locator('#workspace-inspector:not([hidden])').waitFor();
            await page.locator('#inspector-back').click();await page.waitForFunction(()=>document.activeElement?.id==='zoom-in');
            await row.click();await page.locator('#workspace-inspector:not([hidden])').waitFor();
            await page.locator('#operator-workspace').evaluate(element=>{element.scrollTop=100;});
            const scroll=await page.locator('#operator-workspace').evaluate(element=>element.scrollTop);
            peers=peers.map(peer=>peer.id===peerId?{...peer,subver:'Updated Software'}:peer);
            const poll=async()=>{const response=page.waitForResponse(response=>response.url().includes('/api/peers?include_status=true'));await page.evaluate(()=>window.testPeerPoll());await response;await page.waitForTimeout(75);};
            await poll();assert.match(await page.locator('#inspector-content').textContent(),/Updated Software/);
            assert.equal(await page.locator('#operator-workspace').evaluate(element=>element.scrollTop),scroll,'live overview refresh preserves workspace scroll');
            peers=peers.filter(peer=>peer.id!==peerId);await poll();await page.locator('#inspector-status').waitFor({state:'visible'});
            assert.equal(await page.locator('#inspector-disconnect').isDisabled(),true,'a departed connection cannot retain an actionable disconnect control');
            await page.locator('#inspector-back').click();await page.waitForFunction(()=>document.body.dataset.workspace==='dashboard');
            assert.equal(await page.locator('#peer-tbody tr[data-id="'+peerId+'"]').count(),0);assert.deepEqual(await listeners(),before);
        }finally{await context.close();}
    }
}
