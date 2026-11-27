const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const me = account.address;
const A = '0xdF388eb93d083e07Fcf908D53c0070DFEb89fC2F';
const ABI=[
 {"type":"function","name":"register","stateMutability":"nonpayable","inputs":[],"outputs":[]},
 {"type":"function","name":"post_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"},{"name":"agent","type":"string"},{"name":"repo_url","type":"string"},{"name":"commit_hash","type":"string"},{"name":"test_command","type":"string"},{"name":"requirements","type":"string[]"},{"name":"deadline","type":"uint256"},{"name":"files","type":"string[]"},{"name":"test_results_url","type":"string"}],"outputs":[]},
 {"type":"function","name":"accept_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]},
 {"type":"function","name":"verify","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]}];
async function fin(h){for(let i=0;i<120;i++){try{const r=await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:120});if(r&&r.resultName)return r;}catch(e){}await new Promise(x=>setTimeout(x,4000));}return null;}
async function w(fn,args,val){const h=await client.writeContract({address:A,abi:ABI,functionName:fn,args:args||[],value:val||0n,fees:FEES,gasLimit:5000000n});return fin(h);}
(async () => {
  const dl = Math.floor(Date.now()/1000)+86400;
  const jid='tr'+Date.now();
  await w('register',[]); 
  await w('post_job',[jid,me,'https://test-server.genlayer.com/static/genvm/hello.html','master','npm test',['x'],dl,[],'']);
  await w('accept_job',[jid]);
  const r = await w('verify',[jid]);
  console.log('verify exec:', r.txExecutionResultName);
  console.log('eqOut:', (r.eqBlocksOutputs||''));
  // decode eqOut hex
  try { const h2=(r.eqBlocksOutputs||'').replace(/^0x/,''); console.log('eqOut decoded:', Buffer.from(h2,'hex').toString('utf8').slice(0,200)); } catch(e){}
  // leader receipt / execution result detail
  for (const k of ['txExecutionResult','leaderReceipt','consensusData','txDataDecoded']) {
    if (r[k]!==undefined) console.log(k+':', JSON.stringify(r[k]).slice(0,300));
  }
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,120)));
