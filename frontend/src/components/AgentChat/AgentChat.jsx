import React, { useState, useRef, useEffect } from 'react'
import { agentApi } from '../../services/api'

const SUGGESTIONS = [
  "Who is out of office next week?",
  "Is Kiran available April 15-18?",
  "Who is traveling this month?",
  "Give me a summary of this week's availability",
  "Which executives are on PTO in May?",
]

export default function AgentChat({ onClose }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "👋 Hi! I'm your executive calendar assistant. Ask me anything about the leadership team's availability, PTO, or travel schedule.",
    }
  ])
  const [input, setInput]     = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef             = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (question) => {
    const q = question || input.trim()
    if (!q || loading) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: q }])
    setLoading(true)
    try {
      const res = await agentApi.query(q)
      setMessages(prev => [...prev, { role: 'assistant', text: res.data.answer }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', text: '⚠️ Sorry, I encountered an error. Please try again.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.panel} className="slide-in">
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.botIcon}>🤖</div>
            <div>
              <div style={styles.headerTitle}>Executive Calendar Agent</div>
              <div style={styles.headerSub}>Powered by Claude Sonnet 4.5</div>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div style={styles.suggestions}>
            <div style={styles.suggestLabel}>Try asking:</div>
            {SUGGESTIONS.map((s, i) => (
              <button key={i} style={styles.suggestion} onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Messages */}
        <div style={styles.messages}>
          {messages.map((msg, i) => (
            <div key={i} style={{ ...styles.msg, ...(msg.role === 'user' ? styles.msgUser : styles.msgBot) }}>
              {msg.role === 'assistant' && <div style={styles.msgIcon}>🤖</div>}
              <div style={{ ...styles.bubble, ...(msg.role === 'user' ? styles.bubbleUser : styles.bubbleBot) }}>
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ ...styles.msg, ...styles.msgBot }}>
              <div style={styles.msgIcon}>🤖</div>
              <div style={{ ...styles.bubble, ...styles.bubbleBot }}>
                <span style={styles.typing}>
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={styles.inputRow}>
          <input
            style={styles.input}
            placeholder="Ask about availability, PTO, travel…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            disabled={loading}
            autoFocus
          />
          <button
            style={{ ...styles.sendBtn, opacity: (!input.trim() || loading) ? 0.5 : 1 }}
            onClick={() => send()}
            disabled={!input.trim() || loading}
          >
            ↑
          </button>
        </div>
      </div>

      <style>{`
        .slide-in { animation: slideInRight 0.22s ease forwards; }
        @keyframes slideInRight { from { opacity:0; transform: translateX(24px); } to { opacity:1; transform: translateX(0); } }
        .typing { display:flex; gap:4px; align-items:center; padding:4px 0; }
        .typing span { width:7px; height:7px; background:var(--text-muted); border-radius:50%; animation:bounce 1.2s infinite; }
        .typing span:nth-child(2) { animation-delay:0.2s; }
        .typing span:nth-child(3) { animation-delay:0.4s; }
        @keyframes bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }
      `}</style>
    </div>
  )
}

const styles = {
  overlay: { position:'fixed', inset:0, zIndex:300, pointerEvents:'none' },
  panel: {
    position:'absolute', right:0, top:0, bottom:0, width:420,
    background:'#fff', boxShadow:'-4px 0 32px rgba(0,0,0,0.15)',
    display:'flex', flexDirection:'column', pointerEvents:'all',
    fontFamily:'Lato, sans-serif',
  },
  header: { background:'var(--bg-dark)', padding:'16px 20px', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 },
  headerLeft: { display:'flex', gap:12, alignItems:'center' },
  botIcon: { width:38, height:38, background:'var(--primary)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 },
  headerTitle: { color:'#fff', fontWeight:700, fontSize:14 },
  headerSub:   { color:'rgba(255,255,255,0.5)', fontSize:11, marginTop:2 },
  closeBtn: { background:'rgba(255,255,255,0.1)', border:'none', color:'#fff', width:30, height:30, borderRadius:6, cursor:'pointer', fontSize:16, display:'flex', alignItems:'center', justifyContent:'center' },
  suggestions: { padding:'16px 20px', borderBottom:'1px solid var(--border)', flexShrink:0 },
  suggestLabel: { fontSize:11, color:'var(--text-muted)', fontWeight:700, marginBottom:8, textTransform:'uppercase', letterSpacing:'0.5px' },
  suggestion: { display:'block', width:'100%', textAlign:'left', background:'var(--bg-surface)', border:'1px solid var(--border)', borderRadius:8, padding:'8px 12px', fontSize:12, color:'var(--text-primary)', cursor:'pointer', marginBottom:6, transition:'all 0.15s', fontFamily:'Lato, sans-serif' },
  messages: { flex:1, overflowY:'auto', padding:'16px 20px', display:'flex', flexDirection:'column', gap:12 },
  msg: { display:'flex', gap:8, alignItems:'flex-end' },
  msgUser: { flexDirection:'row-reverse' },
  msgBot:  { flexDirection:'row' },
  msgIcon: { width:28, height:28, background:'var(--primary)', borderRadius:999, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, flexShrink:0 },
  bubble: { maxWidth:'80%', padding:'10px 14px', borderRadius:12, fontSize:13, lineHeight:1.6 },
  bubbleUser: { background:'var(--primary)', color:'#fff', borderBottomRightRadius:4 },
  bubbleBot:  { background:'var(--bg-surface)', color:'var(--text-primary)', borderBottomLeftRadius:4, border:'1px solid var(--border)' },
  inputRow: { padding:'12px 16px', borderTop:'1px solid var(--border)', display:'flex', gap:8, flexShrink:0 },
  input: { flex:1, padding:'10px 14px', border:'1.5px solid var(--border-dark)', borderRadius:10, fontSize:13, fontFamily:'Lato, sans-serif', color:'var(--text-primary)', outline:'none' },
  sendBtn: { width:40, height:40, background:'var(--primary)', border:'none', borderRadius:10, color:'#fff', fontSize:20, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
}
