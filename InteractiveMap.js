import React, { useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage, MapPage, NewLogPage, HistoryPage, FodWalkPage, NightReportPage } from './pages/AllPages'
import MetricsPage from './pages/MetricsPage'
import ChecklistPanel from './components/ChecklistPanel'

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
function getShift() {
  const d = DAYS[new Date().getDay()]
  if(d==='Monday')    return 'Tonight: A1 + C'
  if(d==='Wednesday') return 'Tonight: A2 + B'
  if(d==='Friday')    return 'Tonight: B + C'
  return 'No service tonight'
}
function getDate() {
  return new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})
}

// CSS vars injected globally
const GLOBAL_CSS = `
  :root {
    --bg:#0a0c10; --surf:#131720; --surf2:#181d28; --surf3:#1d2333;
    --bdr:#232a3a; --bdr2:#2c3548;
    --txt:#e2e6f3; --txt2:#7a8399; --txt3:#485063;
    --blue:#3b82f6; --green:#10b981; --amber:#f59e0b; --purple:#a855f7;
    --red:#ef4444; --success:#22c55e;
  }
  *{box-sizing:border-box;margin:0;padding:0;}
  html,body,#root{height:100%;}
  body{background:var(--bg);color:var(--txt);font-family:'Inter',sans-serif;font-size:14px;-webkit-font-smoothing:antialiased;}
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@400;500&family=Inter:wght@300;400;500;600&display=swap');
  ::-webkit-scrollbar{width:4px;height:4px;}
  ::-webkit-scrollbar-track{background:transparent;}
  ::-webkit-scrollbar-thumb{background:var(--bdr2);border-radius:2px;}
  @keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.3;}}
  @media print{.no-print{display:none!important;}}
`

function AppInner() {
  const { user, profile, loading, signIn, signOut, isTech, isClient } = useAuth()
  const [page, setPage] = useState('dashboard')
  const [toast, setToast] = useState({ show:false, msg:'', type:'ok' })

  function showToast(msg, type='ok') {
    setToast({ show:true, msg, type })
    setTimeout(() => setToast(t=>({...t,show:false})), 3000)
  }

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)' }}>
      <div style={{ fontFamily:'DM Mono,monospace', fontSize:12, color:'var(--txt3)' }}>Loading...</div>
    </div>
  )

  if (!user) return <LoginPage signIn={signIn}/>

  // CLIENT — clean read-only portal
  if (profile?.role === 'client') {
    const CLIENT_PAGES = [
      {key:'dashboard', icon:'▦', label:'Dashboard'},
      {key:'map',       icon:'◉', label:'Live map'},
      {key:'metrics',   icon:'↗', label:'Metrics'},
      {key:'history',   icon:'☰', label:'Log history'},
      {key:'fod',       icon:'⚠', label:'FOD records'},
      {key:'report',    icon:'✉', label:'Night reports'},
    ]
    return (
      <div style={{ display:'grid', gridTemplateRows:'52px 1fr', height:'100vh', overflow:'hidden' }}>
        <header style={{ display:'flex', alignItems:'center', gap:14, padding:'0 20px', background:'var(--surf)', borderBottom:'1px solid var(--bdr)', zIndex:100 }} className="no-print">
          <div style={{ fontFamily:'Syne,sans-serif', fontWeight:800, fontSize:17 }}>Floor<span style={{color:'var(--blue)'}}>Ops</span></div>
          <div style={{ background:'var(--surf2)', border:'1px solid var(--bdr)', borderRadius:20, padding:'3px 12px', fontSize:11, fontFamily:'DM Mono,monospace', color:'var(--txt2)' }}>Client portal</div>
          <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:10 }}>
            <LiveDot/>
            <span style={{ fontSize:11, color:'var(--txt3)', fontFamily:'DM Mono,monospace' }}>{getDate()}</span>
            <button onClick={signOut} style={{ padding:'5px 10px', borderRadius:8, border:'1px solid var(--bdr)', background:'transparent', color:'var(--txt2)', fontSize:11, cursor:'pointer' }}>Sign out</button>
          </div>
        </header>
        <div style={{ overflow:'auto', padding:'20px', background:'var(--bg)' }}>
          <div style={{ maxWidth:1100, margin:'0 auto' }}>
            <div style={{ marginBottom:20 }}>
              <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:20, fontWeight:700, marginBottom:4 }}>Facility operations — live dashboard</h1>
              <p style={{ color:'var(--txt2)', fontSize:13 }}>All data updates in real time as the team works.</p>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:20 }} className="no-print">
              {CLIENT_PAGES.map(p => (
                <button key={p.key} onClick={() => setPage(p.key)} style={{
                  background:page===p.key?'var(--surf2)':'var(--surf)',
                  border:`1px solid ${page===p.key?'var(--blue)':'var(--bdr)'}`,
                  borderRadius:12, padding:'14px', cursor:'pointer', textAlign:'left',
                  display:'flex', alignItems:'center', gap:12, transition:'all 0.12s',
                }}>
                  <span style={{ fontSize:20, color:'var(--blue)' }}>{p.icon}</span>
                  <span style={{ fontFamily:'Syne,sans-serif', fontWeight:600, fontSize:13, color:'var(--txt)' }}>{p.label}</span>
                </button>
              ))}
            </div>
            {page === 'dashboard' && <DashboardPage/>}
            {page === 'map'       && <div><MapPageReadOnly/></div>}
            {page === 'metrics'   && <MetricsPage/>}
            {page === 'history'   && <HistoryPage/>}
            {page === 'fod'       && <FodWalkPage readOnly/>}
            {page === 'report'    && <NightReportPage readOnly/>}
          </div>
        </div>
        <Toast {...toast}/>
      </div>
    )
  }

  // TECH / ADMIN — full operational platform
  const TECH_PAGES = [
    {key:'dashboard', icon:'▦', label:'Dashboard'},
    {key:'map',       icon:'◉', label:'Floor map'},
    {key:'log',       icon:'＋', label:'New log'},
    {key:'fod',       icon:'⚠', label:'FOD walk'},
    {key:'history',   icon:'☰', label:'History'},
    {key:'metrics',   icon:'↗', label:'Metrics'},
    {key:'report',    icon:'✉', label:'Night report'},
    ...(profile?.role==='admin' ? [{key:'admin',icon:'⚙',label:'Admin'}] : []),
  ]

  return (
    <div style={{ display:'grid', gridTemplateRows:'52px 1fr', height:'100vh', overflow:'hidden' }}>
      {/* Topbar */}
      <header style={{ display:'flex', alignItems:'center', gap:12, padding:'0 18px', background:'var(--surf)', borderBottom:'1px solid var(--bdr)', zIndex:100 }} className="no-print">
        <div style={{ fontFamily:'Syne,sans-serif', fontWeight:800, fontSize:17 }}>Floor<span style={{color:'var(--blue)'}}>Ops</span></div>
        <div style={{ background:'var(--surf2)', border:'1px solid var(--bdr)', borderRadius:20, padding:'3px 12px', fontSize:11, fontFamily:'DM Mono,monospace', color:'var(--txt2)' }}>{getShift()}</div>
        <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:10 }}>
          <LiveDot/>
          <span style={{ fontSize:11, color:'var(--txt3)', fontFamily:'DM Mono,monospace' }}>{getDate()}</span>
          {profile?.role==='admin' && <span style={{ fontSize:10, fontFamily:'DM Mono,monospace', padding:'2px 8px', background:'var(--surf2)', border:'1px solid var(--bdr)', borderRadius:4, color:'var(--amber)' }}>admin</span>}
          <button onClick={() => setPage('report')} style={{ padding:'6px 12px', background:'var(--green)', color:'#fff', border:'none', borderRadius:8, fontSize:11, fontWeight:600, cursor:'pointer', fontFamily:'Syne,sans-serif' }}>End of night</button>
          <button onClick={signOut} style={{ padding:'5px 10px', borderRadius:8, border:'1px solid var(--bdr)', background:'transparent', color:'var(--txt2)', fontSize:11, cursor:'pointer' }}>Sign out</button>
        </div>
      </header>

      <div style={{ display:'grid', gridTemplateColumns:'200px 1fr 280px', overflow:'hidden' }} className="no-print-layout">
        {/* Sidebar */}
        <aside style={{ background:'var(--surf)', borderRight:'1px solid var(--bdr)', overflow:'auto', display:'flex', flexDirection:'column', paddingBottom:20 }} className="no-print">
          <div style={{ padding:'14px 14px 6px', fontSize:10, fontFamily:'DM Mono,monospace', color:'var(--txt3)', textTransform:'uppercase', letterSpacing:'0.08em' }}>Menu</div>
          {TECH_PAGES.map(p => (
            <button key={p.key} onClick={() => setPage(p.key)} style={{
              display:'flex', alignItems:'center', gap:9, padding:'9px 14px',
              color:page===p.key?'var(--txt)':'var(--txt2)', fontSize:13,
              cursor:'pointer', borderLeft:`3px solid ${page===p.key?'var(--blue)':'transparent'}`,
              background:page===p.key?'var(--surf2)':'transparent', border:'none', width:'100%', textAlign:'left', transition:'all 0.12s',
            }}>
              <span style={{ fontSize:15, width:18, textAlign:'center', flexShrink:0 }}>{p.icon}</span>
              {p.label}
            </button>
          ))}

          <div style={{ padding:'14px 14px 6px', marginTop:10, fontSize:10, fontFamily:'DM Mono,monospace', color:'var(--txt3)', textTransform:'uppercase', letterSpacing:'0.08em' }}>Sections</div>
          <div style={{ padding:'0 12px', display:'flex', flexDirection:'column', gap:6 }}>
            {[{k:'A1',d:'Mon · Upper left',c:'var(--blue)'},{k:'A2',d:'Wed · Upper right',c:'var(--green)'},{k:'B',d:'Wed+Fri · Lower upper',c:'var(--amber)'},{k:'C',d:'Fri+Mon · Lower 2x',c:'var(--purple)'}].map(s => (
              <button key={s.k} onClick={() => setPage('history')} style={{
                padding:'8px 10px', borderRadius:8, border:'1px solid var(--bdr)', cursor:'pointer', background:'transparent', width:'100%', textAlign:'left', color:s.c, transition:'all 0.12s',
              }}>
                <div style={{ fontSize:12, fontWeight:600 }}>Section {s.k}</div>
                <div style={{ fontSize:10, opacity:0.6, fontFamily:'DM Mono,monospace', marginTop:2 }}>{s.d}</div>
              </button>
            ))}
          </div>
        </aside>

        {/* Main */}
        <main style={{ overflow:'auto', padding:20, background:'var(--bg)' }}>
          {page==='dashboard' && <DashboardPage/>}
          {page==='map'       && <MapPage/>}
          {page==='log'       && <NewLogPage onSaved={()=>{showToast('Log entry saved');setPage('dashboard')}}/>}
          {page==='fod'       && <FodWalkPage/>}
          {page==='history'   && <HistoryPage/>}
          {page==='metrics'   && <MetricsPage/>}
          {page==='report'    && <NightReportPage/>}
          {page==='admin'     && profile?.role==='admin' && <AdminPage/>}
        </main>

        {/* Checklist */}
        <ChecklistPanel/>
      </div>

      <Toast {...toast}/>
    </div>
  )
}

function MapPageReadOnly() {
  const { default: InteractiveMap } = require('./components/InteractiveMap')
  return (
    <div>
      <div style={{ marginBottom:14 }}>
        <div style={{ fontFamily:'Syne,sans-serif', fontSize:16, fontWeight:700, marginBottom:4 }}>Live facility map</div>
        <div style={{ fontSize:12, color:'var(--txt2)' }}>Pins placed by the team update here in real time. Click any pin to view details.</div>
      </div>
      <InteractiveMap readOnly/>
    </div>
  )
}

function AdminPage() {
  return (
    <div style={{ background:'var(--surf)', border:'1px solid var(--bdr)', borderRadius:16, padding:22 }}>
      <div style={{ fontFamily:'Syne,sans-serif', fontSize:17, fontWeight:700, marginBottom:16 }}>User management</div>
      <p style={{ color:'var(--txt2)', fontSize:13, lineHeight:1.7, marginBottom:18 }}>
        To add users, go to your <strong style={{color:'var(--txt)'}}>Supabase Dashboard → Authentication → Users → Invite user</strong> and add metadata:
      </p>
      <pre style={{ background:'var(--surf2)', border:'1px solid var(--bdr)', borderRadius:8, padding:'14px 16px', fontSize:12, fontFamily:'DM Mono,monospace', color:'var(--txt2)', overflow:'auto', marginBottom:18 }}>
{`// Admin:
{ "full_name": "Name", "role": "admin" }

// Technician:
{ "full_name": "Name", "role": "tech" }

// Client (read-only):
{ "full_name": "Name", "role": "client" }`}
      </pre>
      <div style={{ background:'var(--surf2)', border:'1px solid var(--bdr)', borderRadius:8, padding:'14px 16px' }}>
        <div style={{ fontSize:10, fontFamily:'DM Mono,monospace', color:'var(--txt3)', textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:10 }}>Role permissions</div>
        {[
          {role:'admin',  desc:'Full access — all tools, metrics, admin panel',       color:'var(--amber)'},
          {role:'tech',   desc:'Operational tools — logs, FOD, map pins, reports',    color:'var(--blue)'},
          {role:'client', desc:'Read-only — dashboard, map, metrics, report history', color:'var(--purple)'},
        ].map(r => (
          <div key={r.role} style={{ display:'flex', gap:10, padding:'7px 0', borderBottom:'0.5px solid var(--bdr)', fontSize:13 }}>
            <span style={{ color:r.color, fontWeight:600, minWidth:50 }}>{r.role}</span>
            <span style={{ color:'var(--txt2)' }}>{r.desc}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function LiveDot() {
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4, fontSize:10, color:'var(--success)', fontFamily:'DM Mono,monospace' }}>
      <span style={{ width:6, height:6, borderRadius:'50%', background:'var(--success)', animation:'pulse 2s infinite', display:'inline-block' }}/>
      live
    </span>
  )
}

function Toast({ show, msg, type }) {
  return (
    <div style={{
      position:'fixed', bottom:18, right:18, background:'var(--surf)', border:`1px solid var(--bdr2)`,
      borderLeft:`3px solid ${type==='ok'?'var(--success)':'var(--red)'}`,
      borderRadius:10, padding:'11px 16px', fontSize:13, zIndex:9999, maxWidth:300,
      transform:show?'translateY(0)':'translateY(60px)', opacity:show?1:0, transition:'all 0.28s', pointerEvents:'none',
    }}>{msg}</div>
  )
}

export default function App() {
  return (
    <>
      <style>{GLOBAL_CSS}</style>
      <AuthProvider>
        <AppInner/>
      </AuthProvider>
    </>
  )
}
