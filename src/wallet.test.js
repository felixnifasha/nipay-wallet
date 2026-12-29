import test from 'node:test';
import assert from 'node:assert/strict';
import {Wallet, parseEther} from 'ethers';
import {createVault,unlockVault,transferInput,checkNetwork,prepareTransfer} from './wallet.js';
test('encrypted vault roundtrip',async()=>{
  const {wallet,encrypted}=await createVault('long-test-only-password');
  assert.ok(!encrypted.includes(wallet.privateKey.slice(2)));
  assert.equal((await unlockVault(encrypted,'long-test-only-password')).address,wallet.address);
  await assert.rejects(unlockVault(encrypted,'not-the-password'));
});
test('validates transfers and chain',async()=>{
 const to=Wallet.createRandom().address;
 const w=Wallet.createRandom();
 assert.equal(transferInput(to,'0.2').value,parseEther('0.2'));
 for(const val of ['0','-1','1e2','1.0000000000000000001'])assert.throws(()=>transferInput(to,val));
 assert.throws(()=>transferInput('0x0000000000000000000000000000000000000000','1'));
 await assert.rejects(checkNetwork({getNetwork:async()=>({chainId:56n})}));
 const rpc={getNetwork:async()=>({chainId:97n}),estimateGas:async()=>21000n,getFeeData:async()=>({gasPrice:1000000000n}),getBalance:async()=>parseEther('1')};
 assert.equal((await prepareTransfer(w,to,'0.2',rpc)).chainId,97n);
 await assert.rejects(prepareTransfer(w,to,'2',rpc));
});
