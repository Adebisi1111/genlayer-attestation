const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
(async () => {
  const code = fs.readFileSync('contracts/attestation_noascii.py','utf8');
  const h = await client.deployContract({code});
  for(let i=0;i<120;i++){
    const r = await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:120});
    if(r&&r.resultName){
      console.log('exec:', r.txExecutionResultName);
      // dump every field that might hold the error
      for (const k of ['eqBlocksOutputs','txExecutionResult','txCalldata','txData','result','resultName','status','status_name']) {
        if (r[k]!==undefined && r[k]!==null) console.log(k+':', String(typeof r[k]==='object'?JSON.stringify(r[k]):r[k]).slice(0,200));
      }
      return;
    }
    await new Promise(x=>setTimeout(x,4000));
  }
})();
