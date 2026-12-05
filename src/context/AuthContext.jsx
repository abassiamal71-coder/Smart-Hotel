import {createContext,useContext,useState} from 'react';import {api} from '../services/api';
const C=createContext();export const useAuth=()=>useContext(C);
export function AuthProvider({children}){
 const [user,setUser]=useState(()=>JSON.parse(sessionStorage.getItem('u')||'null'));
 const login=async(e,p)=>{const u=await api.login(e,p);sessionStorage.setItem('u',JSON.stringify(u));setUser(u);return u};
 const logout=()=>{sessionStorage.removeItem('u');setUser(null)};
 return <C.Provider value={{user,login,logout}}>{children}</C.Provider>}
