'use client';
import {useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import type {Action,GameView} from '@/lib/game';
export default function DisplayConnection({view,code,origin,busy,onAction}:{view:GameView;code:string;origin:string;busy:boolean;onAction:(a:Action)=>Promise<boolean>}){
 const [notice,setNotice]=useState('');const audio=view.soundtrack;const linked=audio.owner?.kind==='tv';
 const publicLink=`${origin}/display/${code}`;
 // The private pairing code stays in the fragment, never the URL sent to the server.
 const pairedLink=audio.pairCode?`${publicLink}#audioPair=${encodeURIComponent(audio.pairCode)}`:publicLink;
 return <section className="ks-display-connection" aria-label="Connect shared display"><h2>Connect your TV</h2>
 <p>Keep hosting on this device. On the laptop, tablet or spare phone connected to your TV, open The Know Show and choose Connect a TV Display. Enter room code <strong>{code}</strong>, or open the display link.</p>
 <p>Use HDMI, AirPlay screen mirroring or your browser’s Cast option if supported. Mirror the shared display, not your personal Player View.</p>
 <p role="status" className="ks-display-status">{linked?'✓ Shared display paired — selected audio output':audio.blockedUntil?'Previous output disconnecting — wait for its lease to expire':'Not yet paired'}</p>
 {!linked&&<><button type="button" disabled={busy||!!audio.blockedUntil} onClick={()=>void onAction({type:'music-pair'})}>{audio.pairCode?'Refresh private pairing code':'Create display & audio pairing code'}</button>{audio.pairCode&&<><p>On the display, enter <strong className="ks-display-pin">{audio.pairCode}</strong> and tap Connect display. Or scan this private QR code on the display device.</p>{origin&&<div className="ks-display-qr"><QRCodeSVG value={pairedLink} size={154} marginSize={2}/></div>}<small>Expires after five minutes and is used once. Does not grant host access or use a player seat.</small></>}</>}
 {origin&&<div className="ks-display-links"><a href={pairedLink} target="_blank" rel="noopener noreferrer">Open TV display ↗</a><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(pairedLink);setNotice('Display link copied.');}catch{setNotice('Open the display using the room code above.');}}}>Copy display link</button></div>}
 {linked&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm('Disconnect this audio output? The display remains viewable.'))void onAction({type:'music-release'});}}>Disconnect / change output</button>}
 {notice&&<p role="status">{notice}</p>}<small>You can continue without pairing and finish connecting in the Green Room. A paired display may still require a tap to enable sound.</small></section>;
}
