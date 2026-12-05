import {useEffect,useState} from 'react';
import {api} from '../services/api';
import {useAuth} from '../context/AuthContext';

const modes={
 Relax:{t:23,l:35,c:50},
 Sleep:{t:20,l:0,c:100},
 Work:{t:22,l:90,c:0}
};

export default function SmartRoom(){
 const {user}=useAuth();
 const [s,setS]=useState({t:22,l:60,c:40,m:'Custom'});
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [msg,setMsg]=useState('');

 useEffect(()=>{
  if(!user?.id)return;
  let active=true;
  api.smartRoom(user.id)
   .then(data=>{
    if(active)setS({
     t:Number(data.temperature),
     l:Number(data.lighting),
     c:Number(data.curtainsOpen),
     m:data.mode
    });
   })
   .catch(error=>{if(active)setMsg(error.message)})
   .finally(()=>{if(active)setLoading(false)});
  return ()=>{active=false};
 },[user?.id]);

 const set=(k,v)=>{
  setS(prev=>({...prev,[k]:Number(v),m:'Custom'}));
  setMsg('');
 };

 const save=async()=>{
  try{
   setSaving(true);
   setMsg('');
   const data=await api.updateSmartRoom(user.id,{
    temperature:s.t,
    lighting:s.l,
    curtainsOpen:s.c,
    mode:s.m
   });
   setS({
    t:Number(data.temperature),
    l:Number(data.lighting),
    c:Number(data.curtainsOpen),
    m:data.mode
   });
   setMsg('Smart room settings saved successfully.');
  }catch(error){
   setMsg(error.message);
  }finally{
   setSaving(false);
  }
 };

 if(loading)return <><h1>Smart room</h1><div className="card">Loading room settings...</div></>;

 return(<>
  <h1>Smart room</h1>
  <div className="card" style={{
   background:`rgba(20,36,58,${1-s.l/130})`,
   color:s.l<40?'#fff':'inherit'
  }}>
   <p>Room settings: <b>Room 201</b></p>
   <p>Mode: <b>{s.m}</b></p>
   {[
    ['t','Temperature',16,30,'°C'],
    ['l','Lighting',0,100,'%'],
    ['c','Curtains open',0,100,'%']
   ].map(([k,n,a,b,u])=>(
    <label key={k}>
     {n}: {s[k]}{u}
     <input type="range" min={a} max={b} value={s[k]}
      onChange={e=>set(k,e.target.value)}/>
    </label>
   ))}
   <div className="row">
    {Object.entries(modes).map(([n,v])=>(
     <button key={n} onClick={()=>{setS({...v,m:n});setMsg('')}}>
      {n} mode
     </button>
    ))}
   </div>
   <button onClick={save} disabled={saving}>
    {saving?'Saving...':'Save settings'}
   </button>
   {msg&&<p role="status">{msg}</p>}
  </div>
 </>);
}
