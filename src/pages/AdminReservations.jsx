import {useEffect,useState} from 'react';import {api} from '../services/api';
export default function AReserv(){const [r,setR]=useState([]);const [f,setF]=useState('');useEffect(()=>{api.reservations().then(setR)},[]);
return(<><h1>Reservations</h1><input placeholder="Filter by status" value={f} onChange={e=>setF(e.target.value)}/><div className="card"><table><tbody>
{r.filter(x=>x.status.toLowerCase().includes(f.toLowerCase())).map(x=><tr key={x.id}><td>#{x.id}</td><td>Room {x.roomId}</td><td>{x.from} to {x.to}</td><td><b className="tag">{x.status}</b></td>
<td>{['Confirmed','Rejected','Cancelled'].map(s=><button key={s} className="ghost" onClick={async()=>setR(await api.setStatus(x.id,s))}>{s}</button>)}</td></tr>)}</tbody></table></div></>)}
