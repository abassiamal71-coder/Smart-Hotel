// Frontend REST API client.
export const api={
 login:async(email,password)=>{
 const response=await fetch('/api/auth/login',{
 method:'POST',
 headers:{'Content-Type':'application/json'},
 body:JSON.stringify({email,password})
 });
 const data=await response.json();
 if(!response.ok)throw new Error(data.message||'Invalid email or password.');
 return data;
 },
 rooms:async()=>{
  const response=await fetch('/api/rooms');
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to load rooms.');
  return data;
 },
 saveRoom:async r=>{
  const response=await fetch('/api/rooms',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify(r)
  });
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to save room.');
  return data;
 },
 deleteRoom:async id=>{
  const response=await fetch(`/api/rooms/${id}`,{method:'DELETE'});
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to delete room.');
  return data;
 },
 reservations:async()=>{
  const response=await fetch('/api/reservations');
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to load reservations.');
  return data;
 },
 isAvailable:async(roomId,from,to)=>{
  const params=new URLSearchParams({roomId:String(roomId),from,to});
  const response=await fetch(`/api/reservations/availability?${params}`);
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to check availability.');
  return Boolean(data.available);
 },
 book:async b=>{
  const response=await fetch('/api/reservations',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify(b)
  });
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to create reservation.');
  return data;
 },
 setStatus:async(id,status)=>{
  const response=await fetch(`/api/reservations/${id}/status`,{
   method:'PATCH',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({status})
  });
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to update reservation.');
  return data;
 }
};

Object.assign(api,{
 notifications:async userId=>{
 const response=await fetch(`/api/notifications/${userId}`);
 const data=await response.json();
 if(!response.ok)throw new Error(data.message||'Failed to load notifications.');
 return data;
 },
 unread:async userId=>{
 const items=await api.notifications(userId);
 return items.filter(n=>!n.read).length;
 },
 markRead:async(userId,id)=>{
 const response=await fetch(`/api/notifications/${userId}/${id}/read`,{method:'PATCH'});
 const data=await response.json();
 if(!response.ok)throw new Error(data.message||'Failed to mark notification as read.');
 return data;
 },
 markAll:async userId=>{
 const response=await fetch(`/api/notifications/${userId}/read-all`,{method:'PATCH'});
 const data=await response.json();
 if(!response.ok)throw new Error(data.message||'Failed to mark notifications as read.');
 return data;
 },
 checkState:async id=>{
  const response=await fetch(`/api/check-ins/${id}`);
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to load check-in status.');
  return data;
 },
 checkIn:async id=>{
  const response=await fetch(`/api/check-ins/${id}/check-in`,{method:'POST'});
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Check-in failed.');
  return data;
 },
 checkOut:async id=>{
  const response=await fetch(`/api/check-ins/${id}/check-out`,{method:'POST'});
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Check-out failed.');
  return data;
 },
 services:async()=>{
  const response=await fetch('/api/services');
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to load services.');
  return data;
 },
 requestService:async(userId,type)=>{
  const response=await fetch('/api/services',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({userId,type})
  });
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to request service.');
  return data;
 },
 setService:async(id,status)=>{
  const response=await fetch(`/api/services/${id}/status`,{
   method:'PATCH',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({status})
  });
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to update service.');
  return data;
 },
 housekeeping:async()=>{
  const response=await fetch('/api/housekeeping');
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to load housekeeping.');
  return data;
 },
 setHK:async(id,status)=>{
  const response=await fetch(`/api/housekeeping/${id}`,{
   method:'PATCH',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({status})
  });
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to update housekeeping.');
  return data;
 },
 smartRoom:async(userId)=>{
 const response=await fetch(`/api/smart-room/${userId}`);
 const data=await response.json();
 if(!response.ok)throw new Error(data.message||'Failed to load smart room.');
 return data;
 },
 updateSmartRoom:async(userId,settings)=>{
 const response=await fetch(`/api/smart-room/${userId}`,{
 method:'PUT',
 headers:{'Content-Type':'application/json'},
 body:JSON.stringify(settings)
 });
 const data=await response.json();
 if(!response.ok)throw new Error(data.message||'Failed to save smart room.');
 return data;
 },
 analytics:async()=>{
  const response=await fetch('/api/analytics');
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to load analytics.');
  return data;
 },
 energyData:async()=>{
  const response=await fetch('/api/energy');
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to load energy data.');
  return data;
 },
 setEnergy:async(id,status)=>{
  const response=await fetch(`/api/energy/${id}/status`,{
   method:'PATCH',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({status})
  });
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to update energy status.');
  return data;
 },
 guestLeaves:async id=>{
  const response=await fetch(`/api/energy/${id}/guest-leaves`,{method:'POST'});
  const data=await response.json();
  if(!response.ok)throw new Error(data.message||'Failed to activate Eco Mode.');
  return data;
 }

});
