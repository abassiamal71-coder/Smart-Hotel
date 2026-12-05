import {useEffect,useState} from 'react';
import {api} from '../services/api';

const statuses=['Clean','Dirty','Cleaning','Ready'];

export default function Housekeeping(){
 const [rooms,setRooms]=useState([]);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(null);
 const [error,setError]=useState('');

 const load=async()=>{
  try{
   const data=await api.housekeeping();
   setRooms(data);
   setError('');
  }catch(err){
   setError(err.message);
  }finally{
   setLoading(false);
  }
 };

 useEffect(()=>{load()},[]);

 const update=async(id,status)=>{
  try{
   setBusy(id);
   setError('');
   const data=await api.setHK(id,status);
   setRooms(data);
  }catch(err){
   setError(err.message);
  }finally{
   setBusy(null);
  }
 };

 const pending=rooms.filter(r=>['Dirty','Cleaning'].includes(r.status));
 const ready=rooms.filter(r=>r.status==='Ready');

 return(
  <>
   <h1>Housekeeping</h1>
   {error&&<div className="err">{error}</div>}
   {loading&&<div className="card">Loading housekeeping...</div>}

   <div className="grid">
    <div className="card">
     <small>Rooms to clean</small>
     <h2>{pending.length}</h2>
    </div>
    <div className="card">
     <small>Ready rooms</small>
     <h2>{ready.length}</h2>
    </div>
   </div>

   <div className="card">
    <h3>All rooms</h3>
    <table>
     <tbody>
      {rooms.map(room=>(
       <tr key={room.roomId}>
        <td>{room.roomId}</td>
        <td>{room.type}</td>
        <td>
         <select
          value={room.status}
          disabled={busy===room.roomId}
          onChange={e=>update(room.roomId,e.target.value)}
         >
          {statuses.map(status=>(
           <option key={status}>{status}</option>
          ))}
         </select>
        </td>
        <td>
         {['Dirty','Cleaning'].includes(room.status)&&(
          <button
           disabled={busy===room.roomId}
           onClick={()=>update(room.roomId,'Ready')}
          >
           Mark cleaned
          </button>
         )}
        </td>
       </tr>
      ))}
     </tbody>
    </table>
   </div>
  </>
 );
}
