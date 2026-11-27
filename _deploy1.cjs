const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
(async () => {
  const code = fs.readFileSync('contracts/attestation.py','utf8');
  console.log('bytes:', code.length);
  try {
    const h = await client.deployContract({code});
    console.log('deploy tx:', h);
    for(let i=0;i<120;i++){
      const r = await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:120});
      if(r&&r.resultName){
        console.log('deploy exec:', r.txExecutionResultName, '| resultName:', r.resultName);
        console.log('addr:', r.txDataDecoded && r.txDataDecoded.contractAddress);
        console.log('eqOut:', (r.eqBlocksOutputs||'').slice(0,80));
        return;
      }
      await new Promise(x=>setTimeout(x,4000));
    }
  } catch(e){ console.log('DEPLOY ERR:', (e.shortMessage||e.message).slice(0,150)); }
})();
