import React,{useRef} from 'react';
import {createRoot} from 'react-dom/client';
import BloodFlow3D from './BloodFlow3D.jsx';
import './demo.css';

function Demo(){
  const track=useRef(null);
  const full=new URLSearchParams(location.search).has('full');
  return <main className={full?'full':''} ref={track}>
    <section>
      <header><b>BloodFlow</b><a href={full?'?iv':'?full'}>{full?'IV transition only':'Full journey'} ↗</a></header>
      <div className="copy">
        <small>{full?'THE DONATION JOURNEY':'FROM DONOR TO RECIPIENT'}</small>
        <h1>{full?'A drop you give.':'A donation.'}<br/><span>{full?'A life you touch.':'A connection.'}</span></h1>
        <p>Scroll to explore ↓</p>
      </div>
      <div className="stage"><BloodFlow3D trackRef={track} ivOnly={!full}/></div>
    </section>
  </main>
}
createRoot(document.getElementById('root')).render(<Demo/>);
