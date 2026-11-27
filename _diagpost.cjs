const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const A = fs.readFileSync('main_addr.txt','utf8').trim();
const ABI=[{"type":"function","name":"post_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"},{"name":"agent","type":"string"},{"name":"repo_url","type":"string"},{"name":"commit_hash","type":"string"},{"name":"test_command","type":"string"},{"name":"requirements","type":"string[]"},{"name":"deadline","type":"uint256"},{"name":"files","type":"string[]"},{"name":"test_results_url","type":"string"}],"outputs":[]}];
(async () => {
  const dl = Math.floor(Date.now()/1000)+86400;
  try {
    const h = await client.writeContract({ address: A, abi: ABI, functionName: 'post_job', args: ['j1', account.address, 'https://github.com/Adebisi1111/send-app','master','npm test',['README.md'],dl,[],''], value: 0n, fees: FEES, gasLimit: 5000000n });
    console.log('sent', h);
    const r = await client.waitForTransactionReceipt({ hash: h, waitUntil: 'finalized', retries: 120 });
    console.log('result:', r.resultName, '| consensus_data:', JSON.stringify(r.consensus_data||{}).slice(0,400));
  } catch(e) {
    console.log('ERR:', (e.shortMessage||e.message).slice(0,200));
    if (e.cause) console.log('cause:', String(e.cause).slice(0,200));
  }
})();
