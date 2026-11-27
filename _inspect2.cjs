const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const FEES = { feeValue: '100000000000010352' };
const B = '0x0e35231e319f9e60BfFb88bd23FE6daC455970B0';
async function fin(h){for(let i=0;i<150;i++){try{const r=await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:150});if(r&&r.resultName)return r;}catch(e){}await new Promise(x=>setTimeout(x,4000));}return null;}
const ABI2=[{"type":"function","name":"post_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"},{"name":"agent","type":"string"},{"name":"repo_url","type":"string"},{"name":"commit_hash","type":"string"},{"name":"test_command","type":"string"},{"name":"requirements","type":"string[]"},{"name":"deadline","type":"uint256"},{"name":"files","type":"string[]"},{"name":"test_results_url","type":"string"}],"outputs":[]},
{"type":"function","name":"accept_job","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]},
{"type":"function","name":"verify","stateMutability":"nonpayable","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"string"}]}];
(async () => {
  const dl = Math.floor(Date.now()/1000)+86400;
  for (const [fn,args,lbl] of [
    ['post_job',['jD',account.address,'https://github.com/Adebisi1111/send-app','master','npm test',['README.md'],dl,[],''],'post'],
    ['accept_job',['jD'],'accept'],
    ['verify',['jD'],'verify']]) {
    for(let a=1;a<=4;a++){
      try{
        const h=await client.writeContract({address:B,abi:ABI2,functionName:fn,args,value:0n,fees:FEES,gasLimit:5000000n});
        const r=await fin(h);
        if(r){console.log(`${lbl}#${a}: ${r.resultName}`);
          if(fn==='verify'&&r){console.log('CONSENSUS:', JSON.stringify(r.consensus_data||r.consensusData||{}).slice(0,1500));}
          break;}
      }catch(e){console.log(`${lbl}#${a} err: ${(e.shortMessage||e.message).slice(0,50)}`);await new Promise(x=>setTimeout(x,3000));}
    }
  }
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,120)));
