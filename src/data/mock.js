export const users=[
{id:1,role:'admin',name:'Admin Smart',email:'admin@smarthotel.com',password:'Admin123!'},
{id:2,role:'client',name:'Sarah Ben Ali',email:'client@smarthotel.com',password:'Client123!'}];
export const rooms=[
{id:101,type:'Standard',price:90,guests:2,status:'Available',amenities:['WiFi','TV']},
{id:201,type:'Deluxe',price:150,guests:3,status:'Occupied',amenities:['WiFi','Balcony','Minibar']},
{id:301,type:'Executive',price:240,guests:3,status:'Available',amenities:['WiFi','Desk','Lounge']},
{id:401,type:'Presidential Suite',price:520,guests:5,status:'Maintenance',amenities:['WiFi','Jacuzzi','Butler']}];
export const reservations=[
{id:1,roomId:201,userId:2,from:'2026-12-10',to:'2026-12-14',status:'Confirmed'},
{id:2,roomId:301,userId:2,from:'2026-11-01',to:'2026-11-03',status:'Completed'}];
export const monthly=[32,41,38,55,61,72,80,76,64,58,49,66];
