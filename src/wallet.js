import { Wallet, JsonRpcProvider, getAddress, parseEther, ZeroAddress } from 'ethers';
export const CHAIN_ID = 97n;
export const RPC = 'https://bsc-testnet-dataseed.bnbchain.org';
export const EXPLORER = 'https://testnet.bscscan.com';
export const STORAGE = 'nipay.testnet.vault.v1';
export const provider = new JsonRpcProvider(RPC);
export function checkPassword(password) {
  if (password.length < 12) throw Error('Use at least 12 characters for the vault password.');
}
export async function createVault(password) {
  checkPassword(password);
  const wallet = Wallet.createRandom();
  const encrypted = await wallet.encrypt(password);
  return {wallet, encrypted};
}
export async function unlockVault(encrypted, password) {
  return Wallet.fromEncryptedJson(encrypted,password);
}
export function transferInput(address,value) {
  const to = getAddress(address.trim());
  if(to===ZeroAddress) throw Error('The zero address is not allowed.');
  if(!/^\d+(\.\d{1,18})?$/.test(value.trim())) throw Error('Enter a positive amount (up to 18 decimals).');
  const amount = parseEther(value.trim());
  if(amount<=0n) throw Error('Amount must be greater than zero.');
  return {to,value:amount};
}
export async function checkNetwork(rpc=provider){
  const actual=await rpc.getNetwork();
  if(actual.chainId!==CHAIN_ID) throw Error('Wrong network. Only BNB Smart Chain Testnet is enabled.');
}
export async function prepareTransfer(wallet,address,amount,rpc=provider){
  await checkNetwork(rpc);
  const tx=transferInput(address,amount);
  const gasLimit=await rpc.estimateGas({...tx,from:wallet.address});
  const {gasPrice}=await rpc.getFeeData();
  if(gasPrice==null) throw Error('Network fee unavailable.');
  const fee=gasPrice*gasLimit;
  if(await rpc.getBalance(wallet.address)<tx.value+fee) throw Error('Not enough test BNB to cover amount and fee.');
  return {...tx,gasLimit,gasPrice,chainId:CHAIN_ID, type:0};
}
