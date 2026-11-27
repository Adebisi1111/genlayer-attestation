const gpath = '/home/administrator/node_modules';
const { createClient, createAccount, chains } = require(gpath + '/genlayer-js');
const fs = require('fs');
let PK = fs.readFileSync('/tmp/oracle_pk.txt','utf8').trim(); if(!PK.startsWith('0x')) PK='0x'+PK;
const account = createAccount(PK);
const client = createClient({ chain: chains.testnetBradbury, account });
(async () => {
  // get the latest tx hash from account nonce trail: use getTransactionReceipt keys dump
  const B = '0x0e35231e319f9e60BfFb88bd23FE6daC455970B0';
  // list recent txs to the contract via the client's low-level request
  const rpc = client.request ? client.request : null;
  // Fall back: fetch raw receipt of the verify tx we just made by re-deriving from logs
  try {
    const latest = await client.getBlockNumber();
    console.log('latest block:', latest);
  } catch(e){ console.log('bn err', (e.shortMessage||e.message).slice(0,60)); }
})();
