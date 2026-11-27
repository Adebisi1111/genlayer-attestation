const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const me = account.address;
async function fin(h){for(let i=0;i<150;i++){try{const r=await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:150});if(r&&r.resultName)return r;}catch(e){}await new Promise(x=>setTimeout(x,4000));}return null;}
async function deploy(fn){const dr=await fin(await client.deployContract({code:fs.readFileSync(fn,'utf8')}));return dr&&dr.txDataDecoded&&dr.txDataDecoded.contractAddress;}
const ABI=[{"type":"function","name":"register","stateMutability":"nonpayable","inputs":[],"outputs":[]},
{"type":"function","name":"post_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"},{"name":"agent","type":"string"},{"name":"repo_url","type":"string"},{"name":"commit_hash","type":"string"},{"name":"test_command","type":"string"},{"name":"requirements","type":"string[]"},{"name":"deadline","type":"uint256"},{"name":"files","type":"string[]"},{"name":"test_results_url","type":"string"}],"outputs":[]},
{"type":"function","name":"accept_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]},
{"type":"function","name":"verify","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]},
{"type":"function","name":"get_job","stateMutability":"view","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"any"}]}];
async function w(addr,fn,args){return await client.writeContract({address:addr,abi:ABI,functionName:fn,args:args||[],value:0n,fees:FEES,gasLimit:5000000n});}
async function wretry(addr,fn,args,lbl){for(let a=1;a<=5;a++){try{const r=await fin(await w(addr,fn,args));if(r){console.log(`  ${lbl}: exec=${r.txExecutionResultName}`);return r;}}catch(e){await new Promise(x=>setTimeout(x,3000));}}return null;}
(async () => {
  const dl = Math.floor(Date.now()/1000)+86400;
  const URL='https://test-server.genlayer.com/static/genvm/hello.html';
  console.log('=== A: HONEST contract (fixed closure) ===');
  const A = await deploy('contracts/attestation.py'); console.log('  A:', A);
  if(!A) return;
  await wretry(A,'register',[],'register');
  await wretry(A,'post_job',['jA',me,URL,'master','npm test',['x'],dl,[],''],'post');
  await wretry(A,'accept_job',['jA'],'accept');
  const va = await wretry(A,'verify',['jA'],'verify(honest)');
  console.log('  HONEST verify exec:', va && va.txExecutionResultName);
  try { const j = await client.readContract({address:A,abi:ABI,functionName:'get_job',args:['jA']}); console.log('  job jA:', JSON.stringify(j).slice(0,200)); } catch(e){ console.log('  job read err'); }
  console.log('=== B: RIGGED leader (FAIL + bogus hash) must NOT commit ===');
  const B = await deploy('contracts/attestation_badleader3.py'); console.log('  B:', B);
  if(!B) return;
  await wretry(B,'register',[],'register');
  await wretry(B,'post_job',['jB',me,URL,'master','npm test',['x'],dl,[],''],'post');
  await wretry(B,'accept_job',['jB'],'accept');
  let committed=false;
  for(let a=1;a<=5;a++){
    const vb = await wretry(B,'verify',['jB'],`verify(rigged)#${a}`);
    try { const j = await client.readContract({address:B,abi:ABI,functionName:'get_job',args:['jB']});
      if (j && j.recorded) { committed=true; console.log('  >>> RIGGED LEADER COMMITTED (recorded=true) — fix FAILED'); break; }
    } catch(e){}
    await new Promise(x=>setTimeout(x,2000));
  }
  if(!committed) console.log('  >>> GOOD: rigged leader never committed (validators rejected) — fix WORKS');
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,150)));
