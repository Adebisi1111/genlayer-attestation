// Match the proven Studio-dev deploy pattern exactly: code as Uint8Array bytes,
// fees from estimateTransactionFees({}) with both distribution and feeValue.
import { createClient, createAccount } from 'genlayer-js';
import { studioDevnet } from 'genlayer-js/chains';
import { readFileSync } from 'fs';
let PK = readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: studioDevnet, account });
const CONTRACT = '/home/administrator/attestation/contracts/_sdprobe.py';
async function fin(h){for(let i=0;i<300;i++){try{const r=await client.waitForTransactionReceipt({hash:h,waitUntil:'decided',retries:300,interval:3000,fullTransaction:true});if(r&&r.resultName)return r;}catch(e){}await new Promise(x=>setTimeout(x,4000));}return null;}
async function main(){
  const code = readFileSync(CONTRACT);
  console.log('Contract bytes:', code.length);
  const fees = await createClient({ chain: studioDevnet }).estimateTransactionFees({});
  console.log('feeValue:', String(fees.feeValue));
  const tx = await client.deployContract({ code: new Uint8Array(code), args: [], fees: { distribution: fees.distribution, feeValue: fees.feeValue } });
  console.log('Deploy TX:', tx);
  const receipt = await fin(tx);
  console.log('Receipt status:', receipt && receipt.status);
  const ca = receipt && (receipt.data && receipt.data.contract_address || receipt.contract_address);
  console.log('Contract address:', ca);
  // read leader execution from explorer
  try {
    const r = await fetch(`https://explorer-studio-dev.genlayer.com/api/transactions/${tx}`);
    const j = await r.json();
    const lr = j && j.transaction && j.transaction.consensus_data && j.transaction.consensus_data.leader_receipt;
    const e = Array.isArray(lr) ? lr[0] : lr;
    console.log('Leader execution:', e && e.execution_result);
    if (ca) {
      // now call run() to test the custom validator
      const ABI=[{"type":"function","name":"run","stateMutability":"nonpayable","inputs":[{"name":"url","type":"string"}],"outputs":[{"name":"","type":"string"}]}];
      const wfees = await createClient({ chain: studioDevnet }).estimateTransactionFees({});
      const wh = await client.writeContract({ address: ca, abi: ABI, functionName: 'run', args: ['https://example.com'], value: 0n, fees: { distribution: wfees.distribution, feeValue: wfees.feeValue } });
      const wr = await fin(wh);
      console.log('run receipt status:', wr && wr.status);
      try { const r2 = await fetch(`https://explorer-studio-dev.genlayer.com/api/transactions/${wh}`); const j2 = await r2.json(); const lr2 = j2.transaction.consensus_data.leader_receipt; const e2 = Array.isArray(lr2)?lr2[0]:lr2; console.log('run Leader execution:', e2 && e2.execution_result, '| votes:', JSON.stringify(j2.transaction.consensus_data).slice(0,200)); } catch(e){ console.log('run exec unavailable'); }
    }
  } catch(e){ console.log('explorer err:', e.message); }
}
main().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
