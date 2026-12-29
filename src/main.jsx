import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {formatEther} from 'ethers';
import QRCode from 'qrcode';
import {createVault,unlockVault,prepareTransfer,checkNetwork,provider,STORAGE,EXPLORER} from './wallet.js';
import './style.css';

function App(){
  const [vault,setVault]=useState(()=>localStorage.getItem(STORAGE));
  const [wallet,setWallet]=useState(null);
  const [pass,setPass]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [balance,setBalance]=useState(null);
  const [qr,setQr]=useState('');
  const [view,setView]=useState('portfolio');
  const [to,setTo]=useState('');
  const [amount,setAmount]=useState('');
  const [tx,setTx]=useState(null);
  const [history,setHistory]=useState([]);
  const [restore,setRestore]=useState(null);
  const [backupAck,setBackupAck]=useState(false);
  const [confirmed,setConfirmed]=useState(false);
  const address=wallet?.address;
  function lock(){
    setWallet(null);setPass('');setQr('');setBalance(null);setTx(null);setTo('');setAmount('');setView('portfolio');setConfirmed(false);setRestore(null);setNotice('');setHistory([]);
  }
  async function refresh(w=wallet){
    if(!w)return;
    try{await checkNetwork();setBalance(await provider.getBalance(w.address));}
    catch{setBalance(null);setNotice('Cannot reach BNB testnet. Try refreshing.');}
  }
  useEffect(()=>{
    if(!address)return;
    let active=true;
    QRCode.toDataURL(address,{width:220,margin:2}).then(q=>active&&setQr(q)).catch(()=>{});
    checkNetwork().then(()=>provider.getBalance(address)).then(b=>active&&setBalance(b)).catch(()=>active&&setNotice('Cannot reach BNB testnet. Try refreshing.'));
    try{setHistory(JSON.parse(localStorage.getItem('nipay.testnet.history.'+address)||'[]'));}catch{setHistory([]);}
    return()=>{active=false;};
  },[address]);
  useEffect(()=>{
    if(!wallet||busy)return;
    let t;
    const reset=()=>{clearTimeout(t);t=setTimeout(lock,5*60*1000);};
    reset();window.addEventListener('pointerdown',reset);window.addEventListener('keydown',reset);
    return()=>{clearTimeout(t);window.removeEventListener('pointerdown',reset);window.removeEventListener('keydown',reset);};
  },[wallet,busy]);
  async function enter(e){
    e.preventDefault();setBusy(true);setNotice('');
    try{
      if(vault||restore){
        const encrypted=vault||restore;
        const w=await unlockVault(encrypted,pass);
        if(!vault){localStorage.setItem(STORAGE,encrypted);setVault(encrypted);}
        setWallet(w);
      }else{
        if(!backupAck)throw Error('Confirm this is a test-only wallet.');
        const result=await createVault(pass);
        localStorage.setItem(STORAGE,result.encrypted);setVault(result.encrypted);setWallet(result.wallet);setNotice('Wallet created. Download your encrypted backup in Settings.');
      }
      setPass('');setRestore(null);
    }catch(e){setNotice(vault||restore?'Could not unlock the encrypted wallet. Check file and password.':e.message);}
    finally{setBusy(false);}
  }
  async function readBackup(e){
    const file=e.target.files?.[0];if(!file)return;
    if(file.size>100000){setNotice('Backup file is too large.');return;}
    try{const value=await file.text();const j=JSON.parse(value);if(j.version!==3||!(j.crypto||j.Crypto))throw Error();setRestore(value);setNotice('Encrypted backup selected. Enter its password.');}
    catch{setNotice('Choose a valid encrypted JSON keystore.');}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([vault],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='nipay-testnet.keystore.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  async function review(e){
    e.preventDefault();setBusy(true);setNotice('');setTx(null);setConfirmed(false);
    try{setTx(await prepareTransfer(wallet,to,amount));}catch(e){setNotice(e.shortMessage||e.message);}finally{setBusy(false);}
  }
  async function send(){
    if(!tx||!confirmed||busy)return;setBusy(true);setNotice('');
    try{
      const next=await prepareTransfer(wallet,tx.to,formatEther(tx.value));
      if(next.gasPrice*next.gasLimit>tx.gasPrice*tx.gasLimit){setTx(next);setConfirmed(false);setNotice('Network fee increased. Review again.');return;}
      const sent=await wallet.connect(provider).sendTransaction(next);
      const item={hash:sent.hash,to:tx.to,amount:formatEther(tx.value),date:new Date().toISOString()};
      const entries=[item,...history];setHistory(entries);localStorage.setItem('nipay.testnet.history.'+address,JSON.stringify(entries));
      setNotice('Broadcast to testnet. Check the explorer for confirmation.');setTx(null);setTo('');setAmount('');setConfirmed(false);setView('activity');await refresh();
    }catch(e){setNotice(e.shortMessage||e.message);}finally{setBusy(false);}
  }
  async function copy(){try{await navigator.clipboard.writeText(address);setNotice('Address copied.');}catch{setNotice('Copy the displayed address manually.');}}
  return <main className="layout">
    <header><a className="brand" href="./"><span className="mark">N</span><div>NiPay<span>WALLET</span></div></a><span className="network"><i/>BNB Testnet</span>{wallet&&<button className="ghost" disabled={busy} onClick={lock}>Lock</button>}</header>
    <div className="warning">TESTNET PREVIEW · Never deposit real BNB, USDT or other assets. Not security audited.</div>
    {!wallet?<section className="welcome panel"><span className="eyebrow">YOUR KEYS. YOUR WALLET.</span><h1>{vault||restore?'Unlock your wallet':'Your Web3 wallet.'}</h1><p>Explore BNB Smart Chain with a self-custody test wallet. Encrypted keys stay on this device.</p>
    <form onSubmit={enter}><label>Vault password<input type="password" required minLength={vault||restore?1:12} value={pass} onChange={e=>setPass(e.target.value)} autoComplete={vault||restore?'current-password':'new-password'} placeholder="Enter password"/></label>
    {!vault&&!restore&&<label className="check"><input type="checkbox" checked={backupAck} onChange={e=>setBackupAck(e.target.checked)}/>I understand this wallet is for testing only.</label>}
    <button className="primary" disabled={busy}>{busy?'Please wait…':vault||restore?'Unlock wallet':'Create test wallet'}</button></form>
    {!vault&&!restore&&<label className="file">Restore a NiPay encrypted test backup<input type="file" accept=".json,application/json" onChange={readBackup}/></label>}
    {restore&&<button className="ghost" onClick={()=>setRestore(null)} disabled={busy}>Cancel restore</button>}</section>:
    <><section className="hero panel"><div className="eyebrow">TOTAL TEST BALANCE</div><h1>{balance===null?'—':Number(formatEther(balance)).toLocaleString('en-US',{maximumFractionDigits:6})}<small> tBNB</small></h1><div className="address"><span>{address}</span><button onClick={copy} className="ghost">Copy</button></div><div className="actions"><button disabled={busy} onClick={()=>{setView('send');setTx(null);setConfirmed(false)}}>↗ Send</button><button disabled={busy} onClick={()=>setView('receive')}>↙ Receive</button><button disabled={busy} onClick={()=>refresh()}>↻ Refresh</button></div></section>
    <nav>{['portfolio','activity','settings'].map(v=><button key={v} disabled={busy} className={view===v?'active':''} onClick={()=>{setView(v);setTx(null);setConfirmed(false)}}>{v}</button>)}</nav>
    <section className="panel content">
    {view==='portfolio'&&<><h2>Assets</h2><div className="asset"><span className="coin">◆</span><div><strong>BNB Smart Chain</strong><p>Testnet · tBNB</p></div><b>{balance===null?'—':formatEther(balance)}</b></div><p className="muted">BEP-20 tokens and mainnet transfers are planned for a later, audited release.</p></>}
    {view==='receive'&&<><h2>Receive test BNB</h2><p>Use BNB Smart Chain Testnet (chain 97) only.</p>{qr&&<img className="qr" src={qr} alt="Test wallet address QR code"/>}<p className="address">{address}</p><button className="primary" onClick={copy}>Copy address</button><a href={EXPLORER+'/address/'+address} target="_blank" rel="noreferrer">View on testnet explorer</a></>}
    {view==='send'&&<><h2>Send test BNB</h2><form onSubmit={review}><label>Recipient address<input required disabled={busy||!!tx} value={to} onChange={e=>setTo(e.target.value)} placeholder="0x…"/></label><label>Amount (tBNB)<input required disabled={busy||!!tx} inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00"/></label>{!tx&&<button className="primary" disabled={busy}>Review transaction</button>}</form>{tx&&<div className="review"><p>Network: BNB Testnet (97)</p><p className="address">To: {tx.to}</p><p>Amount: {formatEther(tx.value)} tBNB</p><p>Estimated fee: {formatEther(tx.gasLimit*tx.gasPrice)} tBNB</p><label className="check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} disabled={busy}/>I verify the recipient and amount.</label><button className="primary" disabled={busy||!confirmed} onClick={send}>Confirm test transfer</button><button className="ghost" disabled={busy} onClick={()=>{setTx(null);setConfirmed(false)}}>Cancel</button></div>}</>}
    {view==='activity'&&<><h2>Activity</h2>{history.length?history.map(t=><a className="asset" key={t.hash} href={EXPLORER+'/tx/'+t.hash} target="_blank" rel="noreferrer"><span className="coin">↗</span><div><strong>Sent {t.amount} tBNB</strong><p>{t.to.slice(0,10)}… · View status</p></div></a>):<p>No locally recorded transfers yet.</p>}</>}
    {view==='settings'&&<><h2>Security & backup</h2><p>Download your encrypted test wallet backup. Keep the password separately. Losing either may make recovery impossible.</p><button className="primary" onClick={download}>Download encrypted backup</button><button className="ghost" onClick={lock}>Lock wallet</button></>}
    </section></>}
    {notice&&<div role="status" className="notice">{notice}</div>}<footer>NiPay Wallet · Open-source prototype · v0.1.0</footer>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
