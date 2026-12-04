import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { AppRuntime } from '../../src/server/runtime.ts';
import { createApplication } from '../../src/server/app.ts';
import { restoreBackup } from '../../src/server/backup/restore.ts';
import { FixtureRuntime, fixtureSettings, FIXTURE_ADMIN_TOKEN } from '../layout_server.ts';
import { temporaryDirectory, FakeRpc, deferred } from './helpers.ts';

const ID = '11111111-1111-4111-8111-111111111111';
const admin = { Authorization: `Bearer ${FIXTURE_ADMIN_TOKEN}` };
async function waitReady(base: string) {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
        const response = await fetch(base + '/api/backups', { headers: admin });
        assert.equal(response.status, 200);
        const job = await response.json();
        if (job.state === 'ready') return job;
        assert.ok(!['failed','cancelled'].includes(job.state), JSON.stringify(job));
        await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw new Error('Backup did not become ready');
}

test('backup status/create/delete/download authorize before malformed input or stream work in every viewing mode', async t => {
    for (const view_mode of ['public','redacted','authenticated'] as const) {
        const settings = { ...fixtureSettings(temporaryDirectory(t)), view_mode, view_token: 'viewer' };
        const runtime = new FixtureRuntime(settings), app = createApplication(settings,runtime);
        const address = await app.listen(0,'127.0.0.1'); assert.ok(address && typeof address !== 'string'); t.after(() => app.close());
        const base = `http://127.0.0.1:${address.port}`;
        const download = t.mock.method(runtime.backups,'download');
        const deniedHeaders: Record<string,string>[] = [{}, { Authorization:'Bearer viewer' }];
        for (const headers of deniedHeaders) {
            for (const path of ['/api/backups?bad=1','/api/backups/download?id=malformed']) for (const method of ['GET','HEAD']) {
                const response = await fetch(base+path,{method,headers});
                assert.ok([401,429].includes(response.status)); assert.equal(response.headers.get('cache-control'),'private, no-store');
            }
            for (const path of ['/api/backups','/api/backups/delete']) {
                const response = await fetch(base+path,{method:'POST',headers,body:'{'});
                assert.ok([401,429].includes(response.status)); assert.equal(response.headers.get('cache-control'),'private, no-store');
            }
        }
        assert.equal(download.mock.callCount(),0);
        const status = await fetch(base+'/api/backups',{headers:admin}); assert.equal(status.status,200); assert.equal(await status.json(),null);
    }
});

test('remembered administrator downloads stream privately and terminate when management is revoked', async t => {
    const settings = fixtureSettings(temporaryDirectory(t)), runtime = new FixtureRuntime(settings);
    const source = new Readable({ read() {} });
    let opened = 0, released = 0;
    Object.assign(runtime.backups, {
        status: () => ({ id:ID,state:'ready',created_at:1,expires_at:Date.now()/1000+60,bytes:500,error:null }),
        download: () => { opened++; source.push(Buffer.from('start')); return {stream:source,bytes:500,filename:'test.bpmbackup',release:()=>{released++;}}; },
    });
    const app = createApplication(settings,runtime), address = await app.listen(0,'127.0.0.1'); assert.ok(address && typeof address !== 'string'); t.after(() => app.close());
    const base = `http://127.0.0.1:${address.port}`;
    const login = await fetch(base+'/api/admin/verify',{method:'POST',headers:{...admin,Origin:base,'X-BPM-Remember':'1'}});
    assert.equal(login.status,200); const cookie = login.headers.get('set-cookie')!.split(';')[0];
    const head = await fetch(base+`/api/backups/download?id=${ID}`,{method:'HEAD',headers:{Cookie:cookie}});
    assert.equal(head.status,200); assert.equal(head.headers.get('content-length'),'500'); assert.equal(opened,0);
    const blocked = await fetch(base+'/api/backups',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:'{}'});
    assert.equal(blocked.status,403,'cookie mutations retain Origin protection');
    const response = await fetch(base+`/api/backups/download?id=${ID}`,{headers:{Cookie:cookie}});
    assert.equal(response.status,200); assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.match(response.headers.get('content-disposition')!,/attachment/); assert.equal(response.headers.get('content-type'),'application/octet-stream');
    const reader = response.body!.getReader(); assert.equal((await reader.read()).done,false);
    const logout = await fetch(base+'/api/admin/logout',{method:'POST',headers:{Cookie:cookie,Origin:base}}); assert.equal(logout.status,200);
    await assert.rejects(reader.read());
    await new Promise(resolve => setTimeout(resolve,25));
    assert.equal(source.destroyed,true); assert.equal(released,1);
});

test('real app capture drains a transmitted manual outcome, downloads and restores coherent state with policy Off', async t => {
    const directory = temporaryDirectory(t), config = { ...fixtureSettings(directory), outbound_enabled_override:false as const, geoip_auto_update_override:false as const };
    const runtime = new AppRuntime(config), rpc = new FakeRpc(), transmitted = deferred<void>(), outcome = deferred<null>();
    rpc.values.getpeerinfo = [{ id:1,addr:'8.8.8.8:8333',conntime:1000,network:'ipv4',inbound:false,connection_type:'outbound-full-relay',transport_protocol_type:'v1',session_id:'',servicesnames:['NETWORK'] }];
    rpc.values.disconnectnode = () => { transmitted.resolve(); return outcome.promise; };
    t.mock.method(runtime.rpc,'call',(method:string,params:unknown[] = []) => rpc.call(method,params));
    const app = createApplication(config,runtime), address = await app.listen(0,'127.0.0.1'); assert.ok(address && typeof address !== 'string'); t.after(() => app.close());
    const base = `http://127.0.0.1:${address.port}`;
    await runtime.monitoring.setHistorySettings({expected_revision:0,enabled:true});
    runtime.peerPolicy.configure({expected_revision:0,config:{mode:'preview',listener_allowance:0,keep_addresses:[]}});
    const disconnect = fetch(base+'/api/peer/disconnect',{method:'POST',headers:{...admin,'Content-Type':'application/json'},body:JSON.stringify({peer_id:1})});
    t.after(async () => { outcome.resolve(null); await disconnect.catch(() => {}); });
    await transmitted.promise;
    const create = await fetch(base+'/api/backups',{method:'POST',headers:{...admin,'Content-Type':'application/json'},body:'{}'});
    assert.equal(create.status,200);
    const job = await create.json(); assert.ok(job.id);
    const pauseDeadline = Date.now()+5000;
    while (!runtime.persistenceGate.isPaused && Date.now()<pauseDeadline) await new Promise(resolve=>setTimeout(resolve,10));
    assert.equal(runtime.persistenceGate.isPaused,true,'storage preflight must reach the admission fence before testing a blocked edit');
    const blocked = await fetch(base+'/api/config/outbound',{method:'POST',headers:{...admin,'Content-Type':'application/json'},body:JSON.stringify({preference:'release_checks',enabled:false})});
    assert.equal(blocked.status,503); assert.equal((await blocked.json()).code,'backup_busy');
    assert.equal((await fetch(base+'/healthz')).status,200);
    outcome.resolve(null); assert.equal((await disconnect).status,200);
    const ready = await waitReady(base);
    assert.equal(runtime.persistenceGate.isPaused,false);
    assert.equal(runtime.peerPolicy.snapshot().config.mode,'preview');
    const response = await fetch(base+`/api/backups/download?id=${ready.id}`,{headers:admin}); assert.equal(response.status,200);
    const bytes = Buffer.from(await response.arrayBuffer()); assert.equal(bytes.length,ready.bytes);
    const backup = join(temporaryDirectory(t),'test.bpmbackup'); writeFileSync(backup,bytes);
    const target = temporaryDirectory(t), scope = createHash('sha256').update(JSON.stringify([config.rpc_url,config.bitcoin_network])).digest('hex');
    const manifest = await restoreBackup(backup,target,scope,config.bitcoin_network);
    assert.ok(manifest.files.some(file => file.id==='history.db')); assert.ok(manifest.files.some(file => file.id==='geo.db'));
    assert.equal(JSON.parse(readFileSync(join(target,'peer-policy.json'),'utf8')).config.mode,'off');
    const history = new DatabaseSync(join(target,'history.db'),{readOnly:true});
    try { assert.ok(Number(history.prepare("SELECT COUNT(*) n FROM events WHERE source='manual' AND kind LIKE '%succeeded'").get()!.n)>0,'the admitted RPC outcome was captured before sealing'); }
    finally { history.close(); }
    const remove = await fetch(base+'/api/backups/delete',{method:'POST',headers:{...admin,'Content-Type':'application/json'},body:JSON.stringify({id:ready.id})}); assert.equal(remove.status,200);
    assert.equal(runtime.backups.status(),null);
});
