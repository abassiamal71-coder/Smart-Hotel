import {useEffect,useState} from 'react';
import {api} from '../services/api';
import Bars from '../components/Bars';
import {MONTHS,fmt,toMonthly,toNum,toPairs,unwrapAnalytics} from '../utils/chartData';

const count=value=>Array.isArray(value)?value.length:toNum(value);
const kpiGridStyle={
 gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,190px),1fr))',
 alignItems:'stretch'
};
const kpiCardStyle={
 minWidth:0,
 minHeight:112,
 justifyContent:'space-between'
};
const kpiValueStyle={
 margin:0,
 minWidth:0,
 overflow:'hidden',
 textOverflow:'ellipsis',
 whiteSpace:'nowrap',
 fontSize:'clamp(1.05rem,1.35vw,1.55rem)',
 lineHeight:1.2,
 fontVariantNumeric:'tabular-nums'
};

export default function Analytics(){
 const [data,setData]=useState(null);
 const [error,setError]=useState('');

 useEffect(()=>{
  let active=true;

  api.analytics()
   .then(result=>{
    if(!active)return;
    const d=unwrapAnalytics(result);
    if(!d)setError('Unexpected response from /api/analytics.');
    else setData(d);
   })
   .catch(err=>{if(active)setError(err.message)});

  return ()=>{active=false};
 },[]);

 if(error)return <><h1>Analytics</h1><div className="err">{error}</div></>;
 if(!data)return <><h1>Analytics</h1><div className="card">Loading analytics...</div></>;

 const occupied=count(data.occupiedRooms);
 const available=count(data.availableRooms);
 let occupancy=toNum(data.occupancy);
 if(occupancy===null&&occupied!==null&&available!==null&&occupied+available>0){
  occupancy=(occupied/(occupied+available))*100;
 }
 const energy=toNum(data.energyKwh);
 const bookingValue=toNum(data.estimatedBookingValue);

 const stats=[
  ['Reservations',count(data.reservations)===null?'—':fmt(count(data.reservations),0)],
  ['Occupancy',occupancy===null?'—':fmt(occupancy,1)+'%'],
  ['Available rooms',available===null?'—':fmt(available,0)],
  ['Occupied rooms',occupied===null?'—':fmt(occupied,0)],
  ['Energy (7 days)',energy===null?'—':fmt(energy)+' kWh'],
  ['Estimated booking value',bookingValue===null?'—':fmt(bookingValue,2)+' USD']
 ];

 const monthly=toMonthly(data.monthly);
 const roomTypes=toPairs(data.roomTypes);
 const services=toPairs(data.popularServices);
 const chartStyle={height:225,width:'100%'};
 const monthlyTotal=monthly?.values.reduce((sum,value)=>sum+value,0);

 return(
  <>
   <div>
    <h1>Analytics</h1>
    <small>Hotel performance and booking activity from current system data.</small>
   </div>

   <div className="grid" style={kpiGridStyle}>
    {stats.map(([label,value])=>(
     <div className="card" key={label} style={kpiCardStyle}>
      <small>{label}</small>
      <h2 style={kpiValueStyle} title={value}>{value}</h2>
     </div>
    ))}
   </div>

   <div className="card" style={{minWidth:0}}>
    <div className="row" style={{justifyContent:'space-between',alignItems:'flex-start'}}>
     <div>
      <h3>Monthly reservations{monthly?.year?` (${monthly.year})`:''}</h3>
      <small>Reservation volume recorded per calendar month.</small>
     </div>
     {monthly&&<span className="tag">Year total: {fmt(monthlyTotal,0)}</span>}
    </div>
    {monthly
     ?<Bars
      data={monthly.values.map((value,index)=>[MONTHS[index],value])}
      style={chartStyle}
      barMaxHeight={170}
     />
     :<div style={{opacity:.7,padding:'12px 0'}}>Monthly data is not available in the API response.</div>}
   </div>

   <div className="grid2">
    <div className="card" style={{minWidth:0}}>
     <div>
      <h3>Most requested room types</h3>
      <small>Reservations grouped by room type.</small>
     </div>
     {roomTypes&&roomTypes.length
      ?<Bars data={roomTypes} style={chartStyle} barMaxHeight={170}/>
      :<div style={{opacity:.7,padding:'12px 0'}}>No room type data yet.</div>}
    </div>
    <div className="card" style={{minWidth:0}}>
     <div>
      <h3>Most popular services</h3>
      <small>Service requests recorded by the system.</small>
     </div>
     {services&&services.length
      ?<Bars data={services} style={chartStyle} barMaxHeight={170}/>
      :<div style={{opacity:.7,padding:'12px 0'}}>No service requests yet.</div>}
    </div>
   </div>
  </>
 );
}