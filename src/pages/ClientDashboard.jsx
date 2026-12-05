import {useEffect,useState} from 'react';import {Link} from 'react-router-dom';import {api} from '../services/api';import {useAuth} from '../context/AuthContext';
export default function CDash(){const{user}=useAuth();const [r,setR]=useState([]);useEffect(()=>{api.reservations().then(x=>setR(x.filter(y=>y.userId===user.id)))},[]);
return(<><h1>Welcome, {user.name}</h1><div className="card"><h3>Your reservations</h3>{r.length===0&&<p>No reservations yet. <Link to="book">Book a room</Link></p>}
{r.map(x=><p key={x.id}>Room {x.roomId}: {x.from} to {x.to} <b className="tag">{x.status}</b></p>)}</div></>)}
