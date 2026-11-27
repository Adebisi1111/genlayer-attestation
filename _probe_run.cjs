const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const code = fs.readFileSync('contracts/_probe.py','utf8');
const ABI = [{"type":"function","name":"run","stateMutability":"nonpayable","inputs":[{"name":"url","type":"string"}],"outputs":[{"name":"","type":"string"}]}];
async function fin(h,label){for(let i=0;i<150;i++){const r=await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:150});if(r&&r.resultName){console.log(`  ${label}: ${r.resultName}`);return r;}await new Promise(x=>setTimeout(x,4000));}return null;}
(async () => {
  const dh = await client.deployContract({ code });
  const dr = await fin(dh,'deploy');
  const addr = dr && dr.txDataDecoded && dr.txDataDecoded.contractAddress;
  console.log('probe addr:', addr);
  if(!addr){console.log('DEPLOY FAILED');return;}
  fs.writeFileSync('probe_addr.txt', addr);
  // A stable URL with known content. Validators must independently fetch it.
  const url = 'https://raw.githubusercontent.com/Adebisi1111/send-app/master/README.md';
  for (let a=1;a<=3;a++){
    const h = await client.writeContract({ address: addr, abi: ABI, functionName: 'run', args: [url], value: 0n, fees: FEES, gasLimit: 5000000n });
    const r = await fin(h, `run#${a}`);
    console.log(`  attempt ${a}: ${r && r.resultName}`);
  }
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,120)));
