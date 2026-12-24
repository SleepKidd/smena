import {openDB} from 'idb'
import {z} from 'zod'
import type {State} from './sim'
import type {Day} from './types'
const list=z.array(z.string())
const ticket=z.object({value:z.string(),asked:z.array(z.int().min(0).max(2)),seen:z.boolean(),verified:z.boolean(),note:z.string(),hints:list.max(6),attempts:z.int().nonnegative(),closed:z.boolean(),output:z.string(),code:z.string(),input:z.string()})
const state=z.object({id:z.int().min(1).max(150),selected:z.int().nonnegative(),tasks:z.array(ticket).min(1),volume:z.number().min(0).max(100),adapter:z.boolean(),site:z.boolean(),log:list,backup:z.boolean(),visited:list}).refine(s=>s.selected<s.tasks.length)
const schema=z.object({version:z.literal(2),current:state,history:z.array(state).max(150),replay:state.optional(),checkpoint:state.optional()})
export type Save=z.infer<typeof schema>
export const fresh=(s:State):Save=>({version:2,current:s,history:[]})
export function parse(raw:unknown){
 const old=raw as {version?:number,current?:State,history?:State[]}
 const data=old?.version===1 ? {...old,version:2,current:{visited:[],...old.current},history:old.history?.map(s=>({...s,visited:s.visited??[]}))}:raw
 return schema.parse(data)
}
export function validate(data:Save,days:Day[]){
 const {current,history,replay,checkpoint}=data
 if(history.some((s,i)=>s.id!==i+1 ||!s.tasks.every(a=>a.closed&&a.verified))||current.id!==Math.min(150,history.length+1)&&current.id!==history.length||replay&&replay.id>history.length||checkpoint&&checkpoint.id!==(replay??current).id) throw Error()
 for(const s of [current,...history,replay,checkpoint]){
 if(!s)continue
 const d=days.find(d=>d.id===s.id)
 if(!d||s.tasks.length!==d.tasks.length||s.tasks.some((a,i)=>!d.tasks[i].options.includes(a.value)||a.closed&&!a.verified)) throw Error()
 }
}
const db=()=>openDB('smena',1,{upgrade(db){db.createObjectStore('progress')}})
export async function read(){const raw=await (await db()).get('progress','local');return raw?parse(raw):null}
let last=Promise.resolve()
export function write(data:Save){
 last=last.catch(()=>{}).then(async()=>{await (await db()).put('progress',data,'local')})
 return last
}
