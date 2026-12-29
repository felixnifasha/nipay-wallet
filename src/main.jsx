import React,{useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {formatEther,formatUnits} from 'ethers';
import QRCode from 'qrcode';
import {CHAINS,getChain,BSC_USDT} from './chains.js';
import {createVault,unlockVault,prepareTransfer,broadcastTest,checkNetwork,makeProvider,readToken,validAddress,STORAGE} from './wallet.js';
import './style.css';

function App(){
 const [vault,setVault]=useState(()=>localStorage.getItem(STORAGE)),[wallet,setWallet]=useState(null),[pass,setPass]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[id,setId]=useState(97),[balance,setBalance]=useState(null),[view,setView]=useState('portfolio'),[qr,setQr]=useState(''),[watch,setWatch]=useState(''),[watchInput,setWatchInput]=useState(''),[tokenInput,setTokenInput]=useState(''),[token,setToken]=useState(null),[to,setTo]=useState(''),[amount,setAmount]=useState(''),[asset,setAsset]=useState('native'),[quote,setQuote]=useState(null),[confirm,setConfirm]=useState(false),[history,setHistory]=useState([]),[restore,setRestore]=useState(null),[ack,setAck]=useState(false),[showBackup,setShowBackup]=useState(false),[reload,setReload]=useState(0);
 const chain=getChain(id),rpc=useMemo(()=>makeProvider(id),[id]),address=chain.testnet?wallet?.address:watch;
 function resetForm(){setTo('');setAmount('');setQuote(null);setConfirm(false);setAsset('native');}
 function lock(){setWallet(null);setPass('');setRestore(null);setShowBackup(false);setView('portfolio');resetForm();}
 function changeChain(next){setId(Number(next));setBalance(null);setToken(null);setTokenInput('');setQr('');setNotice('');setView('portfolio');resetForm();}
 useEffect(()=>()=>rpc.destroy(),[rpc]);
 useEffect(()=>{
  let live=true;setBalance(null);setToken(null);setQr('');setHistory([]);
  if(!address)return;
  (async()=>{try{await checkNetwork(rpc,id);const b=await rpc.getBalance(address);if(live)setBalance(b);}catch{if(live)setNotice('RPC unavailable or wrong network. Try refreshing.');}})();
  if(chain.testnet){QRCode.toDataURL(address,{width:220,margin:2}).then(q=>live&&setQr(q)).catch(()=>{});try{setHistory(JSON.parse(localStorage.getItem('nipay.history.'+id+'.'+address)||'[]'));}catch{}}
  if(id===56)readToken(rpc,id,BSC_USDT,address).then(t=>live&&setToken(t)).catch(()=>{});
  return()=>{live=false};
 },[address,id,rpc,reload]);
 useEffect(()=>{
  if(!wallet||busy)return;
  let timer;const reset=()=>{clearTimeout(timer);timer=setTimeout(lock,300000)};
  const onVisibility=()=>{if(document.hidden)lock()};
  reset();window.addEventListener('pointerdown',reset);window.addEventListener('keydown',reset);document.addEventListener('visibilitychange',onVisibility);
  return()=>{clearTimeout(timer);window.removeEventListener('pointerdown',reset);window.removeEventListener('keydown',reset);document.removeEventListener('visibilitychange',onVisibility);};
 },[wallet,busy]);
 async function enter(e){
  e.preventDefault();setBusy(true);setNotice('');
  try{if(vault||restore){const encrypted=vault||restore;const w=await unlockVault(encrypted,pass);if(!vault){localStorage.setItem(STORAGE,encrypted);setVault(encrypted)}setWallet(w)}else{if(!ack)throw Error('Confirm test-only use.');const r=await createVault(pass);localStorage.setItem(STORAGE,r.encrypted);setVault(r.encrypted);setWallet(r.wallet);setNotice('Download your encrypted backup in Settings.')}setPass('');setRestore(null)}
  catch(e){setNotice(vault||restore?'Unable to unlock the encrypted test backup.':e.message)}finally{setBusy(false)}
 }
 async function readBackup(e){try{const file=e.target.files?.[0];if(!file)return;if(file.size>100000)throw Error();const data=await file.text(),j=JSON.parse(data);if(j.version!==3||!(j.crypto||j.Crypto))throw Error();setRestore(data);setNotice('Enter the password for this test backup.')}catch{setNotice('Invalid encrypted JSON backup.')}}
 function download(){const url=URL.createObjectURL(new Blob([vault],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='nipay-testnet.keystore.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
 async function copy(text){try{await navigator.clipboard.writeText(text);setNotice('Copied.')}catch{setNotice('Select and copy the displayed text.');}}
 async function addToken(e){e.preventDefault();if(!address)return;setBusy(true);setNotice('');try{setToken(await readToken(rpc,id,tokenInput,address));setAsset('native')}catch(e){setNotice(e.shortMessage||e.message)}finally{setBusy(false)}}
 async function review(e){e.preventDefault();setBusy(true);setNotice('');setConfirm(false);setQuote(null);try{setQuote(await prepareTransfer(wallet,id,to,amount,asset==='token'?token.address:null,rpc))}catch(e){setNotice(e.shortMessage||e.message)}finally{setBusy(false)}}
 async function send(){if(!confirm||!quote||busy||!chain.testnet)return;setBusy(true);setNotice('');
  try{const next=await prepareTransfer(wallet,id,quote.recipient,quote.amount,quote.token?.address||null,rpc);
   if(next.request.gasLimit*next.request.gasPrice>quote.request.gasLimit*quote.request.gasPrice||next.request.data!==quote.request.data||next.request.value!==quote.request.value){setQuote(next);setConfirm(false);setNotice('Quote changed. Review again.');return}
   const result=await broadcastTest(wallet,next,rpc);
   const entry={hash:result.hash,amount:quote.amount,symbol:quote.token?.symbol||chain.symbol,to:quote.recipient};
   const entries=[entry,...history];setHistory(entries);localStorage.setItem('nipay.history.'+id+'.'+address,JSON.stringify(entries));setView('activity');resetForm();setNotice('Broadcast to testnet. Verify confirmation on explorer.');setReload(n=>n+1);
  }catch(e){setNotice(e.shortMessage||e.message)}finally{setBusy(false)}
 }
 function tab(v){setView(v);resetForm();setShowBackup(false);}
 return <main className="layout"><header><a className="brand" href="./"><span className="mark">N</span><div>NiPay<span>WALLET</span></div></a><span className="network"><i/>{chain.testnet?'Testnet':'Watch-only'}</span>{wallet&&<button className="ghost" disabled={busy} onClick={lock}>Lock</button>}</header>
 <div className="warning">UNAUDITED PREVIEW · Use test funds only. Mainnet is watch-only; never deposit real funds in this test wallet.</div>
 <label className="chain-select">Blockchain<select value={id} disabled={busy} onChange={e=>changeChain(e.target.value)}>{CHAINS.map(c=><option key={c.id} value={c.id}>{c.name}{c.testnet?'':' · Watch-only'}</option>)}</select></label>
 {!chain.testnet&&<section className="panel"><h2>Watch a public address</h2><p>View native coins and token balances. No private key, signing or sending.</p><form onSubmit={e=>{e.preventDefault();try{setWatch(validAddress(watchInput));setNotice('');setReload(n=>n+1)}catch{setNotice('Enter a valid public address.')}}}><label>Public address<input value={watchInput} onChange={e=>setWatchInput(e.target.value)} placeholder="0x…" required/></label><button className="primary">View balances</button></form></section>}
 {chain.testnet&&!wallet?<section className="welcome panel"><span className="eyebrow">YOUR KEYS. YOUR WALLET.</span><h1>{vault||restore?'Unlock wallet':'Your Web3 wallet.'}</h1><p>Create an encrypted wallet for EVM test networks.</p><form onSubmit={enter}><label>Vault password<input type="password" autoComplete={vault||restore?'current-password':'new-password'} value={pass} onChange={e=>setPass(e.target.value)} required minLength={vault||restore?1:12}/></label>{!vault&&!restore&&<label className="check"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/>This wallet will hold test funds only.</label>}<button disabled={busy} className="primary">{busy?'Please wait…':vault||restore?'Unlock wallet':'Create test wallet'}</button></form>{!vault&&!restore&&<label className="file">Restore encrypted test backup<input type="file" accept=".json,application/json" onChange={readBackup}/></label>}{restore&&<button className="ghost" onClick={()=>setRestore(null)}>Cancel restore</button>}</section>:address&&<>
 <section className="panel hero"><div className="eyebrow">{chain.name.toUpperCase()}</div><h1>{balance===null?'—':formatEther(balance)} <small>{chain.symbol}</small></h1><div className="address"><span>{address}</span><button className="ghost" onClick={()=>copy(address)}>Copy</button></div><div className="actions">{chain.testnet&&<><button disabled={busy} onClick={()=>tab('send')}>↗ Send</button><button disabled={busy} onClick={()=>tab('receive')}>↙ Receive</button></>}<button disabled={busy} onClick={()=>setReload(n=>n+1)}>↻ Refresh</button></div></section>
 <nav>{(chain.testnet?['portfolio','activity','settings']:['portfolio']).map(v=><button key={v} className={view===v?'active':''} onClick={()=>tab(v)} disabled={busy}>{v}</button>)}</nav>
 <section className="panel content">
 {view==='portfolio'&&<><h2>Assets</h2><div className="asset"><span className="coin">◆</span><div><strong>{chain.symbol}</strong><p>{chain.name}</p></div><b>{balance===null?'—':formatEther(balance)}</b></div>{token&&<div className="asset"><span className="coin">T</span><div><strong>{token.symbol}</strong><p className="address">{token.address}</p></div><b>{formatUnits(token.balance,token.decimals)}</b></div>}<form onSubmit={addToken}><label>ERC-20 / BEP-20 contract address<input value={tokenInput} onChange={e=>setTokenInput(e.target.value)} placeholder="0x…" required/></label><button className="ghost" disabled={busy}>Load token balance</button></form><p className="muted">Token identity is determined by its contract address, not its symbol. Confirm contract independently.</p></>}
 {view==='receive'&&chain.testnet&&<><h2>Receive {chain.symbol}</h2><p>Testnet chain {id} only.</p>{qr&&<img className="qr" src={qr} alt="Receive address QR"/>}<p className="address">{address}</p><button className="primary" onClick={()=>copy(address)}>Copy address</button><a href={chain.explorer+'/address/'+address} target="_blank" rel="noreferrer">Open explorer</a></>}
 {view==='send'&&chain.testnet&&<><h2>Send test funds</h2><form onSubmit={review}><label>Asset<select value={asset} disabled={busy||!!quote} onChange={e=>setAsset(e.target.value)}><option value="native">{chain.symbol}</option>{token&&<option value="token">{token.symbol} · {token.address.slice(0,10)}…</option>}</select></label><label>Recipient<input required value={to} disabled={busy||!!quote} onChange={e=>setTo(e.target.value)} placeholder="0x…"/></label><label>Amount<input required inputMode="decimal" value={amount} disabled={busy||!!quote} onChange={e=>setAmount(e.target.value)}/></label>{!quote&&<button className="primary" disabled={busy}>Review test transfer</button>}</form>{quote&&<div className="review"><p>{chain.name} · {id}</p><p className="address">Recipient: {quote.recipient}</p>{quote.token&&<p className="address">Contract: {quote.token.address}</p>}<p>{quote.amount} {quote.token?.symbol||chain.symbol}</p><p>Estimated execution gas: {formatEther(quote.request.gasLimit*quote.request.gasPrice)} {chain.symbol}. L2 data fees may be additional.</p><label className="check"><input type="checkbox" checked={confirm} disabled={busy} onChange={e=>setConfirm(e.target.checked)}/>I verify the network, recipient and amount.</label><button className="primary" disabled={!confirm||busy} onClick={send}>Confirm test transfer</button><button disabled={busy} className="ghost" onClick={()=>{setQuote(null);setConfirm(false)}}>Cancel</button></div>}</>}
 {view==='activity'&&<><h2>Submitted transfers</h2>{history.length?history.map(t=><a key={t.hash} className="asset" href={chain.explorer+'/tx/'+t.hash} target="_blank" rel="noreferrer"><span className="coin">↗</span><div><strong>{t.amount} {t.symbol}</strong><p>{t.to.slice(0,12)}… · Check status</p></div></a>):<p>No locally submitted transactions.</p>}</>}
 {view==='settings'&&<><h2>Encrypted backup</h2><p>Save the encrypted JSON and keep your password separately. Do not share them. Only use test wallets.</p><button className="primary" onClick={download}>Download backup (web)</button><button className="ghost" onClick={()=>setShowBackup(!showBackup)}>{showBackup?'Hide':'Show'} encrypted JSON</button>{showBackup&&<><textarea readOnly value={vault} rows={5} aria-label="Encrypted backup JSON"/><button className="ghost" onClick={()=>copy(vault)}>Copy encrypted JSON</button></>}<button className="ghost" onClick={lock}>Lock wallet</button></>}
 </section></>}
 {notice&&<div role="status" className="notice">{notice}</div>}<footer>NiPay Wallet · v0.2.0 · 14 EVM networks · Test-only</footer></main>;
}
createRoot(document.getElementById('root')).render(<App/>);
