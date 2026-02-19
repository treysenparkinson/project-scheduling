import { useState, useMemo, useCallback, useRef } from "react";

const COLORS = ["#6366f1","#f43f5e","#10b981","#f59e0b","#8b5cf6","#ec4899","#14b8a6","#f97316","#3b82f6","#84cc16"];
const PRIORITIES = ["Low","Medium","High"];
const STATUSES = ["Not Started","In Progress","On Hold","Completed"];
const PRI_C = {Low:"#10b981",Medium:"#f59e0b",High:"#f43f5e"};
const STA_C = {"Not Started":"#94a3b8","In Progress":"#3b82f6","On Hold":"#f59e0b",Completed:"#10b981"};

const toDS = dt => dt.toISOString().split("T")[0];
const NOW = new Date();
const TD = toDS(NOW);
const addD = (ds,n) => {const d=new Date(ds+"T12:00:00");d.setDate(d.getDate()+n);return toDS(d);};
const diffD = (a,b) => Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/864e5);
const fm = ds => new Date(ds+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"});
const uid = () => "t"+Math.random().toString(36).substr(2,8);

const mkPeople = () => [
  {id:1,name:"Alice Johnson",role:"Designer",cap:8},{id:2,name:"Bob Smith",role:"Developer",cap:8},
  {id:3,name:"Carol Davis",role:"Developer",cap:8},{id:4,name:"Dan Wilson",role:"PM",cap:8},
  {id:5,name:"Eva Martinez",role:"QA",cap:8},{id:6,name:"Frank Lee",role:"Developer",cap:8},
  {id:7,name:"Grace Kim",role:"Designer",cap:8},{id:8,name:"Henry Chen",role:"DevOps",cap:8},
  {id:9,name:"Ivy Patel",role:"Developer",cap:8},{id:10,name:"Jack Brown",role:"QA",cap:8},
  {id:11,name:"Karen White",role:"PM",cap:6},{id:12,name:"Leo Garcia",role:"Developer",cap:8},
  {id:13,name:"Mia Thomas",role:"Designer",cap:8},{id:14,name:"Noah Scott",role:"Developer",cap:8},
  {id:15,name:"Olivia Hall",role:"QA",cap:8},{id:16,name:"Pete Young",role:"DevOps",cap:6},
  {id:17,name:"Quinn Adams",role:"Developer",cap:8}
];

const mkTasks = () => {
  const ids = [uid(),uid(),uid(),uid(),uid(),uid(),uid(),uid(),uid()];
  return [
    {id:ids[0],title:"Project Kickoff",start:addD(TD,-2),end:TD,pri:"High",status:"Completed",team:[4,1,2],color:"#6366f1",hpd:4,notes:"Initial planning meeting",subs:[],deps:[]},
    {id:ids[1],title:"UI Design",start:addD(TD,1),end:addD(TD,8),pri:"High",status:"In Progress",team:[1,7,13],color:"#f43f5e",hpd:6,notes:"Design screens & components",
      subs:[
        {id:ids[5],title:"Wireframes",start:addD(TD,1),end:addD(TD,3),pri:"High",status:"Completed",team:[1],color:"#f43f5e",hpd:6,notes:"",deps:[]},
        {id:ids[6],title:"Visual Design",start:addD(TD,4),end:addD(TD,6),pri:"High",status:"In Progress",team:[7],color:"#f43f5e",hpd:6,notes:"",deps:[ids[5]]},
        {id:ids[7],title:"Prototyping",start:addD(TD,7),end:addD(TD,8),pri:"Medium",status:"Not Started",team:[13],color:"#f43f5e",hpd:4,notes:"",deps:[ids[6]]}
      ],deps:[ids[0]]},
    {id:ids[2],title:"Backend Dev",start:addD(TD,1),end:addD(TD,12),pri:"High",status:"In Progress",team:[2,3,6,9],color:"#10b981",hpd:8,notes:"API & database",
      subs:[
        {id:ids[8],title:"Database Schema",start:addD(TD,1),end:addD(TD,3),pri:"High",status:"Completed",team:[2],color:"#10b981",hpd:8,notes:"",deps:[]}
      ],deps:[ids[0]]},
    {id:ids[3],title:"QA Testing",start:addD(TD,13),end:addD(TD,18),pri:"High",status:"Not Started",team:[5,10,15],color:"#f59e0b",hpd:8,notes:"Full regression",subs:[],deps:[ids[1],ids[2]]},
    {id:ids[4],title:"Presentation",start:addD(TD,19),end:addD(TD,20),pri:"Medium",status:"Not Started",team:[4,1],color:"#8b5cf6",hpd:4,notes:"Client demo",subs:[],deps:[ids[3]]}
  ];
};

const Badge = ({t,c,sm}) => <span style={{display:"inline-block",padding:sm?"1px 6px":"2px 8px",borderRadius:10,fontSize:sm?10:11,fontWeight:600,background:c+"22",color:c,border:`1px solid ${c}44`,marginRight:4,marginBottom:2}}>{t}</span>;

export default function App(){
  const [view,setView] = useState("gantt");
  const [tasks,setTasks] = useState(mkTasks);
  const [people] = useState(mkPeople);
  const [fStat,setFStat] = useState("All");
  const [fPer,setFPer] = useState("All");
  const [modal,setModal] = useState(null);
  const [gStart,setGStart] = useState(addD(TD,-5));
  const [gEnd,setGEnd] = useState(addD(TD,25));
  const [exp,setExp] = useState({});

  const allItems = useMemo(()=>{
    let r=[];
    tasks.forEach(t=>{r.push({...t,isSub:false,pid:null});(t.subs||[]).forEach(s=>r.push({...s,isSub:true,pid:t.id}));});
    return r;
  },[tasks]);

  const filtered = useMemo(()=>tasks.filter(t=>{
    if(fStat!=="All"&&t.status!==fStat) return false;
    if(fPer!=="All"){const p=+fPer;if(!t.team.includes(p)&&!(t.subs||[]).some(s=>s.team.includes(p))) return false;}
    return true;
  }),[tasks,fStat,fPer]);

  const bookedHrs = useCallback((pid,date)=>{
    let h=0;
    tasks.forEach(t=>{
      if(t.team.includes(pid)&&date>=t.start&&date<=t.end) h+=(t.hpd||0)/Math.max(1,t.team.length);
      (t.subs||[]).forEach(s=>{if(s.team.includes(pid)&&date>=s.start&&date<=s.end) h+=(s.hpd||0)/Math.max(1,s.team.length);});
    });
    return h;
  },[tasks]);

  const updTask = (id,upd,pid=null) => setTasks(p=>p.map(t=>{
    if(pid){if(t.id===pid) return{...t,subs:(t.subs||[]).map(s=>s.id===id?{...s,...upd}:s)};return t;}
    if(t.id===id) return{...t,...upd};return t;
  }));

  const delTask = (id,pid=null) => setTasks(p=>{
    let n=pid?p.map(t=>t.id===pid?{...t,subs:(t.subs||[]).filter(s=>s.id!==id)}:t):p.filter(t=>t.id!==id);
    return n.map(t=>({...t,deps:(t.deps||[]).filter(d=>d!==id),subs:(t.subs||[]).map(s=>({...s,deps:(s.deps||[]).filter(d=>d!==id)}))}));
  });

  const cascadeDeps = (movedId,delta) => setTasks(p=>p.map(t=>{
    let nt={...t,subs:[...(t.subs||[])]};
    if((t.deps||[]).includes(movedId)){nt.start=addD(t.start,delta);nt.end=addD(t.end,delta);nt.subs=nt.subs.map(s=>({...s,start:addD(s.start,delta),end:addD(s.end,delta)}));}
    else nt.subs=nt.subs.map(s=>(s.deps||[]).includes(movedId)?{...s,start:addD(s.start,delta),end:addD(s.end,delta)}:s);
    return nt;
  }));

  const toggleDep = (taskId,depId) => setTasks(p=>p.map(t=>{
    if(t.id===taskId){const d=t.deps||[];return{...t,deps:d.includes(depId)?d.filter(x=>x!==depId):[...d,depId]};}
    return{...t,subs:(t.subs||[]).map(s=>{if(s.id===taskId){const d=s.deps||[];return{...s,deps:d.includes(depId)?d.filter(x=>x!==depId):[...d,depId]};}return s;})};
  }));

  const pName = id => {const p=people.find(x=>x.id===id);return p?p.name.split(" ")[0]:"?";};

  const openNew = (pid=null) => setModal({type:"edit",data:{id:null,title:"",start:TD,end:addD(TD,3),pri:"Medium",status:"Not Started",team:[],color:COLORS[Math.floor(Math.random()*10)],hpd:4,notes:"",subs:[],deps:[]},parentId:pid});
  const openEdit = (t,pid=null) => setModal({type:"edit",data:{...t},parentId:pid});
  const openDetail = t => setModal({type:"detail",data:t,parentId:null});
  const openDeps = (id) => setModal({type:"deps",data:allItems.find(x=>x.id===id),parentId:null});
  const openAvail = () => setModal({type:"avail",data:null,parentId:null});
  const closeModal = () => setModal(null);

  const saveTask = (ed,parentId) => {
    if(!ed.title.trim()) return;
    if(ed.id){updTask(ed.id,ed,parentId);}
    else{
      const nw={...ed,id:uid()};
      if(parentId) setTasks(p=>p.map(t=>t.id===parentId?{...t,subs:[...(t.subs||[]),nw]}:t));
      else setTasks(p=>[...p,nw]);
    }
    closeModal();
  };

  const views = [{id:"gantt",icon:"📊",label:"Gantt"},{id:"tasks",icon:"📋",label:"Tasks"},{id:"team",icon:"👥",label:"Team"},{id:"analytics",icon:"📈",label:"Analytics"},{id:"calendar",icon:"📅",label:"Calendar"}];

  const sel = {background:"#2a2a3e",color:"#e2e8f0",border:"1px solid #444",borderRadius:4,padding:"4px 8px",fontSize:11};

  // ---- GANTT ----
  const renderGantt = () => {
    const days=[];let c=gStart;while(c<=gEnd){days.push(c);c=addD(c,1);}
    const cW=36,rH=34,lW=200;
    const rows=[];
    filtered.forEach(t=>{rows.push({...t,isSub:false,pid:null});if(exp[t.id])(t.subs||[]).forEach(s=>rows.push({...s,isSub:true,pid:t.id}));});
    const dToX = d => diffD(gStart,d)*cW;

    const handleDrag = (e,item,mode) => {
      e.preventDefault();
      const sx=e.clientX, os=item.start, oe=item.end;
      const onM = me => {
        const dx=Math.round((me.clientX-sx)/cW);
        if(mode==="move") updTask(item.id,{start:addD(os,dx),end:addD(oe,dx)},item.isSub?item.pid:null);
        else if(mode==="left"){const ns=addD(os,dx);if(ns<=oe) updTask(item.id,{start:ns},item.isSub?item.pid:null);}
        else{const ne=addD(oe,dx);if(ne>=os) updTask(item.id,{end:ne},item.isSub?item.pid:null);}
      };
      const onU = me => {
        document.removeEventListener("mousemove",onM);document.removeEventListener("mouseup",onU);
        if(mode==="move"){const dx=Math.round((me.clientX-sx)/cW);if(dx!==0)cascadeDeps(item.id,dx);}
      };
      document.addEventListener("mousemove",onM);document.addEventListener("mouseup",onU);
    };

    return (
      <div>
        <div style={{display:"flex",gap:8,marginBottom:12,alignItems:"center",flexWrap:"wrap"}}>
          <label style={{fontSize:11,color:"#94a3b8"}}>From</label>
          <input type="date" value={gStart} onChange={e=>setGStart(e.target.value)} style={sel}/>
          <label style={{fontSize:11,color:"#94a3b8"}}>To</label>
          <input type="date" value={gEnd} onChange={e=>setGEnd(e.target.value)} style={sel}/>
          <button onClick={()=>{setGStart(addD(TD,-5));setGEnd(addD(TD,25));}} style={{...sel,cursor:"pointer",background:"#6366f1",color:"#fff",border:"none",fontWeight:600}}>Reset</button>
        </div>
        <div style={{overflowX:"auto",border:"1px solid #333",borderRadius:8,background:"#1a1a2e"}}>
          <div style={{display:"inline-flex",minWidth:lW+days.length*cW,flexDirection:"column"}}>
            {/* Header */}
            <div style={{display:"flex",borderBottom:"1px solid #444"}}>
              <div style={{minWidth:lW,maxWidth:lW,padding:"0 10px",display:"flex",alignItems:"center",fontSize:12,color:"#94a3b8",fontWeight:600,height:32,borderRight:"1px solid #333",position:"sticky",left:0,background:"#1a1a2e",zIndex:5}}>Task</div>
              {days.map(day=>{const wk=[0,6].includes(new Date(day+"T12:00:00").getDay());const isT=day===TD;
                return <div key={day} style={{minWidth:cW,maxWidth:cW,height:32,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,color:isT?"#6366f1":wk?"#555":"#777",fontWeight:isT?700:400,background:wk?"#12121e":"transparent",borderRight:"1px solid #1e1e30"}}>{new Date(day+"T12:00:00").getDate()}</div>;
              })}
            </div>
            {/* Rows */}
            {rows.map(r=>(
              <div key={r.id} style={{display:"flex",height:rH,borderBottom:"1px solid #222"}}>
                <div style={{minWidth:lW,maxWidth:lW,display:"flex",alignItems:"center",gap:4,padding:"0 8px",borderRight:"1px solid #333",position:"sticky",left:0,background:"#1a1a2e",zIndex:5,cursor:"pointer"}} onClick={()=>openDetail(r)}>
                  {!r.isSub&&(r.subs||[]).length>0&&<span style={{fontSize:10,color:"#94a3b8",cursor:"pointer",width:14,flexShrink:0}} onClick={e=>{e.stopPropagation();setExp(p=>({...p,[r.id]:!p[r.id]}));}}>{exp[r.id]?"▼":"▶"}</span>}
                  {r.isSub&&<span style={{width:14,flexShrink:0}}/>}
                  <span style={{fontSize:11,color:r.isSub?"#94a3b8":"#e2e8f0",fontWeight:r.isSub?400:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",paddingLeft:r.isSub?6:0}}>{r.title}</span>
                  {(r.deps||[]).length>0&&<span style={{fontSize:9,color:"#f59e0b",flexShrink:0}}>⛓</span>}
                </div>
                <div style={{flex:1,position:"relative",display:"flex"}}>
                  {days.map(day=>{const wk=[0,6].includes(new Date(day+"T12:00:00").getDay());return <div key={day} style={{minWidth:cW,maxWidth:cW,height:"100%",background:day===TD?"#6366f112":wk?"#12121e":"transparent",borderRight:"1px solid #1a1a28"}}/>;
                  })}
                  {r.start<=gEnd&&r.end>=gStart&&(()=>{
                    const x=dToX(r.start<gStart?gStart:r.start);
                    const xE=dToX(r.end>gEnd?gEnd:r.end)+cW;
                    const w=Math.max(xE-x,cW);
                    const pct=r.status==="Completed"?100:r.status==="In Progress"?50:r.status==="On Hold"?25:0;
                    return <div style={{position:"absolute",top:4,left:x,width:w,height:rH-8,borderRadius:4,background:r.color+"44",border:`1px solid ${r.color}88`,cursor:"grab",display:"flex",alignItems:"center",overflow:"hidden",zIndex:2}}
                      onMouseDown={e=>handleDrag(e,r,"move")}>
                      <div style={{position:"absolute",left:0,top:0,bottom:0,width:`${pct}%`,background:r.color+"66",borderRadius:3}}/>
                      <div style={{position:"absolute",left:0,top:0,bottom:0,width:6,cursor:"ew-resize",zIndex:3}} onMouseDown={e=>{e.stopPropagation();handleDrag(e,r,"left");}}/>
                      <div style={{position:"absolute",right:0,top:0,bottom:0,width:6,cursor:"ew-resize",zIndex:3}} onMouseDown={e=>{e.stopPropagation();handleDrag(e,r,"right");}}/>
                      <span style={{fontSize:9,color:"#fff",fontWeight:600,padding:"0 8px",position:"relative",zIndex:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.title}</span>
                    </div>;
                  })()}
                </div>
              </div>
            ))}
            {/* Today line */}
            {TD>=gStart&&TD<=gEnd&&<div style={{position:"absolute",top:0,bottom:0,left:lW+diffD(gStart,TD)*cW+cW/2,width:2,background:"#6366f1cc",zIndex:10,pointerEvents:"none"}}/>}
          </div>
        </div>
      </div>
    );
  };

  // ---- TASK BOARD ----
  const renderTasks = () => (
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:12}}>
      {filtered.map(t=>(
        <div key={t.id} style={{background:"#1e1e2e",borderRadius:10,border:`1px solid ${t.color}44`,padding:14}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
            <h4 style={{margin:0,color:"#e2e8f0",fontSize:14,cursor:"pointer"}} onClick={()=>openDetail(t)}>{t.title}</h4>
            <div style={{display:"flex",gap:4}}>
              <button onClick={()=>openEdit(t)} style={{background:"none",border:"1px solid #444",borderRadius:4,color:"#94a3b8",cursor:"pointer",fontSize:11,padding:"2px 6px"}}>✏</button>
              <button onClick={()=>delTask(t.id)} style={{background:"none",border:"1px solid #f43f5e44",borderRadius:4,color:"#f43f5e",cursor:"pointer",fontSize:11,padding:"2px 6px"}}>✕</button>
            </div>
          </div>
          <div style={{marginBottom:6}}><Badge t={t.pri} c={PRI_C[t.pri]}/><Badge t={t.status} c={STA_C[t.status]}/></div>
          <div style={{fontSize:11,color:"#94a3b8",marginBottom:4}}>{fm(t.start)} – {fm(t.end)} · {t.hpd}h/day</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:2,marginBottom:4}}>{t.team.map(id=><Badge key={id} t={pName(id)} c="#6366f1" sm/>)}</div>
          {t.notes&&<div style={{fontSize:10,color:"#666",fontStyle:"italic",marginBottom:4}}>{t.notes.substring(0,80)}</div>}
          {(t.deps||[]).length>0&&<div style={{fontSize:10,color:"#f59e0b"}}>⛓ {t.deps.length} dep(s)</div>}
          {(t.subs||[]).length>0&&<div style={{marginTop:6,paddingTop:6,borderTop:"1px solid #333",fontSize:11,color:"#94a3b8"}}>
            {t.subs.map(s=><div key={s.id} style={{display:"flex",alignItems:"center",gap:4,marginBottom:2}}>
              <div style={{width:6,height:6,borderRadius:3,background:STA_C[s.status]}}/><span>{s.title}</span><Badge t={s.status} c={STA_C[s.status]} sm/>
            </div>)}
          </div>}
          <div style={{marginTop:8,display:"flex",gap:4}}>
            <button onClick={()=>openNew(t.id)} style={{fontSize:10,padding:"3px 8px",borderRadius:4,border:"1px solid #6366f144",background:"transparent",color:"#6366f1",cursor:"pointer"}}>+ Subtask</button>
            <button onClick={()=>openDeps(t.id)} style={{fontSize:10,padding:"3px 8px",borderRadius:4,border:"1px solid #f59e0b44",background:"transparent",color:"#f59e0b",cursor:"pointer"}}>⛓ Deps</button>
          </div>
        </div>
      ))}
    </div>
  );

  // ---- TEAM ----
  const renderTeam = () => (
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:12}}>
      {people.map(p=>{
        const pt=allItems.filter(i=>i.team.includes(p.id));
        const active=pt.filter(t=>t.status==="In Progress").length;
        const done=pt.filter(t=>t.status==="Completed").length;
        const hrs=bookedHrs(p.id,TD);
        const over=hrs>p.cap;
        return <div key={p.id} style={{background:"#1e1e2e",borderRadius:10,border:`1px solid ${over?"#f43f5e44":"#333"}`,padding:14}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
            <div><div style={{fontWeight:600,color:"#e2e8f0",fontSize:14}}>{p.name}</div><div style={{fontSize:11,color:"#94a3b8"}}>{p.role} · {p.cap}h/day</div></div>
            {over&&<Badge t="OVERBOOKED" c="#f43f5e"/>}
          </div>
          <div style={{display:"flex",gap:10,fontSize:12,marginBottom:6}}><span style={{color:"#3b82f6"}}>{active} active</span><span style={{color:"#10b981"}}>{done} done</span><span style={{color:over?"#f43f5e":"#94a3b8"}}>{hrs.toFixed(1)}h today</span></div>
          <div style={{background:"#2a2a3e",borderRadius:4,height:6,overflow:"hidden",marginBottom:6}}><div style={{height:"100%",borderRadius:4,transition:"width 0.3s",background:over?"#f43f5e":hrs/p.cap>0.7?"#f59e0b":"#10b981",width:`${Math.min(100,(hrs/p.cap)*100)}%`}}/></div>
          {pt.filter(t=>t.status!=="Completed").slice(0,3).map(t=><div key={t.id} style={{fontSize:11,color:"#94a3b8",display:"flex",gap:4,alignItems:"center",marginBottom:1}}><div style={{width:5,height:5,borderRadius:3,background:t.color,flexShrink:0}}/><span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.title}</span></div>)}
        </div>;
      })}
    </div>
  );

  // ---- ANALYTICS ----
  const renderAnalytics = () => {
    const tot=tasks.length;
    const bySt=STATUSES.map(s=>({n:s,c:tasks.filter(t=>t.status===s).length}));
    const byPr=PRIORITIES.map(p=>({n:p,c:tasks.filter(t=>t.pri===p).length}));
    const cr=tot?Math.round(tasks.filter(t=>t.status==="Completed").length/tot*100):0;
    const tl=people.map(p=>({n:p.name.split(" ")[0],h:bookedHrs(p.id,TD),cap:p.cap})).sort((a,b)=>b.h-a.h).slice(0,12);
    const mx=Math.max(...tl.map(t=>Math.max(t.h,t.cap)),1);
    return <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:14}}>
      <div style={{background:"#1e1e2e",borderRadius:10,padding:16,border:"1px solid #333"}}>
        <h4 style={{color:"#e2e8f0",margin:"0 0 12px",fontSize:14}}>Completion Rate</h4>
        <div style={{fontSize:48,fontWeight:700,color:"#10b981",textAlign:"center"}}>{cr}%</div>
        <div style={{textAlign:"center",fontSize:12,color:"#94a3b8"}}>{tasks.filter(t=>t.status==="Completed").length} of {tot} tasks</div>
      </div>
      <div style={{background:"#1e1e2e",borderRadius:10,padding:16,border:"1px solid #333"}}>
        <h4 style={{color:"#e2e8f0",margin:"0 0 12px",fontSize:14}}>By Status</h4>
        {bySt.map(s=><div key={s.n} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}><div style={{width:10,height:10,borderRadius:5,background:STA_C[s.n]}}/><span style={{flex:1,fontSize:12,color:"#94a3b8"}}>{s.n}</span><span style={{fontSize:12,color:"#e2e8f0",fontWeight:600}}>{s.c}</span></div>)}
      </div>
      <div style={{background:"#1e1e2e",borderRadius:10,padding:16,border:"1px solid #333"}}>
        <h4 style={{color:"#e2e8f0",margin:"0 0 12px",fontSize:14}}>By Priority</h4>
        {byPr.map(p=><div key={p.n} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}><div style={{width:10,height:10,borderRadius:5,background:PRI_C[p.n]}}/><span style={{flex:1,fontSize:12,color:"#94a3b8"}}>{p.n}</span><span style={{fontSize:12,color:"#e2e8f0",fontWeight:600}}>{p.c}</span></div>)}
      </div>
      <div style={{background:"#1e1e2e",borderRadius:10,padding:16,border:"1px solid #333",gridColumn:"1/-1"}}>
        <h4 style={{color:"#e2e8f0",margin:"0 0 12px",fontSize:14}}>Team Workload Today</h4>
        <div style={{display:"flex",alignItems:"end",gap:4,height:130}}>
          {tl.map(t=><div key={t.n} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
            <span style={{fontSize:9,color:t.h>t.cap?"#f43f5e":"#94a3b8"}}>{t.h.toFixed(1)}</span>
            <div style={{width:"100%",background:"#2a2a3e",borderRadius:3,position:"relative",height:Math.max((Math.max(t.h,t.cap)/mx)*100,4)}}>
              <div style={{position:"absolute",bottom:0,width:"100%",borderRadius:3,background:t.h>t.cap?"#f43f5e":t.h/t.cap>0.7?"#f59e0b":"#6366f1",height:Math.max((t.h/mx)*100,2)}}/>
            </div>
            <span style={{fontSize:8,color:"#94a3b8",textAlign:"center"}}>{t.n}</span>
          </div>)}
        </div>
      </div>
    </div>;
  };

  // ---- CALENDAR ----
  const [calM,setCalM] = useState(NOW.getMonth());
  const [calY,setCalY] = useState(NOW.getFullYear());
  const renderCal = () => {
    const fd=new Date(calY,calM,1).getDay();
    const dim=new Date(calY,calM+1,0).getDate();
    const cells=[];for(let i=0;i<fd;i++)cells.push(null);for(let i=1;i<=dim;i++)cells.push(i);
    return <div>
      <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:16,marginBottom:16}}>
        <button onClick={()=>{if(calM===0){setCalM(11);setCalY(y=>y-1);}else setCalM(m=>m-1);}} style={{...sel,cursor:"pointer"}}>◀</button>
        <span style={{color:"#e2e8f0",fontWeight:600,fontSize:16,minWidth:160,textAlign:"center"}}>{new Date(calY,calM).toLocaleDateString("en-US",{month:"long",year:"numeric"})}</span>
        <button onClick={()=>{if(calM===11){setCalM(0);setCalY(y=>y+1);}else setCalM(m=>m+1);}} style={{...sel,cursor:"pointer"}}>▶</button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2}}>
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div key={d} style={{textAlign:"center",fontSize:11,color:"#94a3b8",padding:4,fontWeight:600}}>{d}</div>)}
        {cells.map((day,i)=>{
          if(!day) return <div key={`e${i}`}/>;
          const ds=toDS(new Date(calY,calM,day));
          const isT=ds===TD;
          const dt=tasks.filter(t=>ds>=t.start&&ds<=t.end);
          return <div key={i} style={{background:isT?"#6366f122":"#1e1e2e",borderRadius:6,padding:4,minHeight:56,border:`1px solid ${isT?"#6366f1":"#333"}`,cursor:"pointer"}} onClick={()=>setModal({type:"edit",data:{id:null,title:"",start:ds,end:ds,pri:"Medium",status:"Not Started",team:[],color:COLORS[0],hpd:4,notes:"",subs:[],deps:[]},parentId:null})}>
            <div style={{fontSize:11,color:isT?"#6366f1":"#94a3b8",fontWeight:isT?700:400,marginBottom:2}}>{day}</div>
            {dt.slice(0,3).map(t=><div key={t.id} onClick={e=>{e.stopPropagation();openDetail(t);}} style={{fontSize:8,padding:"1px 3px",borderRadius:3,background:t.color+"33",color:t.color,marginBottom:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",cursor:"pointer"}}>{t.title}</div>)}
            {dt.length>3&&<div style={{fontSize:8,color:"#666"}}>+{dt.length-3}</div>}
          </div>;
        })}
      </div>
    </div>;
  };

  // ---- MODALS ----
  const renderModal = () => {
    if(!modal) return null;
    const overlay = {position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16};
    const box = (wide) => ({background:"#1e1e2e",borderRadius:12,padding:24,maxWidth:wide?900:540,width:"100%",maxHeight:"85vh",overflow:"auto",border:"1px solid #333"});
    const cls = <button onClick={closeModal} style={{background:"none",border:"none",color:"#94a3b8",fontSize:18,cursor:"pointer",position:"absolute",top:16,right:16}}>✕</button>;
    const inp = (l,v,fn,type="text") => <div style={{marginBottom:8}}><label style={{display:"block",fontSize:11,color:"#94a3b8",marginBottom:3}}>{l}</label><input type={type} value={v} onChange={e=>fn(e.target.value)} style={{width:"100%",padding:"6px 8px",borderRadius:5,border:"1px solid #444",background:"#2a2a3e",color:"#e2e8f0",fontSize:12,boxSizing:"border-box"}}/></div>;
    const selI = (l,v,fn,opts) => <div style={{marginBottom:8}}><label style={{display:"block",fontSize:11,color:"#94a3b8",marginBottom:3}}>{l}</label><select value={v} onChange={e=>fn(e.target.value)} style={{width:"100%",padding:"6px 8px",borderRadius:5,border:"1px solid #444",background:"#2a2a3e",color:"#e2e8f0",fontSize:12}}>{opts.map(o=><option key={o} value={o}>{o}</option>)}</select></div>;

    // EDIT
    if(modal.type==="edit"){
      const [ed,setEd] = [modal.data, d=>setModal(p=>({...p,data:typeof d==="function"?d(p.data):d}))];
      return <div style={overlay} onClick={closeModal}><div style={{...box(false),position:"relative"}} onClick={e=>e.stopPropagation()}>
        {cls}<h3 style={{margin:"0 0 16px",color:"#e2e8f0",fontSize:16}}>{ed.id?"Edit Task":"New Task"}</h3>
        {inp("Title",ed.title,v=>setEd(p=>({...p,title:v})))}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>{inp("Start",ed.start,v=>setEd(p=>({...p,start:v})),"date")}{inp("End",ed.end,v=>setEd(p=>({...p,end:v})),"date")}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>{selI("Priority",ed.pri,v=>setEd(p=>({...p,pri:v})),PRIORITIES)}{selI("Status",ed.status,v=>setEd(p=>({...p,status:v})),STATUSES)}{inp("Hrs/day",ed.hpd,v=>setEd(p=>({...p,hpd:+v})),"number")}</div>
        <div style={{marginBottom:8}}><label style={{display:"block",fontSize:11,color:"#94a3b8",marginBottom:3}}>Assignees</label>
          <div style={{display:"flex",flexWrap:"wrap",gap:3,padding:6,background:"#2a2a3e",borderRadius:5,border:"1px solid #444",maxHeight:90,overflow:"auto"}}>
            {people.map(p=>{const s=ed.team.includes(p.id);return <span key={p.id} onClick={()=>setEd(prev=>({...prev,team:s?prev.team.filter(x=>x!==p.id):[...prev.team,p.id]}))} style={{padding:"2px 7px",borderRadius:10,fontSize:10,cursor:"pointer",fontWeight:s?600:400,background:s?"#6366f1":"#333",color:s?"#fff":"#94a3b8"}}>{p.name.split(" ")[0]}</span>;})}
          </div>
        </div>
        <div style={{marginBottom:8}}><label style={{display:"block",fontSize:11,color:"#94a3b8",marginBottom:3}}>Color</label><div style={{display:"flex",gap:4}}>{COLORS.map(c=><div key={c} onClick={()=>setEd(p=>({...p,color:c}))} style={{width:22,height:22,borderRadius:11,background:c,cursor:"pointer",border:ed.color===c?"2px solid #fff":"2px solid transparent"}}/>)}</div></div>
        <div style={{marginBottom:10}}><label style={{display:"block",fontSize:11,color:"#94a3b8",marginBottom:3}}>Notes</label><textarea value={ed.notes} onChange={e=>setEd(p=>({...p,notes:e.target.value}))} rows={3} style={{width:"100%",padding:"6px 8px",borderRadius:5,border:"1px solid #444",background:"#2a2a3e",color:"#e2e8f0",fontSize:12,resize:"vertical",boxSizing:"border-box"}}/></div>
        <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
          <button onClick={closeModal} style={{padding:"6px 14px",borderRadius:5,border:"1px solid #444",background:"transparent",color:"#94a3b8",cursor:"pointer",fontSize:12}}>Cancel</button>
          <button onClick={()=>saveTask(ed,modal.parentId)} style={{padding:"6px 14px",borderRadius:5,border:"none",background:"#6366f1",color:"#fff",cursor:"pointer",fontSize:12,fontWeight:600}}>Save</button>
        </div>
      </div></div>;
    }

    // DETAIL
    if(modal.type==="detail"){
      const t=modal.data;if(!t) return null;
      const fresh = allItems.find(x=>x.id===t.id)||t;
      const parent = tasks.find(x=>x.id===fresh.id);
      return <div style={overlay} onClick={closeModal}><div style={{...box(true),position:"relative"}} onClick={e=>e.stopPropagation()}>
        {cls}<h3 style={{margin:"0 0 12px",color:"#e2e8f0",fontSize:16}}>{fresh.title}</h3>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}><Badge t={fresh.pri} c={PRI_C[fresh.pri]}/><Badge t={fresh.status} c={STA_C[fresh.status]}/><span style={{fontSize:12,color:"#94a3b8"}}>{fm(fresh.start)} – {fm(fresh.end)} · {fresh.hpd}h/day</span></div>
        <div style={{marginBottom:10}}><span style={{fontSize:12,color:"#94a3b8"}}>Team: </span>{(fresh.team||[]).map(id=><Badge key={id} t={pName(id)} c="#6366f1"/>)}</div>
        {fresh.notes&&<div style={{fontSize:12,color:"#94a3b8",padding:10,background:"#2a2a3e",borderRadius:6,marginBottom:10}}>{fresh.notes}</div>}
        {(fresh.deps||[]).length>0&&<div style={{marginBottom:10}}><span style={{fontSize:12,color:"#f59e0b",fontWeight:600}}>⛓ Depends on: </span>{fresh.deps.map(did=>{const dep=allItems.find(x=>x.id===did);return dep?<Badge key={did} t={dep.title} c="#f59e0b"/>:null;})}</div>}
        {parent&&(parent.subs||[]).length>0&&<div style={{marginBottom:10}}><h4 style={{color:"#e2e8f0",fontSize:13,margin:"0 0 6px"}}>Subtasks</h4>
          {parent.subs.map(s=><div key={s.id} style={{display:"flex",alignItems:"center",gap:6,padding:6,background:"#2a2a3e",borderRadius:5,marginBottom:3}}>
            <div style={{width:7,height:7,borderRadius:4,background:STA_C[s.status],flexShrink:0}}/><span style={{flex:1,fontSize:12,color:"#e2e8f0"}}>{s.title}</span><Badge t={s.status} c={STA_C[s.status]} sm/><span style={{fontSize:10,color:"#94a3b8"}}>{fm(s.start)}–{fm(s.end)}</span>
            <button onClick={()=>{closeModal();openEdit(s,parent.id);}} style={{fontSize:10,padding:"2px 6px",borderRadius:3,border:"1px solid #444",background:"transparent",color:"#94a3b8",cursor:"pointer"}}>✏</button>
            <button onClick={()=>delTask(s.id,parent.id)} style={{fontSize:10,padding:"2px 6px",borderRadius:3,border:"1px solid #f43f5e44",background:"transparent",color:"#f43f5e",cursor:"pointer"}}>✕</button>
          </div>)}
        </div>}
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button onClick={()=>{closeModal();openEdit(fresh,fresh.isSub?fresh.pid:null);}} style={{fontSize:11,padding:"5px 12px",borderRadius:5,border:"none",background:"#6366f1",color:"#fff",cursor:"pointer",fontWeight:600}}>✏ Edit</button>
          {parent&&<button onClick={()=>{closeModal();openNew(parent.id);}} style={{fontSize:11,padding:"5px 12px",borderRadius:5,border:"1px solid #6366f1",background:"transparent",color:"#6366f1",cursor:"pointer"}}>+ Subtask</button>}
          <button onClick={()=>{closeModal();openDeps(fresh.id);}} style={{fontSize:11,padding:"5px 12px",borderRadius:5,border:"1px solid #f59e0b",background:"transparent",color:"#f59e0b",cursor:"pointer"}}>⛓ Dependencies</button>
        </div>
      </div></div>;
    }

    // DEPS
    if(modal.type==="deps"){
      const item=modal.data;if(!item) return null;
      const freshItem = allItems.find(x=>x.id===item.id)||item;
      const others=allItems.filter(x=>x.id!==freshItem.id);
      return <div style={overlay} onClick={closeModal}><div style={{...box(false),position:"relative"}} onClick={e=>e.stopPropagation()}>
        {cls}<h3 style={{margin:"0 0 12px",color:"#e2e8f0",fontSize:16}}>Dependencies: {freshItem.title}</h3>
        <p style={{fontSize:12,color:"#94a3b8",marginBottom:10}}>Select tasks that must finish before this one starts:</p>
        <div style={{maxHeight:350,overflow:"auto"}}>
          {others.map(o=>{const linked=(freshItem.deps||[]).includes(o.id);
            return <div key={o.id} onClick={()=>toggleDep(freshItem.id,o.id)} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",borderRadius:6,marginBottom:4,cursor:"pointer",background:linked?"#6366f122":"#2a2a3e",border:`1px solid ${linked?"#6366f1":"#444"}`}}>
              <span style={{fontSize:14}}>{linked?"🔗":"⚪"}</span>
              <div style={{flex:1}}><div style={{fontSize:12,color:"#e2e8f0"}}>{o.isSub?"↳ ":""}{o.title}</div><div style={{fontSize:10,color:"#94a3b8"}}>{fm(o.start)} – {fm(o.end)}</div></div>
              {linked&&<button onClick={e=>{e.stopPropagation();toggleDep(freshItem.id,o.id);}} style={{fontSize:10,padding:"3px 8px",borderRadius:4,border:"none",background:"#f43f5e",color:"#fff",cursor:"pointer"}}>Unlink</button>}
            </div>;})}
        </div>
      </div></div>;
    }

    // AVAILABILITY
    if(modal.type==="avail"){
      return <AvailModal people={people} allItems={allItems} bookedHrs={bookedHrs} onClose={closeModal}/>;
    }
    return null;
  };

  return (
    <div style={{minHeight:"100vh",background:"#12121e",color:"#e2e8f0",fontFamily:"system-ui,-apple-system,sans-serif"}}>
      {/* Header */}
      <div style={{background:"#1a1a2e",borderBottom:"1px solid #333",padding:"10px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
        <h2 style={{margin:0,fontSize:18,fontWeight:700,background:"linear-gradient(135deg,#6366f1,#ec4899)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Team Scheduler</h2>
        <div style={{display:"flex",gap:3,flexWrap:"wrap"}}>
          {views.map(v=><button key={v.id} onClick={()=>setView(v.id)} style={{padding:"5px 10px",borderRadius:5,border:"none",fontSize:11,fontWeight:view===v.id?700:400,cursor:"pointer",background:view===v.id?"#6366f1":"transparent",color:view===v.id?"#fff":"#94a3b8"}}>{v.icon} {v.label}</button>)}
        </div>
        <div style={{display:"flex",gap:6}}>
          <button onClick={()=>openNew()} style={{padding:"5px 12px",borderRadius:5,border:"none",background:"#6366f1",color:"#fff",fontSize:11,fontWeight:600,cursor:"pointer"}}>+ Task</button>
          <button onClick={openAvail} style={{padding:"5px 12px",borderRadius:5,border:"1px solid #14b8a6",background:"transparent",color:"#14b8a6",fontSize:11,fontWeight:600,cursor:"pointer"}}>🔍 Availability</button>
        </div>
      </div>
      {/* Filters */}
      <div style={{padding:"6px 16px",display:"flex",gap:10,flexWrap:"wrap",alignItems:"center",borderBottom:"1px solid #222",background:"#161625"}}>
        <span style={{fontSize:11,color:"#94a3b8"}}>Filter:</span>
        <select value={fStat} onChange={e=>setFStat(e.target.value)} style={sel}><option value="All">All Statuses</option>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select>
        <select value={fPer} onChange={e=>setFPer(e.target.value)} style={sel}><option value="All">All People</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <span style={{fontSize:11,color:"#666"}}>{filtered.length} tasks · {allItems.length} items · {allItems.filter(x=>(x.deps||[]).length>0).length} deps</span>
      </div>
      {/* Content */}
      <div style={{padding:16}}>
        {view==="gantt"&&renderGantt()}
        {view==="tasks"&&renderTasks()}
        {view==="team"&&renderTeam()}
        {view==="analytics"&&renderAnalytics()}
        {view==="calendar"&&renderCal()}
      </div>
      {renderModal()}
    </div>
  );
}

function AvailModal({people,allItems,bookedHrs,onClose}){
  const [aS,setAS]=useState(toDS(new Date()));
  const [aE,setAE]=useState(addD(toDS(new Date()),5));
  const [aH,setAH]=useState(4);
  const results=useMemo(()=>people.map(p=>{
    let tf=0;const days=[];let c=aS;
    while(c<=aE){const b=bookedHrs(p.id,c);const f=Math.max(0,p.cap-b);tf+=f;days.push({d:c,b,f});c=addD(c,1);}
    const avg=days.length?tf/days.length:0;
    const cur=allItems.filter(i=>i.team.includes(p.id)&&i.end>=aS&&i.start<=aE&&i.status!=="Completed");
    return{p,tf,avg,days,cur,ok:avg>=aH};
  }).sort((a,b)=>b.tf-a.tf),[aS,aE,aH,people,bookedHrs,allItems]);

  const sel={background:"#2a2a3e",color:"#e2e8f0",border:"1px solid #444",borderRadius:4,padding:"6px 8px",fontSize:12};
  return <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}} onClick={onClose}>
    <div style={{background:"#1e1e2e",borderRadius:12,padding:24,maxWidth:900,width:"100%",maxHeight:"85vh",overflow:"auto",border:"1px solid #333",position:"relative"}} onClick={e=>e.stopPropagation()}>
      <button onClick={onClose} style={{background:"none",border:"none",color:"#94a3b8",fontSize:18,cursor:"pointer",position:"absolute",top:16,right:16}}>✕</button>
      <h3 style={{margin:"0 0 16px",color:"#e2e8f0",fontSize:16}}>🔍 Availability Finder</h3>
      <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap",alignItems:"end"}}>
        <div><label style={{display:"block",fontSize:11,color:"#94a3b8",marginBottom:3}}>From</label><input type="date" value={aS} onChange={e=>setAS(e.target.value)} style={sel}/></div>
        <div><label style={{display:"block",fontSize:11,color:"#94a3b8",marginBottom:3}}>To</label><input type="date" value={aE} onChange={e=>setAE(e.target.value)} style={sel}/></div>
        <div><label style={{display:"block",fontSize:11,color:"#94a3b8",marginBottom:3}}>Hrs/day needed</label><input type="number" value={aH} onChange={e=>setAH(+e.target.value)} style={{...sel,width:80}}/></div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))",gap:10}}>
        {results.map(r=><div key={r.p.id} style={{background:"#2a2a3e",borderRadius:8,padding:12,border:`1px solid ${r.ok?"#10b98144":"#f43f5e44"}`}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
            <div><span style={{fontWeight:600,color:"#e2e8f0",fontSize:13}}>{r.p.name}</span><span style={{fontSize:11,color:"#94a3b8",marginLeft:6}}>{r.p.role}</span></div>
            <Badge t={r.ok?"Available":"Busy"} c={r.ok?"#10b981":"#f43f5e"}/>
          </div>
          <div style={{fontSize:11,color:"#94a3b8",marginBottom:3}}>Avg {r.avg.toFixed(1)}h/day free · {r.tf.toFixed(0)}h total</div>
          {r.cur.length>0&&<div style={{fontSize:10,color:"#666"}}>On: {r.cur.map(t=>t.title).join(", ")}</div>}
        </div>)}
      </div>
    </div>
  </div>;
}