import { Wallet, JsonRpcProvider, getAddress, parseUnits, ZeroAddress, Contract, Interface, FetchRequest } from 'ethers';
import {getChain} from './chains.js';
export const STORAGE='nipay.testnet.vault.v1';
const ABI=['function symbol() view returns (string)','function decimals() view returns (uint8)','function balanceOf(address) view returns (uint256)','function transfer(address,uint256) returns (bool)'];
export const tokenInterface=new Interface(ABI);
export function makeProvider(id){const request=new FetchRequest(getChain(id).rpc);request.timeout=12000;return new JsonRpcProvider(request,undefined,{batchMaxCount:1});}
export async function createVault(password){
 if(password.length<12)throw Error('Use at least 12 characters.');
 const wallet=Wallet.createRandom();return {wallet,encrypted:await wallet.encrypt(password)};
}
export async function unlockVault(encrypted,password){return Wallet.fromEncryptedJson(encrypted,password);}
export function validAddress(address){const a=getAddress(address.trim());if(a===ZeroAddress)throw Error('Zero address not allowed.');return a;}
export function transferInput(address,value,decimals=18){
 const to=validAddress(address);
 if(!/^\d+(\.\d+)?$/.test(value.trim())||value.length>100)throw Error('Enter a positive decimal amount.');
 const amount=parseUnits(value.trim(),decimals);
 if(amount<=0n)throw Error('Amount must be greater than zero.');return {to,value:amount};
}
export async function checkNetwork(rpc,id){if((await rpc.getNetwork()).chainId!==BigInt(getChain(id).id))throw Error('Wrong network.');}
export async function readToken(rpc,id,contract,owner){
 await checkNetwork(rpc,id);const address=validAddress(contract);
 if(await rpc.getCode(address)==='0x')throw Error('Token contract not found on this chain.');
 const token=new Contract(address,ABI,rpc);
 const [symbol,rawDecimals,balance]=await Promise.all([token.symbol(),token.decimals(),token.balanceOf(validAddress(owner))]);
 const decimals=Number(rawDecimals);
 if(decimals>36||typeof symbol!=='string'||!symbol.length||symbol.length>32)throw Error('Unsupported token metadata.');
 return {address,symbol,decimals,balance};
}
export async function prepareTransfer(wallet,id,recipient,amount,contract=null,rpc=makeProvider(id)){
 const chain=getChain(id);
 if(!chain.testnet)throw Error('Mainnet transfers are disabled.');
 await checkNetwork(rpc,id);
 let request,token=null;
 if(contract){
  token=await readToken(rpc,id,contract,wallet.address);
  const input=transferInput(recipient,amount,token.decimals);
  if(input.value>token.balance)throw Error('Insufficient test token balance.');
  const data=tokenInterface.encodeFunctionData('transfer',[input.to,input.value]);
  const returned=await rpc.call({to:token.address,data,from:wallet.address});
  if(returned!=='0x'&&!tokenInterface.decodeFunctionResult('transfer',returned)[0])throw Error('Token transfer simulation failed.');
  request={to:token.address,value:0n,data};
 }else{request=transferInput(recipient,amount);}
 const gasLimit=await rpc.estimateGas({...request,from:wallet.address});
 const {gasPrice}=await rpc.getFeeData();
 if(gasPrice==null||gasPrice<0n)throw Error('Network fee unavailable.');
 if(await rpc.getBalance(wallet.address)<request.value+gasLimit*gasPrice)throw Error('Insufficient native test coins to cover amount and fee.');
 return {request:{...request,gasLimit,gasPrice,chainId:BigInt(id),type:0},token,recipient:validAddress(recipient),amount,chainId:id};
}
export async function broadcastTest(wallet,quote,rpc=makeProvider(quote.chainId)){
 if(!getChain(quote.chainId).testnet||quote.request.chainId!==BigInt(quote.chainId))throw Error('Mainnet transfers are disabled.');
 await checkNetwork(rpc,quote.chainId);
 return wallet.connect(rpc).sendTransaction(quote.request);
}
