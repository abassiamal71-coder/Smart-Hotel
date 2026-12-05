import {useEffect,useState} from 'react';
import {api} from '../services/api';
import Bars from '../components/Bars';
import {fmt,pick,toEnergyRooms,toNum} from '../utils/chartData';

const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const STATUSES=['Active','Eco Mode','Standby'];
const kpiGridStyle={
 gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,210px),1fr))',
 alignItems:'stretch'
};
const kpiCardStyle={
 minWidth:0,
 minHeight:120,
 justifyContent:'space-between'
};
const kpiValueStyle={
 margin:0,
 minWidth:0,
 overflow:'hidden',
 textOverflow:'ellipsis',
 whiteSpace:'nowrap',
 fontSize:'clamp(1.15rem,1.7vw,1.7rem)',
 lineHeight:1.2,
 fontVariantNumeric:'tabular-nums'
};

export default function Energy(){
 const [rooms,setRooms]=useState([]);
 const [selected,setSelected]=useState(null);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(null);
 const [error,setError]=useState('');
 const [actionError,setActionError]=useState('');
 const [reload,setReload]=useState(0);

 useEffect(()=>{
  let active=true;
  setLoading(true);
  setError('');

  api.energyData()
   .then(res=>{
    if(!active)return;
    const list=toEnergyRooms(res);
    if(!list){
     setRooms([]);
     setError('Unexpected response from /api/energy.');
     return;
    }
    setRooms(list);
    setSelected(prev=>{
     if(prev!==null&&list.some(r=>String(r.id)===String(prev)))return prev;
     const first=list.find(r=>r.reading)||list[0];
     return first?first.id:null;
    });
   })
   .catch(err=>{if(active)setError(err.message)})
   .finally(()=>{if(active)setLoading(false)});

  return ()=>{active=false};
 },[reload]);

 const withData=rooms.filter(r=>r.reading);
 const total=withData.length?withData.reduce((a,r)=>a+r.reading.total,0):null;
 const longest=Math.max(0,...withData.map(r=>r.reading.values.length));
 const period=longest===7?'7 days':'reported period';

 const savedValues=rooms
  .map(r=>toNum(pick(r.raw,['savedKwh','savingsKwh','savings','saved'])))
  .filter(v=>v!==null);
 const saved=savedValues.length?savedValues.reduce((a,b)=>a+b,0):null;
 const ecoCount=rooms.filter(r=>/eco/i.test(r.status)).length;
 const selectedRoom=rooms.find(r=>String(r.id)===String(selected));
 const roomChartMinWidth=rooms.length>7?`${rooms.length*58}px`:'100%';
 const selectedChartMinWidth=selectedRoom?.reading?.values.length>8
  ?`${selectedRoom.reading.values.length*58}px`
  :'100%';

 const apply=async res=>{
  const list=toEnergyRooms(res);
  if(list){setRooms(list);return;}
  const fresh=toEnergyRooms(await api.energyData());
  if(fresh)setRooms(fresh);
 };

 const update=async(id,status,leaving=false)=>{
  try{
   setBusy(id);
   setActionError('');
   const res=leaving?await api.guestLeaves(id):await api.setEnergy(id,status);
   await apply(res);
  }catch(err){
   setActionError(err.message);
  }finally{
   setBusy(null);
  }
 };

 if(loading){
  return <><h1>Smart energy</h1><div className="card">Loading energy data...</div></>;
 }

 if(error){
  return(
   <>
    <h1>Smart energy</h1>
    <div className="err">{error}</div>
    <button className="ghost" onClick={()=>setReload(n=>n+1)}>Retry</button>
   </>
  );
 }

 if(!rooms.length){
  return <><h1>Smart energy</h1><div className="card">No energy data returned by the server.</div></>;
 }

 return(
  <>
   <div className="row" style={{justifyContent:'space-between',alignItems:'flex-end'}}>
    <div>
     <h1>Smart energy</h1>
     <small>Live room consumption, reported savings, and energy modes.</small>
    </div>
    <button className="ghost" type="button" disabled={loading} onClick={()=>setReload(n=>n+1)}>
     Refresh data
    </button>
   </div>
   {actionError&&<div className="err">{actionError}</div>}

   <div className="grid" style={kpiGridStyle}>
    <div className="card" style={kpiCardStyle}>
     <small>Total consumption ({period})</small>
     <h2 style={kpiValueStyle}>{total===null?'—':fmt(total)+' kWh'}</h2>
     <small>Sum of available room readings</small>
    </div>
    <div className="card" style={kpiCardStyle}>
     <small>Estimated savings</small>
     <h2 style={kpiValueStyle}>{saved===null?'—':fmt(saved)+' kWh'}</h2>
     <small>{saved===null?'Not reported by the server':'Reported by the energy service'}</small>
    </div>
    <div className="card" style={kpiCardStyle}>
     <small>Rooms in Eco Mode</small>
     <h2 style={kpiValueStyle}>{ecoCount}</h2>
     <small>Current room status</small>
    </div>
    <div className="card" style={kpiCardStyle}>
     <small>Rooms reporting readings</small>
     <h2 style={kpiValueStyle}>{withData.length} / {rooms.length}</h2>
     <small>Rooms with readable kWh data</small>
    </div>
   </div>

   {withData.length===0&&(
    <div className="card">
     The server returned {rooms.length} room(s) but no readable kWh readings.
     Fields received: {Object.keys(rooms[0].raw).join(', ')||'none'}.
    </div>
   )}

   <div className="card" style={{minWidth:0}}>
    <div className="row" style={{justifyContent:'space-between',alignItems:'flex-start'}}>
     <div>
      <h3>Consumption by room</h3>
      <small>Reported total in kWh. Select a room to inspect its trend.</small>
     </div>
     <span className="tag">{rooms.length} rooms</span>
    </div>
    <div style={{overflowX:'auto',width:'100%'}}>
     <div style={{minWidth:roomChartMinWidth}}>
      <Bars
       data={rooms.map(r=>[String(r.id),r.reading?r.reading.total:null])}
       unit=" kWh"
       onPick={label=>setSelected(label)}
       style={{height:230}}
       barMaxHeight={175}
      />
     </div>
    </div>
   </div>

   {selectedRoom&&(
    <div className="card" style={{minWidth:0}}>
     <div className="row" style={{justifyContent:'space-between',alignItems:'flex-start'}}>
      <div>
       <h3>Room {selectedRoom.id}, consumption trend</h3>
       <small>{selectedRoom.reading?.values.length
        ?`${selectedRoom.reading.values.length} reported readings`
        :'No time-series readings reported for this room'}</small>
      </div>
      <span className="tag">{selectedRoom.status||'Unknown status'}</span>
     </div>
     {selectedRoom.reading&&selectedRoom.reading.values.length>0?(
      <div style={{overflowX:'auto',width:'100%'}}>
       <div style={{minWidth:selectedChartMinWidth}}>
        <Bars
         data={selectedRoom.reading.values.map((value,index)=>[
          selectedRoom.reading.labels[index]||(selectedRoom.reading.values.length===7?DAYS[index]:`#${index+1}`),
          value
         ])}
         unit=" kWh"
         style={{height:230}}
         barMaxHeight={175}
        />
       </div>
      </div>
     ):(
      <div style={{opacity:.7,padding:'12px 0'}}>
       {selectedRoom.reading
        ?'The server reports only a total for this room, with no daily readings.'
        :'No readings available for this room.'}
      </div>
     )}
    </div>
   )}

   <div className="card" style={{minWidth:0}}>
    <div className="row" style={{justifyContent:'space-between',alignItems:'flex-start'}}>
     <div>
      <h3>Room energy controls</h3>
      <small>Review readings and update the available room energy mode.</small>
     </div>
     <span className="tag">{rooms.length} rooms</span>
    </div>
    <table>
     <thead>
      <tr><th>Room</th><th>Consumption</th><th>Energy mode</th><th>Actions</th></tr>
     </thead>
     <tbody>
      {rooms.map(room=>{
       const options=STATUSES.includes(room.status)?STATUSES:[room.status,...STATUSES];
       return(
        <tr key={String(room.id)}>
         <td>{String(room.id).startsWith('row-')?'—':room.id}</td>
         <td>{room.reading?fmt(room.reading.total)+' kWh':'No readings'}</td>
         <td>
          <select
           value={room.status}
           disabled={busy===room.id}
           onChange={e=>update(room.id,e.target.value)}
          >
           {options.map(status=>(
            <option key={status||'unknown'} value={status} disabled={!status}>
             {status||'Unknown'}
            </option>
           ))}
          </select>
         </td>
         <td>
          <button
           className="ghost"
           disabled={busy===room.id}
           onClick={()=>update(room.id,'Eco Mode',true)}
          >
           Simulate guest leaving
          </button>
         </td>
        </tr>
       );
      })}
     </tbody>
    </table>
   </div>
  </>
 );
}