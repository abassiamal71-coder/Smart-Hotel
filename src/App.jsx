import {Routes,Route,Navigate} from 'react-router-dom';import {useAuth} from './context/AuthContext';
import Login from './pages/Login';import Shell from './layouts/Shell';
import CDash from './pages/ClientDashboard';import Booking from './pages/Booking';import SmartRoom from './pages/SmartRoom';
import CheckIn from './pages/CheckIn';import Concierge from './pages/Concierge';import Calendar from './pages/Calendar';import Notifications from './pages/Notifications';import AdminServices from './pages/AdminServices';import Housekeeping from './pages/Housekeeping';import Energy from './pages/Energy';import Analytics from './pages/Analytics';
import ADash from './pages/AdminDashboard';import ARooms from './pages/AdminRooms';import AReserv from './pages/AdminReservations';
const Guard=({role,children})=>{const{user}=useAuth();if(!user)return <Navigate to="/login"/>;if(user.role!==role)return <Navigate to={'/'+user.role}/>;return children};
export default function App(){const{user}=useAuth();return(<Routes>
 <Route path="/login" element={<Login/>}/>
 <Route path="/client" element={<Guard role="client"><Shell links={[['','Dashboard'],['book','Book a room'],['room','Smart room'],['calendar','Availability'],['checkin','Check-in / out'],['concierge','Concierge'],['notifications','Notifications']]}/></Guard>}>
  <Route index element={<CDash/>}/><Route path="book" element={<Booking/>}/><Route path="room" element={<SmartRoom/>}/><Route path="calendar" element={<Calendar/>}/><Route path="checkin" element={<CheckIn/>}/><Route path="concierge" element={<Concierge/>}/><Route path="notifications" element={<Notifications/>}/></Route>
 <Route path="/admin" element={<Guard role="admin"><Shell links={[['','Dashboard'],['rooms','Rooms'],['reservations','Reservations'],['analytics','Analytics'],['energy','Energy'],['housekeeping','Housekeeping'],['services','Service requests'],['notifications','Notifications']]}/></Guard>}>
  <Route index element={<ADash/>}/><Route path="rooms" element={<ARooms/>}/><Route path="reservations" element={<AReserv/>}/><Route path="analytics" element={<Analytics/>}/><Route path="energy" element={<Energy/>}/><Route path="housekeeping" element={<Housekeeping/>}/><Route path="services" element={<AdminServices/>}/><Route path="notifications" element={<Notifications/>}/></Route>
 <Route path="*" element={<Navigate to={user?'/'+user.role:'/login'}/>}/></Routes>)}
