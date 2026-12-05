import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {api} from '../services/api';

export default function Calendar(){
 const [rooms,setRooms]=useState([]);
 const [reservations,setReservations]=useState([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');

 const [m,setM]=useState(()=>{
  const d=new Date();
  return new Date(d.getFullYear(),d.getMonth(),1);
 });

 const [sel,setSel]=useState({from:'',to:''});

 useEffect(()=>{
  let active=true;

  Promise.all([api.rooms(),api.reservations()])
   .then(([roomData,reservationData])=>{
    if(active){
     setRooms(roomData);
     setReservations(reservationData);
     setError('');
    }
   })
   .catch(err=>{
    if(active)setError(err.message);
   })
   .finally(()=>{
    if(active)setLoading(false);
   });

  return ()=>{active=false};
 },[]);

 const y=m.getFullYear();
 const mo=m.getMonth();
 const days=new Date(y,mo+1,0).getDate();
 const off=(m.getDay()+6)%7;

 const iso=d=>
  `${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

 const ok=rooms.filter(r=>r.status!=='Maintenance');

 const available=(roomId,from,to)=>
  !reservations.some(r=>
   Number(r.roomId)===Number(roomId)&&
   r.status!=='Cancelled'&&
   from<r.to&&
   to>r.from
  );

 const nextDay=date=>{
  const [year,month,day]=date.split('-').map(Number);
  const d=new Date(year,month-1,day+1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 };

 const free=d=>{
  const a=iso(d);
  const b=nextDay(a);
  return ok.filter(r=>available(r.id,a,b)).length;
 };

 const pick=d=>{
  const a=iso(d);
  setSel(s=>
   !s.from||s.to||a<=s.from
    ?{from:a,to:''}
    :{from:s.from,to:a}
  );
 };

 const avail=sel.from&&sel.to
  ?ok.filter(r=>available(r.id,sel.from,sel.to))
  :[];

 return(
  <>
   <h1>Availability calendar</h1>

   {error&&<div className="err">{error}</div>}

   {loading&&<div className="card">Loading availability...</div>}

   {!loading&&!error&&(
    <>
     <div className="card">
      <div className="row">
       <button className="ghost"
        onClick={()=>setM(new Date(y,mo-1,1))}>
        Previous
       </button>

       <h3>{m.toLocaleString('en',{month:'long',year:'numeric'})}</h3>

       <button className="ghost"
        onClick={()=>setM(new Date(y,mo+1,1))}>
        Next
       </button>
      </div>

      <div className="cal">
       {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>(
        <small key={d}>{d}</small>
       ))}

       {Array.from({length:off},(_,i)=>(
        <span key={'o'+i}/>
       ))}

       {Array.from({length:days},(_,i)=>{
        const d=i+1;
        const a=iso(d);
        const f=free(d);
        const inr=sel.from&&(
         a===sel.from||
         a===sel.to||
         (sel.to&&a>sel.from&&a<sel.to)
        );

        return(
         <button
          key={d}
          className={'day '+(f===0?'full ':'')+(inr?'sel':'')}
          onClick={()=>pick(d)}
          aria-label={`${a}: ${f} rooms free`}
         >
          <b>{d}</b>
          <small>{f===0?'Full':f+' free'}</small>
         </button>
        );
       })}
      </div>

      <p>
       <small>Select a check-in date, then a check-out date.</small>
      </p>
     </div>

     <div className="card">
      <h3>
       {sel.from
        ?`${sel.from} to ${sel.to||'...'}`
        :'Choose your dates'}
      </h3>

      {sel.to&&avail.length===0&&(
       <p>No rooms free on these dates.</p>
      )}

      {avail.map(r=>(
       <p key={r.id}>
        Room {r.id}, {r.type}: <b>{r.price} USD</b> / night
       </p>
      ))}

      {avail.length>0&&(
       <Link to={`/client/book?from=${encodeURIComponent(sel.from)}&to=${encodeURIComponent(sel.to)}`}>
        Continue to booking
       </Link>
      )}
     </div>
    </>
   )}
  </>
 );
}
