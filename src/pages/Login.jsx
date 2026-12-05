import {useState} from 'react';import {useNavigate} from 'react-router-dom';import {useAuth} from '../context/AuthContext';
export default function Login(){const{login}=useAuth();const nav=useNavigate();
const [f,setF]=useState({email:'',password:''});const [show,setShow]=useState(false);const [err,setErr]=useState('');
const submit=async e=>{e.preventDefault();const email=f.email.trim().toLowerCase();if(!/\S+@\S+\.\S+/.test(email))return setErr('Enter a valid email address.');if(f.password.length<6)return setErr('Password must have at least 6 characters.');
 try{const u=await login(email,f.password);nav('/'+u.role)}catch(x){setErr(x.message)}};
return(<div className="login"><form onSubmit={submit}><h1>Smart Hotel</h1><p>Sign in to manage or book your stay.</p>
<input placeholder="Email" value={f.email} onChange={e=>setF({...f,email:e.target.value})}/>
<div className="row"><input type={show?'text':'password'} placeholder="Password" value={f.password} onChange={e=>setF({...f,password:e.target.value})}/><button type="button" className="ghost" onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div>
<label><input type="checkbox"/> Remember me</label>{err&&<div className="err">{err}</div>}
<button>Sign in</button><small>Demo admin: admin@smarthotel.com / Admin123!<br/>Demo client: client@smarthotel.com / Client123!</small></form></div>)}
