import {useEffect,useState} from 'react';
import {api} from '../services/api';
import {NavLink,Outlet,useNavigate} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';

export default function Shell({links}){
 const {user,logout}=useAuth();
 const nav=useNavigate();
 const base='/'+user.role;
 const [n,setN]=useState(0);

 useEffect(()=>{
  let active=true;

  const refresh=async()=>{
   try{
    const count=await api.unread(user.id);
    if(active)setN(count);
   }catch(error){
    console.error('Unread notifications error:',error);
   }
  };

  refresh();
  const timer=setInterval(refresh,3000);
  return ()=>{
   active=false;
   clearInterval(timer);
  };
 },[user.id]);

 return(
  <div className="shell">
   <aside>
    <h2>Smart Hotel</h2>
    <small>{user.role==='admin'?'Administration':'Guest space'}</small>
    <nav>
     {links.map(([p,l])=>(
      <NavLink key={p} end to={p?`${base}/${p}`:base}>
       {l}
       {p==='notifications'&&n>0&&<em className="badge">{n}</em>}
      </NavLink>
     ))}
    </nav>
    <button className="ghost" onClick={()=>{logout();nav('/login')}}>
     Sign out
    </button>
   </aside>
   <main><Outlet/></main>
  </div>
 );
}
