import {CHAINS} from '../src/chains.js';
const results=await Promise.all(CHAINS.map(async c=>{
 try {const r=await fetch(c.rpc,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_chainId',params:[]}),signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(BigInt(j.result)!==BigInt(c.id))throw Error('Wrong chain ID');return {name:c.name,status:'OK'};}
 catch(e){return {name:c.name,status:'FAIL',reason:e.message};}
}));
console.table(results);
if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
