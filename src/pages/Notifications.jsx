import {useEffect,useState} from 'react';
import {api} from '../services/api';
import {useAuth} from '../context/AuthContext';

export default function Notifications(){
 const {user}=useAuth();
 const [l,setL]=useState([]);
 const [error,setError]=useState('');

 const load=async()=>{
  try{
   const data=await api.notifications(user.id);
   setL(data);
   setError('');
  }catch(err){
   setError(err.message);
  }
 };

 useEffect(()=>{
  load();
  const timer=setInterval(load,5000);
  return ()=>clearInterval(timer);
 },[user.id]);

 const markAll=async()=>{
  try{
   await api.markAll(user.id);
   await load();
  }catch(err){
   setError(err.message);
  }
 };

 const markOne=async(id)=>{
  try{
   await api.markRead(user.id,id);
   await load();
  }catch(err){
   setError(err.message);
  }
 };

 return(
  <>
   <h1>Notifications</h1>
   <div className="row">
    <button onClick={markAll}>Mark all as read</button>
   </div>
   {error&&<div className="err">{error}</div>}
   <div className="card">
    {l.length===0&&!error&&<p>You're all caught up.</p>}
    {l.map(n=>(
     <div key={n.id} className={'note '+(n.read?'':'new')}>
      <div>
       <b>{n.text}</b><br/>
       <small>{n.at}</small>
      </div>
      {!n.read&&(
       <button className="ghost" onClick={()=>markOne(n.id)}>
        Mark read
       </button>
      )}
     </div>
    ))}
   </div>
  </>
 );
}
