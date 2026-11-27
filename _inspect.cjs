const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const B = '0x0e35231e319f9e60BfFb88bd23FE6daC455970B0'; // bad-leader contract
const ABI=[{"type":"function","name":"verify","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]}];
(async () => {
  // job jB was already verified+committed. Post a NEW job and verify, then read the receipt.
  const ABI2=[{"type":"function","name":"post_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"},{"name":"agent","type":"string"},{"name":"repo_url","type":"string"},{"name":"commit_hash","type":"string"},{"name":"test_command","type":"string"},{"name":"requirements","type":"string[]"},{"name":"deadline","type":"uint256"},{"name":"files","type":"string[]"},{"name":"test_results_url","type":"string"}],"outputs":[]},
  {"type":"function","name":"accept_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]}];
  const dl = Math.floor(Date.now()/1000)+86400;
  const ph = await client.writeContract({address:B,abi:ABI2,functionName:'post_job',args:['jC',account.address,'https://github.com/Adebisi1111/send-app','master','npm test',['README.md'],dl,[],''],value:0n,fees:FEES,gasLimit:5000000n});
  await client.waitForTransactionReceipt({hash:ph,waitUntil:'finalized',retries:150});
  const ah = await client.writeContract({address:B,abi:ABI2,functionName:'accept_job',args:['jC'],value:0n,fees:FEES,gasLimit:5000000n});
  await client.waitForTransactionReceipt({hash:ah,waitUntil:'finalized',retries:150});
  const vh = await client.writeContract({address:B,abi:ABI,functionName:'verify',args:['jC'],value:0n,fees:FEES,gasLimit:5000000n});
  const r = await client.waitForTransactionReceipt({hash:vh,waitUntil:'finalized',retries:150});
  console.log('verify result:', r.resultName);
  // dump the full consensus_data to see validator votes
  console.log('CONSENSUS_DATA:', JSON.stringify(r.consensus_data||r.consensusData||{}, null, 1).slice(0,2000));
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,150)));
