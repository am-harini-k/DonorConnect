import React,{useState,useRef,useEffect} from 'react';
import { useNavigate } from 'react-router-dom';
import './page.css';
import art from './journey.webp';
import {mountEffects} from './effects.js';

const questions=[
 ['How do I request blood?','Choose “I need blood” to find donors. For a hospital request, sign in and follow the request form.'],
 ['How do I find nearby donors?','Choose “I need blood”, enter your location and select the blood group your hospital requested.'],
 ['Who can see my contact details?','Contact details are shared with the other person only after you agree to connect.'],
 ['Can I pause donation alerts?','Sign in and update your availability from your donor dashboard.']
];
function Drop({brand=false}){
 return <svg aria-hidden="true" width="28" height="34" viewBox="0 0 28 34"><path fill="currentColor" d="M14 0C12 6 1 15 1 21a13 13 0 0 0 26 0C27 15 16 6 14 0Z"/>{brand&&<path fill="white" d="M14 26C7 22 7 17 11 17q2 0 3 2 1-2 3-2c4 0 4 5-3 9Z"/>}</svg>
}
function Art({kind}){
 return <div aria-hidden="true" className={'bfh-art bfh-'+kind}><div style={{backgroundImage:'url('+art+')'}}/></div>
}
function Arrow(){
 return <svg aria-hidden="true" width="1em" height="1em" style={{display:'inline-block',verticalAlign:'-.12em'}} viewBox="0 0 20 20"><path d="M4 16L16 4 M5 4H16V15" stroke="currentColor" strokeWidth="2" fill="none"/></svg>
}
function Actions(){
 return <div className="bfh-actions"><a href="/donors">I need blood <Arrow/></a><a href="/requests">I want to donate</a></div>
}
export default function Home({preview=false,showHeader=false,showFooter=false,hospitalsHref='/map',account,faqItems=questions}){
 const [open,setOpen]=useState(0),[menu,setMenu]=useState(false),[target,setTarget]=useState('');
 const host=useRef(null),dialog=useRef(null);
 const navigate=useNavigate();
 useEffect(()=>mountEffects(host.current),[]);
 function click(event){
  const a=event.target.closest('a');
  if(!a)return;
  setMenu(false);
  const href=a.getAttribute('href');
  if(!href)return;
  if(['#hospitals','#how-it-works','#bfh-actions','#bfh-top','#faq'].includes(href)){
   event.preventDefault();
   const anchor=host.current.querySelector(href);
   const fallback=href==='#hospitals'?'.bfh-discover':href==='#how-it-works'?'.bfh-band':href;
   const node=host.current.classList.contains('bfh-ready')?anchor:host.current.querySelector(fallback);
   node?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   if(href==='#bfh-actions')node?.querySelector('a')?.focus({preventScroll:true});
   return;
  }
  if(href.startsWith('/')){
   event.preventDefault();
   if(preview){
    setTarget(href);dialog.current?.showModal();
   }else{
    navigate(href);
   }
  }
 }
 return <div ref={host} className="bfh" onClick={click}>
  {(showHeader||preview)&&<header className="bfh-top"><div className="bfh-row">
    <a className="bfh-logo" href="#bfh-top"><Drop brand/>BloodFlow</a>
    <nav className={menu?'bfh-active':''} aria-label="Main navigation" id="bfh-menu"><a href="#hospitals">Hospitals</a><a href="#how-it-works">How it works</a><a href="/about">About</a></nav>
    <div className="bfh-user">{account||<><a href="/sign-in">Sign in</a><a className="bfh-red" href="/register">Register</a></>}
    <button className="bfh-menu" onClick={()=>setMenu(!menu)} aria-controls="bfh-menu" aria-expanded={menu} aria-label="Toggle navigation">{menu?'×':'☰'}</button></div>
  </div></header>}
  <div id="bfh-top" className="bfh-track">
  <span id="hospitals" className="bfh-anchor"/><span id="how-it-works" className="bfh-anchor"/>
  <div className="bfh-window">
  <canvas className="bfh-gl" aria-hidden="true"/>
  <section className="bfh-row bfh-hero">
    <Art kind="vessel"/>
    <div className="bfh-text">
     <div className="bfh-tag">Blood donation network</div>
     <h1>A drop you give.<br/><span>A life you touch.</span></h1>
     <p>Connect with nearby donors and verified hospitals.</p>
     <Actions/>
     <a href="#hospitals" className="bfh-scroll">↓︎ &nbsp;Scroll to explore</a>
    </div>
  </section>
  <section className="bfh-row bfh-discover">
    <Art kind="field"/>
    <div className="bfh-text"><div className="bfh-tag">01 &nbsp;/&nbsp; Discovery</div><h2>Care within <br/>reach.</h2>
    <p>Explore connected hospitals <br/>within 5 km.</p><a className="bfh-link" href={hospitalsHref}>Explore hospitals <Arrow/></a></div>
  </section>
  <section className="bfh-band"><div className="bfh-row bfh-connect">
   <Art kind="network"/>
   <div className="bfh-text"><div className="bfh-tag">02 &nbsp;/&nbsp; Connection</div><h2>The right match.</h2>
   <p>A verified request reaches<br/>nearby volunteers.</p></div>
  </div></section>
  <section className="bfh-row bfh-donation">
   <Art kind="bag"/>
   <div className="bfh-text"><div className="bfh-tag">03 &nbsp;/&nbsp; Donation</div><h2>Every unit <br/>matters.</h2><p>Hospitals confirm each donation <br/>and update the requester.</p></div>
  </section>
  <div className="bfh-rail"><span aria-hidden="true"><i/></span><a href="#bfh-actions">Skip story ↓</a></div>
  </div></div>
  <section id="bfh-actions" className="bfh-row bfh-end">
   <div className="bfh-pulse"><svg viewBox="0 0 110 40" aria-hidden="true"><path d="M0 24H24L28 20L32 24H45L51 3L59 37L66 18L70 24H110" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"/></svg><Drop/></div>
   <h2>One connected journey.</h2><Actions/>
  </section>
  <section id="faq" className="bfh-row bfh-faq">
   <div><div className="bfh-tag">FAQ</div><h2>Frequently <br/>asked questions</h2></div>
   <div>{faqItems.map(([q,a],i)=><div key={q} className="bfh-item">
    <button aria-expanded={open===i} aria-controls={'bfh-answer-'+i} onClick={()=>setOpen(open===i?-1:i)}>{q}<span aria-hidden="true">{open===i?'−':'+'}</span></button>
    <div hidden={open!==i} id={'bfh-answer-'+i}>{a}</div>
   </div>)}</div>
  </section>
  {(showFooter||preview)&&<footer><div className="bfh-row">
   <div className="bfh-bottom"><div><strong>BloodFlow</strong><p>Local blood donation coordination</p></div>
   <nav aria-label="Footer"><a href="#how-it-works">How it works</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/support">Support</a><a href="/staff-sign-in">Staff sign in</a></nav></div>
   <p>Demonstration data only. For urgent medical care, contact your local emergency service.</p>
  </div></footer>}
  {preview&&<dialog ref={dialog} className="bfh-dialog"><button onClick={()=>dialog.current.close()} aria-label="Close">×</button><b>Homepage preview</b><p>This link opens <code>{target}</code> in the connected app.</p></dialog>}
 </div>;
}
