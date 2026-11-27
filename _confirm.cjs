const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
const A = '0xdF388eb93d083e07Fcf908D53c0070DFEb89fC2F';
const B = '0xd50F1a032c585314306adBe3aa987EB4a48dbfF5';
const ABI=[{"type":"function","name":"get_job","stateMutability":"view","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"any"}]},
{"type":"function","name":"get_scorecard","stateMutability":"view","inputs":[{"name":"job_id","type":"string"}],"outputs":[{"name":"","type":"any"}]}];
(async () => {
  for (const [addr,jid,label] of [[A,'jA','HONEST'],[B,'jB','RIGGED']]) {
    for (let i=0;i<8;i++){
      try {
        const j = await client.readContract({address:addr,abi:ABI,functionName:'get_job',args:[jid]});
        const jo = typeof j==='string'?JSON.parse(j):j;
        if (jo && jo.exists) {
          const sc = await client.readContract({address:addr,abi:ABI,functionName:'get_scorecard',args:[jid]});
          const so = typeof sc==='string'?JSON.parse(sc):sc;
          console.log(`${label} job: recorded=${jo.recorded} verdict=${jo.verdict} final_score=${jo.final_score}`);
          console.log(`${label} scorecard: ${JSON.stringify(so).slice(0,180)}`);
          break;
        }
      } catch(e){}
      await new Promise(x=>setTimeout(x,5000));
    }
  }
})().catch(e => console.log('FAIL:', (e.shortMessage||e.message).slice(0,120)));
