import {useEffect,useState} from 'react';import {api} from '../services/api';
const S=['Available','Occupied','Cleaning','Maintenance'];
export default function ARooms(){const [rooms,setRooms]=useState([]);const [n,setN]=useState({id:'',type:'Standard',price:100});useEffect(()=>{api.rooms().then(setRooms)},[]);
const add=async()=>{if(!n.id)return;setRooms(await api.saveRoom({...n,id:+n.id,price:+n.price,guests:2,amenities:['WiFi'],status:'Available'}));setN({...n,id:''})};
return(<><h1>Rooms</h1><div className="card row"><input placeholder="Room no." value={n.id} onChange={e=>setN({...n,id:e.target.value})}/><input type="number" value={n.price} onChange={e=>setN({...n,price:e.target.value})}/><button onClick={add}>Add room</button></div>
<div className="card"><table><tbody>{rooms.map(r=><tr key={r.id}><td>{r.id}</td><td>{r.type}</td><td>{r.price} USD</td>
<td><select value={r.status} onChange={async e=>setRooms(await api.saveRoom({...r,status:e.target.value}))}>{S.map(s=><option key={s}>{s}</option>)}</select></td>
<td><button className="ghost" onClick={async()=>setRooms(await api.deleteRoom(r.id))}>Delete</button></td></tr>)}</tbody></table></div></>)}
