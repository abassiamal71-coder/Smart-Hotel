import {useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {api} from '../services/api';
import {useAuth} from '../context/AuthContext';
import Bars from '../components/Bars';
import {MONTHS,fmt,toMonthly,toNum,toPairs,unwrapAnalytics} from '../utils/chartData';

const RESERVATION_STATUSES=['Pending','Confirmed','Rejected','Cancelled','Completed'];
const ACTIVE_RESERVATION_STATUSES=['Pending','Confirmed'];

const localDateString=date=>{
 const year=date.getFullYear();
 const month=String(date.getMonth()+1).padStart(2,'0');
 const day=String(date.getDate()).padStart(2,'0');
 return `${year}-${month}-${day}`;
};

const todayString=()=>localDateString(new Date());

function getPresetRange(preset){
 const today=new Date();
 const end=new Date(today.getFullYear(),today.getMonth(),today.getDate());
 let start=new Date(end);

 if(preset==='This week'){
  start.setDate(start.getDate()-((start.getDay()+6)%7));
 }else if(preset==='This month'){
  start.setDate(1);
 }else if(preset==='This year'){
  start.setMonth(0,1);
 }

 if(preset==='This week'){
  end.setTime(start.getTime());
  end.setDate(end.getDate()+6);
 }else if(preset==='This month'){
  end.setMonth(start.getMonth()+1,0);
 }else if(preset==='This year'){
  end.setMonth(11,31);
 }

 return {from:localDateString(start),to:localDateString(end)};
}

function isRecordInRange(reservation,from,to){
 return typeof reservation.from==='string'&&reservation.from>=from&&reservation.from<=to;
}

function ListEmpty({children='No records available.'}){
 return <p style={{opacity:.7}}>{children}</p>;
}

function Unavailable({children}){
 return <p style={{opacity:.7}}>{children}</p>;
}

function Metric({label,value,detail}){
 return(
  <div className="card">
   <small>{label}</small>
   <h2>{value}</h2>
   {detail&&<small>{detail}</small>}
  </div>
 );
}

function ReservationRows({items}){
 if(!items.length)return <tr><td colSpan="5"><ListEmpty>No reservations in this date range.</ListEmpty></td></tr>;
 return items.map(reservation=>(
  <tr key={reservation.id}>
   <td>#{reservation.id}</td>
   <td>Room {reservation.roomId}</td>
   <td>Guest #{reservation.userId}</td>
   <td>{reservation.from} - {reservation.to}</td>
   <td><span className="tag">{reservation.status}</span></td>
  </tr>
 ));
}

export default function ADash(){
 const {user}=useAuth();
 const [data,setData]=useState(null);
 const [errors,setErrors]=useState([]);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const initialRange=getPresetRange('This month');
 const [from,setFrom]=useState(initialRange.from);
 const [to,setTo]=useState(initialRange.to);
 const [preset,setPreset]=useState('This month');

 const loadData=async(isRefresh=false)=>{
  if(isRefresh)setRefreshing(true);
  else setLoading(true);

  const requests=[
   ['analytics','Analytics',()=>api.analytics(),result=>{
    const analytics=unwrapAnalytics(result);
    if(!analytics)throw new Error('Unexpected response from /api/analytics.');
    return analytics;
   }],
   ['reservations','Reservations',()=>api.reservations(),result=>{
    if(!Array.isArray(result))throw new Error('Unexpected response from /api/reservations.');
    return result;
   }],
   ['rooms','Rooms',()=>api.rooms(),result=>{
    if(!Array.isArray(result))throw new Error('Unexpected response from /api/rooms.');
    return result;
   }],
   ['housekeeping','Housekeeping',()=>api.housekeeping(),result=>{
    if(!Array.isArray(result))throw new Error('Unexpected response from /api/housekeeping.');
    return result;
   }],
   ['services','Service requests',()=>api.services(),result=>{
    if(!Array.isArray(result))throw new Error('Unexpected response from /api/services.');
    return result;
   }]
  ];

  if(Number.isInteger(Number(user?.id))&&Number(user.id)>0){
   requests.push(['notifications','Notifications',()=>api.notifications(user.id),result=>{
    if(!Array.isArray(result))throw new Error('Unexpected response from /api/notifications.');
    return result;
   }]);
  }

  const results=await Promise.all(requests.map(async([key,label,request,normalize])=>{
   try{
    return {key,label,value:normalize(await request())};
   }catch(error){
    return {key,label,error:error?.message||`Failed to load ${label.toLowerCase()}.`};
   }
  }));

  setData(previous=>{
   const next={...(previous||{})};
   results.forEach(result=>{
    if(!result.error)next[result.key]=result.value;
   });
   return next;
  });
  setErrors(results.filter(result=>result.error).map(({label,error})=>({label,error})));
  setLoading(false);
  setRefreshing(false);
 };

 useEffect(()=>{
  loadData();
 },[]);

 const reservations=Array.isArray(data?.reservations)?data.reservations:[];
 const rooms=Array.isArray(data?.rooms)?data.rooms:[];
 const housekeeping=Array.isArray(data?.housekeeping)?data.housekeeping:[];
 const services=Array.isArray(data?.services)?data.services:[];
 const notifications=Array.isArray(data?.notifications)?data.notifications:[];
 const analytics=data?.analytics||{};
 const today=todayString();
 const rangeIsValid=Boolean(from&&to&&from<=to);

 const rangeReservations=useMemo(
  ()=>rangeIsValid?reservations.filter(item=>isRecordInRange(item,from,to)):[],
  [reservations,from,to,rangeIsValid]
 );
 const todayCheckIns=reservations.filter(item=>
  item.from===today&&ACTIVE_RESERVATION_STATUSES.includes(item.status)
 );
 const todayCheckOuts=reservations.filter(item=>
  item.to===today&&ACTIVE_RESERVATION_STATUSES.includes(item.status)
 );
 const recentReservations=rangeReservations
  .slice()
  .sort((a,b)=>Number(b.id)-Number(a.id))
  .slice(0,6);

 const roomCounts=rooms.reduce((counts,room)=>{
  const status=String(room.status||'Unknown');
  counts[status]=(counts[status]||0)+1;
  return counts;
 },{});
 const roomsToClean=housekeeping.filter(room=>['Dirty','Cleaning'].includes(room.status));
 const maintenanceRooms=rooms.filter(room=>room.status==='Maintenance');
 const pendingServices=services.filter(service=>service.status==='Pending');
 const activeServices=services.filter(service=>['Pending','Accepted','In Progress'].includes(service.status));
 const unreadNotifications=notifications.filter(notification=>!notification.read).slice(0,5);

 const statusRows=RESERVATION_STATUSES.map(status=>[
  status,
  rangeReservations.filter(item=>item.status===status).length
 ]);
 const monthly=toMonthly(analytics.monthly);
 const roomTypeBookings=toPairs(analytics.roomTypes);
 const yearlyMonthly=monthly
  ?monthly.values.map((value,index)=>[MONTHS[index],value])
  :null;

 const guestActivity=rangeReservations.reduce((activity,reservation)=>{
  const guestId=reservation.userId;
  if(guestId!==undefined&&guestId!==null){
   activity[guestId]=(activity[guestId]||0)+1;
  }
  return activity;
 },{});
 const guestIds=Object.keys(guestActivity);
 const returningGuests=guestIds.filter(id=>guestActivity[id]>1).length;
 const recentGuestBookings=rangeReservations
  .slice()
  .sort((a,b)=>Number(b.id)-Number(a.id))
  .slice(0,5);
 const roomsByType=rooms.reduce((types,room)=>{
  const name=room.type||'Unspecified';
  if(!types[name])types[name]={count:0,capacity:0,capacityKnown:true};
  types[name].count+=1;
  const capacity=toNum(room.guests);
  if(capacity===null)types[name].capacityKnown=false;
  else types[name].capacity+=capacity;
  return types;
 },{});
 const roomTypeRows=Object.entries(roomsByType);
 const operationalChecksIncomplete=errors.some(({label})=>
  ['Rooms','Housekeeping','Service requests'].includes(label)
 );
 const operationalAlerts=[];
 if(data?.rooms&&maintenanceRooms.length)operationalAlerts.push(`${maintenanceRooms.length} room(s) marked for maintenance.`);
 if(data?.housekeeping&&roomsToClean.length)operationalAlerts.push(`${roomsToClean.length} room(s) need housekeeping attention.`);
 if(data?.services&&activeServices.length)operationalAlerts.push(`${activeServices.length} service request(s) are unresolved.`);

 const selectPreset=name=>{
  const range=getPresetRange(name);
  setFrom(range.from);
  setTo(range.to);
  setPreset(name);
 };

 return(
  <>
   <div className="row" style={{justifyContent:'space-between'}}>
    <h1>Dashboard</h1>
    <div className="row">
     <Link className="tag" to="/admin/reservations">Reservations</Link>
     <Link className="tag" to="/admin/rooms">Rooms</Link>
     <Link className="tag" to="/admin/housekeeping">Housekeeping</Link>
     <Link className="tag" to="/admin/services">Service requests</Link>
     <button className="ghost" type="button" disabled={refreshing} onClick={()=>loadData(Boolean(data))}>
      {refreshing?'Refreshing...':'Refresh data'}
     </button>
    </div>
   </div>

   {errors.map(({label,error})=><div className="err" key={label}>{label}: {error}</div>)}
   {loading&&<div className="card">Loading dashboard data...</div>}

   <div className="card row">
    <strong>Reservation check-in date</strong>
    {['Today','This week','This month','This year'].map(name=>(
     <button
      className="ghost"
      type="button"
      key={name}
      aria-pressed={preset===name}
      onClick={()=>selectPreset(name)}
     >
      {name}
     </button>
    ))}
    <label>
     <small>From</small>
     <input type="date" value={from} onChange={event=>{setFrom(event.target.value);setPreset('')}}/>
    </label>
    <label>
     <small>To</small>
     <input type="date" value={to} onChange={event=>{setTo(event.target.value);setPreset('')}}/>
    </label>
   </div>
   {!rangeIsValid&&<div className="err">The reservation date range is invalid. Choose a start date before or equal to the end date.</div>}

   <div
    className="grid"
    style={{gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,240px),1fr))'}}
   >
    <Metric label="Total reservations" value={data?fmt(reservations.length,0):'N/A'} detail="All reservation records"/>
    <Metric label="Total rooms" value={data?.rooms?fmt(rooms.length,0):'N/A'}/>
    <Metric label="Available rooms" value={data?.rooms?fmt(roomCounts.Available||0,0):'N/A'}/>
    <Metric label="Occupied rooms" value={data?.rooms?fmt(roomCounts.Occupied||0,0):'N/A'}/>
   </div>

   <div className="card">
    <h3>Monthly reservations{monthly?.year?` (${monthly.year})`:''}</h3>
    {yearlyMonthly
     ?<Bars data={yearlyMonthly}/>
     :<Unavailable>Monthly reservation data is not available in the API response.</Unavailable>}
   </div>

   <div className="grid2">
    <div className="card">
     <h3>Reservations by status</h3>
     {data?.reservations
      ?rangeReservations.length?<Bars data={statusRows}/>:<ListEmpty>No reservations in this date range.</ListEmpty>
      :<Unavailable>Reservation status data is not available.</Unavailable>}
    </div>
    <div className="card">
     <h3>Most booked room types</h3>
     {roomTypeBookings?.length
      ?<Bars data={roomTypeBookings}/>
      :<Unavailable>Room-type booking counts are not available or no qualifying reservations exist.</Unavailable>}
    </div>
   </div>

   <div className="card">
    <h3>Recent reservations</h3>
    {data?.reservations
     ?<table><thead><tr><th>Reservation</th><th>Room</th><th>Guest</th><th>Stay</th><th>Status</th></tr></thead><tbody>
      <ReservationRows items={recentReservations}/>
     </tbody></table>
     :<Unavailable>Reservation data is not available.</Unavailable>}
   </div>

   <div className="grid2">
    <div className="card">
     <h3>Room availability &amp; occupancy</h3>
     {data?.rooms
      ?<table><thead><tr><th>Room status</th><th>Rooms</th></tr></thead><tbody>
       {['Available','Occupied','Cleaning','Maintenance'].map(status=><tr key={status}><td>{status}</td><td>{fmt(roomCounts[status]||0,0)}</td></tr>)}
       {Object.keys(roomCounts).filter(status=>!['Available','Occupied','Cleaning','Maintenance'].includes(status)).map(status=><tr key={status}><td>{status}</td><td>{fmt(roomCounts[status],0)}</td></tr>)}
      </tbody></table>
      :<Unavailable>Room availability data is not available.</Unavailable>}
     <Link to="/admin/rooms">Open room management</Link>
    </div>
    <div className="card">
     <h3>Room types &amp; capacity</h3>
     {data?.rooms
      ?roomTypeRows.length
       ?<table><thead><tr><th>Type</th><th>Rooms</th><th>Total capacity</th></tr></thead><tbody>
        {roomTypeRows.map(([name,details])=><tr key={name}><td>{name}</td><td>{fmt(details.count,0)}</td><td>{details.capacityKnown?fmt(details.capacity,0):'N/A'}</td></tr>)}
       </tbody></table>
       :<ListEmpty>No rooms are registered.</ListEmpty>
      :<Unavailable>Room type and capacity data is not available.</Unavailable>}
    </div>
    <div className="card">
     <h3>Housekeeping tasks</h3>
     {data?.housekeeping
      ?roomsToClean.length
       ?<table><thead><tr><th>Room</th><th>Type</th><th>Task status</th></tr></thead><tbody>
        {roomsToClean.slice(0,6).map(item=><tr key={item.roomId}><td>{item.roomId}</td><td>{item.type}</td><td><span className="tag">{item.status}</span></td></tr>)}
       </tbody></table>
       :<ListEmpty>No rooms currently require cleaning.</ListEmpty>
      :<Unavailable>Housekeeping data is not available.</Unavailable>}
     <Link to="/admin/housekeeping">Open housekeeping</Link>
    </div>
    <div className="card">
     <h3>Maintenance alerts</h3>
     {data?.rooms
      ?maintenanceRooms.length
       ?<table><thead><tr><th>Room</th><th>Type</th><th>Status</th></tr></thead><tbody>
        {maintenanceRooms.slice(0,6).map(room=><tr key={room.id}><td>{room.id}</td><td>{room.type}</td><td><span className="tag">{room.status}</span></td></tr>)}
       </tbody></table>
       :<ListEmpty>No rooms are marked for maintenance.</ListEmpty>
      :<Unavailable>Room maintenance data is not available.</Unavailable>}
    </div>
   </div>

   <div className="grid2">
    <div className="card">
     <h3>Recent guest activity</h3>
     {data?.reservations
      ?<><p>{fmt(guestIds.length,0)} distinct guest accounts with reservations in this date range; {fmt(returningGuests,0)} have multiple reservations in the range.</p>
       {recentGuestBookings.length
        ?<table><thead><tr><th>Guest account</th><th>Reservation</th><th>Stay starts</th><th>Status</th></tr></thead><tbody>
         {recentGuestBookings.map(item=><tr key={item.id}><td>#{item.userId}</td><td>#{item.id}</td><td>{item.from}</td><td><span className="tag">{item.status}</span></td></tr>)}
        </tbody></table>
        :<ListEmpty>No guest bookings in this date range.</ListEmpty>}
       </>
      :<Unavailable>Guest activity is not available without reservation data.</Unavailable>}
    </div>
    <div className="card">
     <h3>Service requests</h3>
     {data?.services
      ?<><p>{fmt(pendingServices.length,0)} pending / {fmt(activeServices.length,0)} unresolved requests</p>
       {services.length
        ?<table><thead><tr><th>Request</th><th>Service</th><th>Status</th><th>Created</th></tr></thead><tbody>
         {services.slice(0,5).map(item=><tr key={item.id}><td>#{item.id}</td><td>{item.type}</td><td><span className="tag">{item.status}</span></td><td>{item.at}</td></tr>)}
        </tbody></table>
        :<ListEmpty>No service requests have been recorded.</ListEmpty>}
       </>
      :<Unavailable>Service request data is not available.</Unavailable>}
     <Link to="/admin/services">Open service requests</Link>
    </div>
    <div className="card">
     <h3>Operational alerts</h3>
     {!data
      ?<Unavailable>Operational data is loading or unavailable.</Unavailable>
      :operationalAlerts.length
       ?<ul>{operationalAlerts.map(alert=><li key={alert}>{alert}</li>)}</ul>
       :operationalChecksIncomplete
        ?<Unavailable>Some operational checks could not be completed; see the data errors above.</Unavailable>
        :<ListEmpty>No outstanding room or service alerts.</ListEmpty>}
    </div>
    <div className="card">
     <h3>Notifications</h3>
     {data?.notifications
      ?unreadNotifications.length
       ?<table><tbody>{unreadNotifications.map(item=><tr key={item.id}><td>{item.text}</td><td>{item.at}</td></tr>)}</tbody></table>
       :<ListEmpty>No unread notifications.</ListEmpty>
      :<Unavailable>Admin notification data is unavailable.</Unavailable>}
     <Link to="/admin/notifications">Open notifications</Link>
    </div>
   </div>
  </>
 );
}
