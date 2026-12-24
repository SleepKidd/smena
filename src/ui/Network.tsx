import {useEffect,useState} from 'react'
import {CircleCheck,TriangleAlert,Pause,Play,SkipForward,RotateCcw} from 'lucide-react'
import type {Props} from './Work'
import {online} from '../engine/sim'
export default function NetworkView({day,s,send,tab}:Props&{tab:number}){
 const dns=day.tasks.findIndex(t=>t.key==='dns')
 const resolver=dns<0?'10.0.0.2':s.tasks[dns].value
 const [cmd,setCmd]=useState('')
 const [history,setHistory]=useState<string[]>([])
 const [step,setStep]=useState(0),[running,setRunning]=useState(false),[speed,setSpeed]=useState(1)
 const route=['ПК','Коммутатор','Шлюз','DNS','Сайт']
 const last=!s.adapter?0:resolver!=='10.0.0.2'?3:4
 const result=!s.adapter?'Адаптер отключён':resolver!=='10.0.0.2'?'DNS не отвечает · '+resolver:!s.site?'Сервер доступен, сайт остановлен':'portal.office → 10.0.0.10 · сайт доступен'
 const connection=online(day,s)
 useEffect(()=>{setStep(0);setRunning(false)},[resolver,s.adapter,s.site])
 useEffect(()=>{if(!running)return;if(step>=last){setRunning(false);return}
 const timer=setTimeout(()=>setStep(step+1),900/speed);return ()=>clearTimeout(timer)},[running,step,speed,last])
 const run=()=>{
 const commands:Record<string,string>={help:'ip · ping 10.0.0.10 · dns portal.office · status · log',ip:'ПК 10.0.0.21 / 24 · Шлюз 10.0.0.1 · DNS '+resolver+' · '+(s.adapter?'подключён':'отключён'),'ping 10.0.0.10':s.adapter?'Ответ от 10.0.0.10 · 2 мс':'Нет связи с сетью','dns portal.office':!s.adapter||resolver!=='10.0.0.2'?result:'10.0.0.10',status:result,log:s.log.join('\n')}
 const value=cmd.trim().toLowerCase()
 setHistory([...history,'> '+value,commands[value]??'Неизвестная команда. Введи help.']);setCmd('')
 }
 if(tab===4)return <section className="work"><h2>Журнал смены</h2>{s.log.slice().reverse().map((line,i)=><p key={i}>{line}</p>)}<h3>Состояние служб</h3><p>{result}</p><p>{s.backup?'Есть проверенная ежедневная копия':'План резервного копирования не задан'}</p></section>
 if(tab===3)return <section className="work"><h2>Учебная консоль</h2><pre>{['Введи help для списка команд.',...history].join('\n')}</pre><form className="row" onSubmit={e=>{e.preventDefault();run()}}><input aria-label="Команда" value={cmd} onChange={e=>setCmd(e.target.value)}/><button>Выполнить</button></form></section>
 return <section className="work"><div className="between"><h2>Сеть офиса</h2><span className={connection?'ok':'warn'}>{connection?<CircleCheck/>:<TriangleAlert/>}{connection?'Работает':'Есть сбой'}</span></div>
 <div className="row"><button onClick={()=>send({type:'adapter'})}>Адаптер: {s.adapter?'включён':'выключен'}</button><button onClick={()=>send({type:'site'})}>Сайт: {s.site?'включён':'выключен'}</button></div>
 <div className="route">{route.map((node,i)=><span key={node} className={i===step?'active':''}>{node}</span>)}</div>
 <div className="row"><button onClick={()=>{if(step>=last)setStep(0);setRunning(!running)}}>{running?<Pause/>:<Play/>}{running?'Пауза':'Запрос'}</button><button onClick={()=>{setRunning(false);setStep(Math.min(last,step+1))}}><SkipForward/>Шаг</button><button onClick={()=>{setStep(0);setRunning(false)}} aria-label="Сначала"><RotateCcw/></button><select aria-label="Скорость" value={speed} onChange={e=>setSpeed(+e.target.value)}>{[.5,1,2].map(n=><option key={n}>{n}</option>)}</select></div>
 <p>{step===last?result:['Запрос к portal.office','Передача в офисной сети','Проверка маршрута','Поиск адреса сайта'][step]}</p>
 <h3>Сравнение компьютеров</h3><p>ПК сотрудника: 10.0.0.21 · DNS {resolver}</p><p>Соседний ПК: 10.0.0.22 · DNS 10.0.0.2</p><p>Сервер 10.0.0.10: {s.adapter?'доступен по адресу':'нет связи'}</p>
 {dns>=0&&<label>Сервер DNS<select value={resolver} onChange={e=>send({type:'change',value:e.target.value})}>{day.tasks[dns].options.map(x=><option key={x}>{x}</option>)}</select></label>}
 </section>
}
