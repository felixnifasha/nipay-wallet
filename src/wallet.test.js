import test from 'node:test';
import assert from 'node:assert/strict';
import ganache from 'ganache';
import solc from 'solc';
import {Wallet,JsonRpcProvider,ContractFactory,parseEther,parseUnits} from 'ethers';
import {CHAINS,getChain} from './chains.js';
import {createVault,unlockVault,transferInput,checkNetwork,prepareTransfer,broadcastTest,readToken} from './wallet.js';
test('all 14 chains have unique IDs and explicit testnet status',()=>{
 assert.equal(CHAINS.length,14);assert.equal(new Set(CHAINS.map(c=>c.id)).size,14);assert.equal(CHAINS.filter(c=>c.testnet).length,7);assert.throws(()=>getChain(999999));
});
test('encrypted vault roundtrip and incorrect password',async()=>{
 const {wallet,encrypted}=await createVault('long-test-only-password');assert.ok(!encrypted.includes(wallet.privateKey.slice(2)));assert.equal((await unlockVault(encrypted,'long-test-only-password')).address,wallet.address);await assert.rejects(unlockVault(encrypted,'incorrect'));
});
test('validation and network guards',async()=>{
 const to=Wallet.createRandom().address;assert.equal(transferInput(to,'0.2').value,parseEther('0.2'));for(const v of ['0','-1','1e2','1.0000000000000000001'])assert.throws(()=>transferInput(to,v));assert.throws(()=>transferInput('0x0000000000000000000000000000000000000000','1'));await assert.rejects(checkNetwork({getNetwork:async()=>({chainId:56n})},97));await assert.rejects(prepareTransfer(Wallet.createRandom(),56,to,'1',null,{}),/Mainnet/);
});
test('local blockchain: native transfer, BEP20 transfer, receipts, balances and wrong-chain rejection',async()=>{
 const server=ganache.server({chain:{chainId:97,hardfork:'shanghai'},wallet:{totalAccounts:3},logging:{quiet:true}});
 await server.listen(0);const rpc=new JsonRpcProvider('http://127.0.0.1:'+server.address().port,undefined,{cacheTimeout:-1,batchMaxCount:1});
 try{
  const accounts=Object.entries(server.provider.getInitialAccounts());const sender=new Wallet(accounts[0][1].secretKey,rpc),recipient=accounts[1][0];
  const before=await rpc.getBalance(recipient);const native=await prepareTransfer(sender,97,recipient,'0.1',null,rpc);
  assert.equal((await (await broadcastTest(sender,native,rpc)).wait()).status,1);assert.equal(await rpc.getBalance(recipient),before+parseEther('0.1'));
  const input={language:'Solidity',sources:{'Token.sol':{content:'pragma solidity ^0.8.0; contract Token { string public symbol="TEST"; uint8 public decimals=6; mapping(address=>uint256) public balanceOf; constructor(){balanceOf[msg.sender]=100000000;} function transfer(address to,uint256 n) external returns(bool){require(balanceOf[msg.sender]>=n);balanceOf[msg.sender]-=n;balanceOf[to]+=n;return true;} }'}},settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode']}}}};
  const compiled=JSON.parse(solc.compile(JSON.stringify(input))).contracts['Token.sol'].Token;
  const contract=await new ContractFactory(compiled.abi,compiled.evm.bytecode.object,sender).deploy();await contract.waitForDeployment();const address=await contract.getAddress();
  const quote=await prepareTransfer(sender,97,recipient,'1.25',address,rpc);assert.equal((await (await broadcastTest(sender,quote,rpc)).wait()).status,1);
  const token=await readToken(rpc,97,address,recipient);assert.equal(token.balance,parseUnits('1.25',6));assert.equal(token.symbol,'TEST');
  await assert.rejects(prepareTransfer(sender,97,recipient,'99999999',address,rpc));await assert.rejects(prepareTransfer(sender,11155111,recipient,'0.1',null,rpc),/Wrong network/);
 }finally{rpc.destroy();await server.close()}
});
