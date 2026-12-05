import {useEffect,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {api} from '../services/api';
import {useAuth} from '../context/AuthContext';

export default function Booking(){
 const {user}=useAuth();
 const [searchParams]=useSearchParams();
 const [rooms,setRooms]=useState([]);
 const [availability,setAvailability]=useState({});
 const [checking,setChecking]=useState(false);
 const [q,setQ]=useState(()=>({
  from:searchParams.get('from')||'',
  to:searchParams.get('to')||'',
  guests:2,
  budget:600
 }));
 const [msg,setMsg]=useState('');

 useEffect(()=>{
  let active=true;

  api.rooms()
   .then(data=>{if(active)setRooms(data)})
   .catch(error=>{if(active)setMsg(error.message)});

  return ()=>{active=false};
 },[]);

 const validDates=Boolean(q.from&&q.to&&q.from<q.to);
 const nights=validDates
  ?(new Date(q.to)-new Date(q.from))/864e5
  :0;

 useEffect(()=>{
  let active=true;

  if(!validDates||rooms.length===0){
   setAvailability({});
   setChecking(false);
   return ()=>{active=false};
  }

  setAvailability({});
  setChecking(true);

  Promise.all(rooms.map(async room=>{
   try{
    const available=await api.isAvailable(room.id,q.from,q.to);
    return [room.id,available];
   }catch(error){
    console.error('Availability check error:',error);
    return [room.id,false];
   }
  })).then(results=>{
   if(active)setAvailability(Object.fromEntries(results));
  }).finally(()=>{
   if(active)setChecking(false);
  });

  return ()=>{active=false};
 },[rooms,q.from,q.to,validDates]);

 const list=rooms.filter(room=>
  room.status!=='Maintenance'&&
  room.guests>=q.guests&&
  Number(room.price)<=q.budget&&
  (!validDates||availability[room.id]===true)
 );

 const book=async room=>{
  try{
   setMsg('');
   await api.book({
    roomId:room.id,
    userId:user.id,
    from:q.from,
    to:q.to
   });

   setMsg(`Reservation requested for room ${room.id}: ${nights*room.price} USD.`);
   setAvailability(prev=>({...prev,[room.id]:false}));
  }catch(error){
   setMsg(error.message);
  }
 };

 return(
  <>
   <h1>Book a room</h1>

   <div className="card row">
    <input
     type="date"
     value={q.from}
     onChange={e=>setQ({...q,from:e.target.value})}
    />
    <input
     type="date"
     value={q.to}
     onChange={e=>setQ({...q,to:e.target.value})}
    />
    <input
     type="number"
     min="1"
     value={q.guests}
     onChange={e=>setQ({...q,guests:+e.target.value})}
    />
    <input
     type="number"
     step="50"
     value={q.budget}
     onChange={e=>setQ({...q,budget:+e.target.value})}
    />
   </div>

   {msg&&<div className="ok">{msg}</div>}

   {checking&&<p>Checking room availability...</p>}

   {!validDates&&
    <p>Select valid check-in and check-out dates to check availability.</p>
   }

   <div className="grid">
    {list.map((room,i)=>(
     <div className="card" key={room.id}>
      <div
       className="img"
       style={{filter:`hue-rotate(${i*25}deg)`}}
      />
      <h3>{room.type}</h3>
      <p>{(room.amenities||[]).join(', ')}</p>
      <p>
       <b>{room.price} USD</b> / night
       {nights>0&&<> · total {nights*room.price} USD</>}
      </p>
      <button
       disabled={!validDates||checking||availability[room.id]!==true}
       onClick={()=>book(room)}
      >
       Reserve
      </button>
     </div>
    ))}

    {validDates&&!checking&&list.length===0&&
     <p>No rooms match. Adjust dates, guests or budget.</p>
    }
   </div>
  </>
 );
}
