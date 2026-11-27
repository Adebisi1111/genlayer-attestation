const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const me = account.address;
const code = fs.readFileSync('contracts/attestation_badleader2.py','utf8');
const ABI = [
  {"type":"function","name":"register","stateMutability":"nonpayable","inputs":[],"outputs":[]},
  {"type":"function","name":"post_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"},{"name":"agent","type":"string"},{"name":"repo_url","type":"string"},{"name":"commit_hash","type":"string"},{"name":"test_command","type":"string"},{"name":"requirements","type":"string[]"},{"name":"deadline","type":"uint256"},{"name":"files","type":"string[]"},{"name":"test_results_url","type":"string"}],"outputs":[]},
  {"type":"function","name":"accept_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]},
  {"type":"function","name":"verify","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]},
];
async function w(addr, fn, args) {
  return await client.writeContract({ address: addr, abi: ABI, functionName: fn, args: args||[], value: 0n, fees: FEES, gasLimit: 5000000n });
}
async function fin(h, label) {
  for (let i=0;i<150;i++){
    const r = await client.waitForTransactionReceipt({ hash: h, waitUntil: 'finalized', retries: 150 });
    if (r && r.resultName) { console.log(`  ${label}: ${r.resultName}`); return r; }
    await new Promise(x=>setTimeout(x,4000));
  }
  return null;
}
(async () => {
  console.log('bytes:', code.length);
  console.log('[deploy bad-leader variant]');
  const dh = await client.deployContract({ code });
  const dr = await fin(dh, 'deploy');
  const addr = dr && dr.txDataDecoded && dr.txDataDecoded.contractAddress;
  console.log('  bad-leader addr:', addr);
  if (!addr) { console.log('DEPLOY FAILED'); return; }
  fs.writeFileSync('badleader2_addr.txt', addr);
  console.log('[register]'); await fin(await w(addr,'register'), 'register');
  const deadline = Math.floor(Date.now()/1000) + 86400;
  console.log('[post_job]'); await fin(await w(addr,'post_job',['bad2-1', me, 'https://github.com/Adebisi1111/send-app','master','npm test',['README.md'],deadline,[],'']), 'post_job');
  console.log('[accept_job]'); await fin(await w(addr,'accept_job',['bad2-1']), 'accept_job');
  console.log('[verify] leader rigged to report 99/PASS; validators run real eval');
  // verify may need retries if leader rotates; try up to 5
  for (let a=1;a<=5;a++){
    const vr = await fin(await w(addr,'verify',['bad2-1']), `verify#${a}`);
    const rn = vr && vr.resultName;
    console.log(`  attempt ${a} result: ${rn}`);
    if (rn === 'AGREE') { console.log('>>> UNEXPECTED: rigged leader was ACCEPTED — fix did NOT catch it'); return; }
    if (rn && rn !== 'AGREE') { console.log('>>> GOOD: rigged leader was NOT accepted (result=' + rn + ') — validators disagreed'); }
    // if it says "already verified" the job committed despite bad leader -> bad. Keep trying a fresh check.
    await new Promise(x=>setTimeout(x,3000));
  }
  console.log('done');
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,150)));
