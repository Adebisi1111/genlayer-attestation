const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const me = account.address;
async function fin(h,label){for(let i=0;i<150;i++){const r=await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:150});if(r&&r.resultName){console.log(`  ${label}: ${r.resultName}`);return r;}await new Promise(x=>setTimeout(x,4000));}return null;}
async function deploy(fn){const code=fs.readFileSync(fn,'utf8');const dr=await fin(await client.deployContract({code}),'deploy '+fn);return dr&&dr.txDataDecoded&&dr.txDataDecoded.contractAddress;}
const ABI=[{"type":"function","name":"register","stateMutability":"nonpayable","inputs":[],"outputs":[]},
{"type":"function","name":"post_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"},{"name":"agent","type":"string"},{"name":"repo_url","type":"string"},{"name":"commit_hash","type":"string"},{"name":"test_command","type":"string"},{"name":"requirements","type":"string[]"},{"name":"deadline","type":"uint256"},{"name":"files","type":"string[]"},{"name":"test_results_url","type":"string"}],"outputs":[]},
{"type":"function","name":"accept_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]},
{"type":"function","name":"verify","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]}];
async function w(addr,fn,args){return await client.writeContract({address:addr,abi:ABI,functionName:fn,args:args||[],value:0n,fees:FEES,gasLimit:5000000n});}
(async () => {
  // ===== TEST A: honest contract, full workflow must AGREE =====
  console.log('=== A: anchored main contract ===');
  const A = await deploy('contracts/attestation.py');
  console.log('  main addr:', A);
  if(!A){console.log('main deploy FAILED');return;}
  fs.writeFileSync('main_addr.txt', A);
  await fin(await w(A,'register'),'register');
  const dl = Math.floor(Date.now()/1000)+86400;
  await fin(await w(A,'post_job',['j1',me,'https://github.com/Adebisi1111/send-app','master','npm test',['README.md'],dl,[],'']),'post_job');
  await fin(await w(A,'accept_job',['j1']),'accept_job');
  const va = await fin(await w(A,'verify',['j1']),'verify(honest)');
  console.log('  HONEST verify result:', va && va.resultName);

  // ===== TEST B: bad-leader contract, verify must NOT commit PASS/FAIL via rig =====
  console.log('=== B: bad-leader (rigged FAIL + bogus content_hash) ===');
  const B = await deploy('contracts/attestation_badleader3.py');
  console.log('  badleader addr:', B);
  if(!B){console.log('badleader deploy FAILED');return;}
  await fin(await w(B,'register'),'register');
  await fin(await w(B,'post_job',['b1',me,'https://github.com/Adebisi1111/send-app','master','npm test',['README.md'],dl,[],'']),'post_job');
  await fin(await w(B,'accept_job',['b1']),'accept_job');
  for(let a=1;a<=4;a++){
    const vb = await fin(await w(B,'verify',['b1']),`verify(bad)#${a}`);
    const rn = vb && vb.resultName;
    console.log(`  bad verify attempt ${a}: ${rn}`);
    if(rn==='AGREE'){console.log('  >>> FAIL: rigged leader ACCEPTED — anchor did not catch it');return;}
  }
  console.log('  >>> GOOD: rigged leader never committed (validators rejected on content_hash mismatch)');
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,150)));
