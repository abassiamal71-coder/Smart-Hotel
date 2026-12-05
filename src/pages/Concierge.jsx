import {useEffect,useState} from 'react';
import {api} from '../services/api';
import {useAuth} from '../context/AuthContext';

const S=['Room Service','Breakfast','Transportation','Laundry','Extra Towels','Spa'];

export default function Concierge(){
 const {user}=useAuth();
 const [l,setL]=useState([]);
 const [m,setM]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState('');

 const load=async()=>{
  try{
   const data=await api.services();
   setL(data.filter(x=>Number(x.userId)===Number(user.id)));
   setError('');
  }catch(err){setError(err.message)}
 };

 useEffect(()=>{
  load();
  const timer=setInterval(load,4000);
  return ()=>clearInterval(timer);
 },[user.id]);

 const ask=async type=>{
  try{
   setBusy(type);
   setError('');
   await api.requestService(user.id,type);
   setM(`${type} requested. Track its status below.`);
   await load();
  }catch(err){setError(err.message)}
  finally{setBusy('')}
 };

 return(
  <>
   <h1>Digital concierge</h1>
   {m&&<div className="ok">{m}</div>}
   {error&&<div className="err">{error}</div>}
   <div className="grid">
    {S.map(type=>(
     <div className="card" key={type}>
      <h3>{type}</h3>
      <button disabled={!!busy} onClick={()=>ask(type)}>
       {busy===type?'Sending...':'Request'}
      </button>
     </div>
    ))}
   </div>
   <div className="card">
    <h3>Your requests</h3>
    {l.length===0&&<p>No requests yet.</p>}
    <table>
     <tbody>
      {l.map(x=>(
       <tr key={x.id}>
        <td>#{x.id}</td>
        <td>{x.type}</td>
        <td>{x.at}</td>
        <td><span className="tag">{x.status}</span></td>
       </tr>
      ))}
     </tbody>
    </table>
   </div>
  </>
 );
}
