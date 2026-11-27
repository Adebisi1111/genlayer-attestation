import { createClient, createAccount } from 'genlayer-js';
import { studioDevnet } from 'genlayer-js/chains';
import { readFileSync } from 'fs';
let PK = readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: studioDevnet, account });
const code = readFileSync('contracts/_sdprobe.py','utf8');
(async () => {
  try {
    let fees;
    try { const est = await createClient({ chain: studioDevnet }).estimateTransactionFees({}); fees = { distribution: est.distribution, feeValue: est.feeValue }; }
    catch(e){ fees = { feeValue: '100000000000010352' }; }
    console.log('submitting deploy...');
    const h = await client.deployContract({ code, fees });
    console.log('deploy tx:', h);
    // poll longer, print each status
    for (let i=0;i<60;i++){
      try {
        const r = await client.waitForTransactionReceipt({ hash: h, waitUntil: 'finalized', retries: 5 });
        console.log(`poll ${i}: status=${r&&r.status_name} result=${r&&r.resultName} exec=${r&&r.txExecutionResultName} addr=${r&&r.txDataDecoded&&r.txDataDecoded.contractAddress}`);
        if (r && r.resultName) return;
      } catch(e){ console.log(`poll ${i}: err ${(e.shortMessage||e.message).slice(0,60)}`); }
      await new Promise(x=>setTimeout(x,5000));
    }
    console.log('no result after 5min');
  } catch(e){ console.log('ERR:', (e.shortMessage||e.message).slice(0,150)); }
})();
