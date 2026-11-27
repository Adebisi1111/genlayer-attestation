const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
(async () => {
  // minimal known-good contract: ClaimGate's tiny probe equivalent
  const code = '# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }\nimport genlayer as gl\n\nclass C(gl.Contract):\n    s: str\n    def __init__(self):\n        self.s = "hi"\n    @gl.public.view\n    def get(self) -> str:\n        return self.s\n';
  try {
    const h = await client.deployContract({code});
    for(let i=0;i<90;i++){
      const r = await client.waitForTransactionReceipt({hash:h,waitUntil:'finalized',retries:90});
      if(r&&r.resultName){ console.log('MINIMAL deploy exec:', r.txExecutionResultName, '| addr:', r.txDataDecoded&&r.txDataDecoded.contractAddress); return; }
      await new Promise(x=>setTimeout(x,4000));
    }
  } catch(e){ console.log('ERR:', (e.shortMessage||e.message).slice(0,100)); }
})();
