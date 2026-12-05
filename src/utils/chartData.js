export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const NAMES=MONTHS.map(m=>m.toLowerCase());

export const pick=(obj,keys)=>{
 if(!obj||typeof obj!=='object')return undefined;
 for(const k of keys){
  if(obj[k]!==undefined&&obj[k]!==null)return obj[k];
 }
 return undefined;
};

export const toNum=value=>{
 if(value===null||value===undefined||value==='')return null;
 if(typeof value==='boolean'||typeof value==='object')return null;
 const n=typeof value==='number'?value:Number(String(value).trim().replace(',','.'));
 return Number.isFinite(n)?n:null;
};

export const fmt=(value,maxDecimals)=>{
 const n=toNum(value);
 if(n===null)return '—';
 const d=maxDecimals??(n!==0&&Math.abs(n)<1?3:Math.abs(n)<100?2:1);
 return n.toLocaleString(undefined,{maximumFractionDigits:d});
};

function parseMonth(key){
 if(typeof key==='number')return {m:key};
 const s=String(key).trim();
 const iso=s.match(/^(\d{4})[-/](\d{1,2})/);
 if(iso)return {y:Number(iso[1]),m:Number(iso[2])};
 if(/^\d{1,2}$/.test(s))return {m:Number(s)};
 const i=NAMES.indexOf(s.slice(0,3).toLowerCase());
 return i>=0?{m:i+1}:null;
}

const MONTH_VALUE_KEYS=['count','value','reservations','bookings','total','n'];

// Retourne toujours 12 valeurs (Jan à Dec). Un mois absent vaut 0 réservation.
// Retourne null si la donnée est absente ou illisible.
export function toMonthly(raw){
 if(raw===null||raw===undefined||typeof raw!=='object')return null;
 const entries=[];
 if(Array.isArray(raw)){
  raw.forEach((item,index)=>{
   if(item!==null&&typeof item==='object'){
    const key=pick(item,['month','m','period','date','label','name']);
    entries.push({key:key===undefined?index+1:key,value:toNum(pick(item,MONTH_VALUE_KEYS))});
   }else{
    entries.push({key:index+1,value:toNum(item)});
   }
  });
 }else{
  Object.entries(raw).forEach(([key,item])=>{
   const value=item!==null&&typeof item==='object'?toNum(pick(item,MONTH_VALUE_KEYS)):toNum(item);
   entries.push({key,value});
  });
 }
 const parsed=entries
  .map(e=>({...e,when:parseMonth(e.key)}))
  .filter(e=>e.when&&e.value!==null);
 const years=parsed.map(e=>e.when.y).filter(Boolean);
 const year=years.length?Math.max(...years):null;
 const rows=parsed.filter(e=>!e.when.y||e.when.y===year);
 const zeroBased=rows.some(e=>e.when.m===0)&&!rows.some(e=>e.when.m===12);
 const values=Array(12).fill(0);
 rows.forEach(e=>{
  const m=e.when.m+(zeroBased?1:0);
  if(m>=1&&m<=12)values[m-1]+=e.value;
 });
 return {values,year};
}

// Convertit [{name,value}], [[name,value]] ou {name:value} en [[name,value]].
export function toPairs(
 raw,
 nameKeys=['name','type','label','service','roomType','room_type','category'],
 valueKeys=['value','count','total','requests','bookings','n']
){
 if(raw===null||raw===undefined||typeof raw!=='object')return null;
 const out=[];
 if(Array.isArray(raw)){
  raw.forEach(item=>{
   if(Array.isArray(item)){
    const v=toNum(item[1]);
    if(item[0]!==undefined&&v!==null)out.push([String(item[0]),v]);
   }else if(item&&typeof item==='object'){
    const name=pick(item,nameKeys);
    const v=toNum(pick(item,valueKeys));
    if(name!==undefined&&v!==null)out.push([String(name),v]);
   }
  });
 }else{
  Object.entries(raw).forEach(([name,item])=>{
   const v=item!==null&&typeof item==='object'?toNum(pick(item,valueKeys)):toNum(item);
   if(v!==null)out.push([name,v]);
  });
 }
 return out;
}

export function unwrapAnalytics(res){
 if(!res||typeof res!=='object'||Array.isArray(res))return null;
 const known=['monthly','reservations','occupancy','roomTypes','popularServices'];
 if(known.some(k=>k in res))return res;
 const inner=pick(res,['data','analytics','result']);
 return inner&&typeof inner==='object'&&!Array.isArray(inner)?inner:res;
}

const SERIES_KEYS=['kwh','readings','consumption','usage','history','weekly','daily','last7Days','energy'];
const TOTAL_KEYS=['totalKwh','kwhTotal','total','kwh','consumption','usage','energy'];

function dayLabel(value){
 if(value===undefined||value===null)return null;
 const s=String(value);
 if(/^\d{4}-\d{2}-\d{2}/.test(s)){
  const d=new Date(s.slice(0,10)+'T00:00:00');
  if(!Number.isNaN(d.getTime()))return d.toLocaleDateString('en-US',{weekday:'short'});
 }
 return s.length>10?s.slice(0,10):s;
}

// Lit les relevés réels d'une chambre. Retourne null s'il n'y en a aucun.
export function energyReadings(room){
 for(const key of SERIES_KEYS){
  const series=room?.[key];
  if(!Array.isArray(series)||!series.length)continue;
  const values=[];
  const labels=[];
  series.forEach(item=>{
   if(item!==null&&typeof item==='object'){
    values.push(toNum(pick(item,['kwh','value','consumption','usage','energy'])));
    labels.push(dayLabel(pick(item,['day','date','label','name','time'])));
   }else{
    values.push(toNum(item));
    labels.push(null);
   }
  });
  if(values.some(v=>v!==null)){
   return {values,labels,total:values.reduce((a,v)=>a+(v??0),0)};
  }
 }
 for(const key of TOTAL_KEYS){
  const total=toNum(room?.[key]);
  if(total!==null)return {values:[],labels:[],total};
 }
 return null;
}

// Normalise la réponse de /api/energy en liste de chambres. null si illisible.
export function toEnergyRooms(raw){
 let list=Array.isArray(raw)?raw:pick(raw,['rooms','data','items','results','energy']);
 if(!Array.isArray(list)&&raw&&typeof raw==='object'){
  const values=Object.values(raw);
  if(values.length&&values.every(v=>v&&typeof v==='object'&&!Array.isArray(v))){
   list=Object.entries(raw).map(([key,value])=>({id:key,...value}));
  }
 }
 if(!Array.isArray(list))return null;
 return list
  .filter(r=>r&&typeof r==='object')
  .map((r,index)=>{
   const id=pick(r,['id','roomId','room_id','roomNumber','room_number','room','number']);
   return {
    raw:r,
    id:id===undefined?`row-${index+1}`:id,
    status:String(pick(r,['status','mode','state'])??''),
    reading:energyReadings(r)
   };
  });
}