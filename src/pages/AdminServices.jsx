import {useEffect,useState} from 'react';
import {api} from '../services/api';

export default function AdminServices(){
 const [l,setL]=useState([]);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(0);

 const load=async()=>{
  try{
   setL(await api.services());
   setError('');
  }catch(err){setError(err.message)}
 };

 useEffect(()=>{
  load();
  const timer=setInterval(load,4000);
  return ()=>clearInterval(timer);
 },[]);

 const update=async(id,status)=>{
  try{
   setBusy(id);
   setError('');
   setL(await api.setService(id,status));
  }catch(err){setError(err.message)}
  finally{setBusy(0)}
 };

 return(
  <>
   <h1>Service requests</h1>
   {error&&<div className="err">{error}</div>}
   <div className="card">
    <table>
     <tbody>
      {l.map(x=>(
       <tr key={x.id}>
        <td>#{x.id}</td>
        <td>{x.type}</td>
        <td>{x.at}</td>
        <td><span className="tag">{x.status}</span></td>
        <td>
         {['Accepted','In Progress','Completed','Rejected'].map(status=>(
          <button
           key={status}
           className="ghost"
           disabled={busy===x.id||x.status===status}
           onClick={()=>update(x.id,status)}
          >
           {status}
          </button>
         ))}
        </td>
       </tr>
      ))}
     </tbody>
    </table>
   </div>
  </>
 );
}
