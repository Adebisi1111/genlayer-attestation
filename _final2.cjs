const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const me = account.address;
async function fin(h,label){for(let i=0;i<150;i++){try{const r=await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:150});if(r&&r.resultName){console.log(`  ${label}: ${r.resultName}`);return r;}}catch(e){}await new Promise(x=>setTimeout(x,4000));}return null;}
async function wretry(addr,fn,args,label){for(let a=1;a<=4;a++){try{const h=await client.writeContract({address:addr,abi:ABI,functionName:fn,args:args||[],value:0n,fees:FEES,gasLimit:5000000n});const r=await fin(h,`${label}#${a}`);if(r&&r.resultName)return r;}catch(e){console.log(`  ${label}#${a} send-err: ${(e.shortMessage||e.message).slice(0,50)}`);await new Promise(x=>setTimeout(x,3000));}}return null;}
async function deploy(fn){const code=fs.readFileSync(fn,'utf8');const dr=await fin(await client.deployContract({code}),'deploy '+fn);return dr&&dr.txDataDecoded&&dr.txDataDecoded.contractAddress;}
const ABI=[{"type":"function","name":"register","stateMutability":"nonpayable","inputs":[],"outputs":[]},
{"type":"function","name":"post_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"},{"name":"agent","type":"string"},{"name":"repo_url","type":"string"},{"name":"commit_hash","type":"string"},{"name":"test_command","type":"string"},{"name":"requirements","type":"string[]"},{"name":"deadline","type":"uint256"},{"name":"files","type":"string[]"},{"name":"test_results_url","type":"string"}],"outputs":[]},
{"type":"function","name":"accept_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]},
{"type":"function","name":"verify","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]}];
async function w(addr,fn,args){return await client.writeContract({address:addr,abi:ABI,functionName:fn,args:args||[],value:0n,fees:FEES,gasLimit:5000000n});}
(async () => {
  const dl = Math.floor(Date.now()/1000)+86400;
  console.log('=== A: anchored main, honest workflow ===');
  const A = await deploy('contracts/attestation.py');
  console.log('  main addr:', A); if(!A) return;
  fs.writeFileSync('main_addr.txt', A);
  await wretry(A,'register',[],'register');
  await wretry(A,'post_job',['jA',me,'https://github.com/Adebisi1111/send-app','master','npm test',['README.md'],dl,[],''],'post_job');
  await wretry(A,'accept_job',['jA'],'accept_job');
  const va = await wretry(A,'verify',['jA'],'verify(honest)');
  console.log('  HONEST verify:', va && va.resultName);

  console.log('=== B: bad-leader (FAIL + bogus hash) must be REJECTED ===');
  const B = await deploy('contracts/attestation_badleader3.py');
  console.log('  badleader addr:', B); if(!B) return;
  await wretry(B,'register',[],'register');
  await wretry(B,'post_job',['jB',me,'https://github.com/Adebisi1111/send-app','master','npm test',['README.md'],dl,[],''],'post_job');
  await wretry(B,'accept_job',['jB'],'accept_job');
  let accepted=false;
  for(let a=1;a<=4;a++){
    const vb = await wretry(B,'verify',['jB'],`verify(bad)`);
    const rn = vb && vb.resultName;
    if(rn==='AGREE'){accepted=true;break;}
  }
  console.log(accepted ? '  >>> FAIL: rigged leader ACCEPTED' : '  >>> GOOD: rigged leader never committed — anchor rejected it');
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,150)));
