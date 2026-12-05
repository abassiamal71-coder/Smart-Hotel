import {useEffect,useState} from 'react';
import {api} from '../services/api';
import {useAuth} from '../context/AuthContext';

const Qr=({v})=>{
 const n=21,c=[];
 let s=(v*2654435761)>>>0;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  s=(s*1664525+1013904223)>>>0;
  const lx=x>13?x-14:x;
  const ly=y>13?y-14:y;
  const f=(x<7||x>13)&&(y<7||y>13)&&!(x>13&&y>13);
  if(f?(lx===0||lx===6||ly===0||ly===6||(lx>1&&lx<5&&ly>1&&ly<5)):s>>>31){
   c.push(<rect key={x+'-'+y} x={x} y={y} width="1" height="1"/>);
  }
 }
 return(
  <svg viewBox="-1 -1 23 23" width="140" height="140"
   role="img" aria-label="Simulated QR code"
   style={{background:'#F3F6FC',borderRadius:10,padding:4}}>
   <g fill="#071A33">{c}</g>
  </svg>
 );
};

export default function CheckIn(){
 const {user}=useAuth();
 const [r,setR]=useState([]);
 const [states,setStates]=useState({});
 const [msg,setMsg]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(0);
 const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Tunis'}).format(new Date());

 useEffect(()=>{
  let active=true;

  const load=async()=>{
   try{
    const reservations=await api.reservations();
    const mine=reservations.filter(
     x=>Number(x.userId)===Number(user.id)&&x.status==='Confirmed'
    );

    const pairs=await Promise.all(
     mine.map(async x=>[x.id,await api.checkState(x.id)])
    );

    if(active){
     setR(mine);
     setStates(Object.fromEntries(pairs));
     setError('');
    }
   }catch(err){
    if(active)setError(err.message);
   }
  };

  load();
  return ()=>{active=false};
 },[user.id]);

 const act=async(id,action)=>{
  try{
   setBusy(id);
   setError('');
   const data=await api[action](id);
   setStates(prev=>({...prev,[id]:data}));
   setMsg(`${action==='checkIn'?'Check-in':'Check-out'} completed for reservation #${id}.`);
  }catch(err){setError(err.message)}
  finally{setBusy(0)}
 };

 return(
  <>
   <h1>Digital check-in / check-out</h1>
   {msg&&<div className="ok">{msg}</div>}
   {error&&<div className="err">{error}</div>}
   {r.length===0&&!error&&(
    <div className="card">
     <p>No confirmed reservations yet. They appear here once the hotel confirms them.</p>
    </div>
   )}
   <div className="grid">
    {r.map(x=>{
     const c=states[x.id]||{};
     const status=c.out?'Checked-out':c.in?'Checked-in':'Upcoming';

     return(
      <div className="card" key={x.id}>
       <h3>Reservation #{x.id}, room {x.roomId}</h3>
       <Qr v={x.id+x.roomId}/>
       <p>Arrival {x.from}<br/>Departure {x.to}</p>
       <p>Check-in: {c.in||'not yet'}<br/>Check-out: {c.out||'not yet'}</p>
       <span className="tag">{status}</span>

       {status==='Upcoming'&&today<x.from&&(
        <p>Check-in available from {x.from}.</p>
       )}
       {status==='Upcoming'&&today>=x.from&&today<x.to&&(
        <button disabled={busy===x.id} onClick={()=>act(x.id,'checkIn')}>
         Check in now
        </button>
       )}
       {status==='Upcoming'&&today>=x.to&&(
        <p>The reservation period has ended.</p>
       )}
       {status==='Checked-in'&&(
        <button disabled={busy===x.id} onClick={()=>act(x.id,'checkOut')}>
         Check out
        </button>
       )}
      </div>
     );
    })}
   </div>
  </>
 );
}
