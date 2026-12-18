// What each day's app shows when it opens: the drop itself, running. Ink and paper only, like the
// logos. Every stage loops on its own clock so a recording can start at any moment.

import { type CSSProperties, type ReactNode, useEffect, useState } from 'react'
import { strokes } from './sketch'

const INK = '#141414'

/** Seconds since the stage mounted, ticking about 20 times a second. */
function useClock() {
  const [t, setT] = useState(0)
  useEffect(() => {
    const t0 = performance.now()
    const id = setInterval(() => setT((performance.now() - t0) / 1000), 50)
    return () => clearInterval(id)
  }, [])
  return t
}
const wave = (t: number, p: number) => (1 - Math.cos((t / p) * Math.PI * 2)) / 2
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const pad = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, '0')

/** One of the hand-drawn sketches, already inked, at any size. */
function Sketch({ n, size, sw = 3 }: { n: number; size: number; sw?: number }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      stroke={INK}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {strokes(n).map((p, i) => (
        <path key={`${n}-${i}`} d={p.d} fill={p.dot ? INK : 'none'} />
      ))}
    </svg>
  )
}

const card: CSSProperties = { background: '#fff', borderRadius: 18, boxShadow: 'inset 0 0 0 1.5px rgba(20,20,20,.1)' }
const row = (gap = 12): CSSProperties => ({ display: 'flex', alignItems: 'center', gap })
const col = (gap = 10): CSSProperties => ({ display: 'flex', flexDirection: 'column', gap })
const small: CSSProperties = { fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', opacity: 0.5 }

/** A watch with a face. */
function Watch({ children, s = 1 }: { children: ReactNode; s?: number }) {
  return (
    <div style={{ ...col(0), alignItems: 'center', transform: `scale(${s})` }}>
      <div style={{ width: 54, height: 22, borderRadius: '10px 10px 0 0', boxShadow: `inset 0 0 0 2px ${INK}` }} />
      <div
        style={{
          width: 96,
          height: 112,
          borderRadius: 28,
          background: INK,
          padding: 8,
          display: 'flex'
        }}
      >
        <div
          style={{
            flex: 1,
            borderRadius: 21,
            background: '#fff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            overflow: 'hidden'
          }}
        >
          {children}
        </div>
      </div>
      <div style={{ width: 54, height: 22, borderRadius: '0 0 10px 10px', boxShadow: `inset 0 0 0 2px ${INK}` }} />
    </div>
  )
}
const face = (big: string, label: string) => (
  <>
    <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>{big}</div>
    <div style={{ fontSize: 9, fontWeight: 700, opacity: 0.55, textTransform: 'uppercase', letterSpacing: '.06em' }}>
      {label}
    </div>
  </>
)
function Watches({ faces, t }: { faces: [string, string][]; t: number }) {
  return (
    <div style={row(18)}>
      {faces.map(([b, l], i) => (
        <div key={l} style={{ transform: `translateY(${Math.sin(t * 1.4 + i) * 4}px)` }}>
          <Watch s={0.92}>{face(b, l)}</Watch>
        </div>
      ))}
    </div>
  )
}

/** A phone outline with content. */
function Phone({ children, w = 150, h = 290 }: { children: ReactNode; w?: number; h?: number }) {
  return (
    <div style={{ width: w, height: h, borderRadius: 30, background: INK, padding: 6 }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 25, background: '#fff', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 8, left: '50%', width: 46, height: 13, marginLeft: -23, borderRadius: 7, background: INK }} />
        {children}
      </div>
    </div>
  )
}

function Pill({ on, w = 64 }: { on: boolean; w?: number }) {
  return (
    <div style={{ width: w, height: w * 0.58, borderRadius: w, background: on ? INK : '#e6e5e2', position: 'relative', transition: 'background .3s' }}>
      <div
        style={{
          position: 'absolute',
          top: 3,
          left: on ? w - w * 0.58 + 3 : 3,
          width: w * 0.58 - 6,
          height: w * 0.58 - 6,
          borderRadius: '50%',
          background: '#fff',
          transition: 'left .35s cubic-bezier(.3,.7,.2,1)'
        }}
      />
    </div>
  )
}

function Countdown({ secs, label }: { secs: number; label: string }) {
  const s = Math.max(0, secs)
  return (
    <div style={{ ...card, borderRadius: 40, padding: '18px 28px', ...row(18) }}>
      <span style={{ ...small, opacity: 0.6 }}>{label}</span>
      <span style={{ fontSize: 34, fontWeight: 800, fontVariantNumeric: 'tabular-nums', letterSpacing: '-.02em' }}>
        {pad(s / 3600)}:{pad((s % 3600) / 60)}:{pad(s % 60)}
      </span>
    </div>
  )
}

const STAGES: ((t: number) => ReactNode)[] = [
  // 1 Step Tray: one tray grows and shrinks through send, review and done.
  (t) => {
    const steps = [
      { h: 120, title: 'Send to Maya', line: '$24.00', cta: 'Review' },
      { h: 170, title: 'Review', line: 'From Everyday · Arrives now', cta: 'Send' },
      { h: 100, title: 'Sent', line: 'Maya has it', cta: 'Done' }
    ]
    const i = Math.floor(t / 1.6) % 3
    const k = ease(clamp((t % 1.6) / 0.5))
    const prev = steps[(i + 2) % 3]!
    const cur = steps[i]!
    const h = prev.h + (cur.h - prev.h) * k
    return (
      <Phone>
        <div style={{ position: 'absolute', left: 10, right: 10, bottom: 10, height: h, ...card, borderRadius: 22, padding: 14, ...col(6) }}>
          <div style={{ ...row(4), justifyContent: 'center' }}>
            {[0, 1, 2].map((d) => <span key={d} style={{ width: d === i ? 14 : 5, height: 5, borderRadius: 3, background: INK, opacity: d === i ? 1 : 0.25 }} />)}
          </div>
          <div style={{ opacity: k, filter: `blur(${(1 - k) * 4}px)`, ...col(2) }}>
            <b style={{ fontSize: 16 }}>{cur.title}</b>
            <span style={{ fontSize: 12, opacity: 0.6 }}>{cur.line}</span>
          </div>
          <div style={{ marginTop: 'auto', height: 36, borderRadius: 12, background: INK, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 13 }}>{cur.cta}</div>
        </div>
      </Phone>
    )
  },
  // 2 Camera: the viewfinder focuses, the exposure sun slides, the shutter blinks.
  (t) => {
    const c = t % 4
    const focus = clamp((c - 0.4) / 0.4)
    const sun = c > 1 && c < 2.6 ? Math.sin(((c - 1) / 1.6) * Math.PI) * 22 : 0
    const blink = c > 2.9 && c < 3.1
    const mode = Math.floor(t / 4) % 3
    return (
      <Phone>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 34, height: 180, background: '#ecebe7', overflow: 'hidden' }}>
          {[1, 2].map((k) => <div key={`v${k}`} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(k * 100) / 3}%`, width: 1, background: 'rgba(20,20,20,.15)' }} />)}
          {[1, 2].map((k) => <div key={`h${k}`} style={{ position: 'absolute', left: 0, right: 0, top: `${(k * 100) / 3}%`, height: 1, background: 'rgba(20,20,20,.15)' }} />)}
          <div style={{ position: 'absolute', left: 52, top: 70, width: 40 - focus * 10, height: 40 - focus * 10, marginLeft: focus * 5, marginTop: focus * 5, borderRadius: 6, boxShadow: `inset 0 0 0 1.5px ${INK}`, opacity: c > 0.3 ? 1 : 0 }} />
          <div style={{ position: 'absolute', left: 102, top: 86 - sun, width: 10, height: 10, borderRadius: '50%', boxShadow: `inset 0 0 0 1.5px ${INK}`, opacity: c > 0.8 ? 1 : 0 }} />
          <div style={{ position: 'absolute', inset: 0, background: INK, opacity: blink ? 0.85 : 0 }} />
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 222, ...row(12), justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
          {['PHOTO', 'SQUARE', 'VIDEO'].map((m, i) => <span key={m} style={{ opacity: i === mode ? 1 : 0.35 }}>{m}</span>)}
        </div>
        <div style={{ position: 'absolute', left: '50%', bottom: 12, width: 34, height: 34, marginLeft: -17, borderRadius: '50%', boxShadow: `inset 0 0 0 2px ${INK}`, display: 'grid', placeItems: 'center' }}>
          <div style={{ width: blink ? 22 : 26, height: blink ? 22 : 26, borderRadius: mode === 2 ? 6 : '50%', background: mode === 2 ? '#ff6f8f' : INK }} />
        </div>
      </Phone>
    )
  },
  // 3 Flip Countdown: split-flap digits flip down to a date.
  (t) => {
    const secs = 16 * 3600 + 7 * 60 + 18 - Math.floor(t)
    const digits = `${pad(secs / 3600)}${pad((secs % 3600) / 60)}${pad(secs % 60)}`
    const f = t % 1
    return (
      <div style={{ ...row(6) }}>
        {digits.split('').map((d, i) => {
          const flip = i === 5 && f < 0.3
          return (
            <div key={`d${i}`} style={{ ...row(0), marginRight: i % 2 === 1 && i < 5 ? 10 : 0 }}>
              <div style={{ position: 'relative', width: 40, height: 58, borderRadius: 9, background: INK, color: '#fff', display: 'grid', placeItems: 'center', fontSize: 34, fontWeight: 800, fontVariantNumeric: 'tabular-nums', overflow: 'hidden' }}>
                {d}
                <div style={{ position: 'absolute', left: 0, right: 0, top: 28, height: 2, background: '#fff', opacity: 0.85 }} />
                {flip && <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 29, background: '#2a2a2a', transformOrigin: 'bottom', transform: `scaleY(${1 - f / 0.3})` }} />}
              </div>
            </div>
          )
        })}
      </div>
    )
  },
  // 4 Tangle: one pin drags inside until nothing crosses.
  (t) => {
    const k = ease(clamp(((t % 4) - 0.5) / 1.6))
    const back = (t % 4) > 3.4 ? ease(((t % 4) - 3.4) / 0.6) : 0
    const m = k * (1 - back)
    const pins: [number, number][] = [[40, 40], [200, 50], [190, 190], [50, 180], [230 - m * 110, 150 - m * 40]]
    const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 1], [4, 3]]
    return (
      <svg width={240} height={230} viewBox="0 0 240 230" style={{ overflow: 'visible' }}>
        {edges.map(([a, b]) => <line key={`${a}${b}`} x1={pins[a]![0]} y1={pins[a]![1]} x2={pins[b]![0]} y2={pins[b]![1]} stroke={INK} strokeWidth={3} strokeLinecap="round" />)}
        {pins.map(([x, y], i) => <circle key={`p${i}`} cx={x} cy={y} r={11} fill="#fff" stroke={INK} strokeWidth={3} />)}
      </svg>
    )
  },
  // 5 Watch faces: three of the fifteen templates on the wrist.
  (t) => <Watches t={t} faces={[[`${Math.round(14 + wave(t, 3) * 3)}km`, 'Drift'], [`${70 + Math.round(wave(t, 1.2) * 8)}`, 'Pulse bpm'], [`$${(1240 + Math.round(wave(t, 2) * 60)).toLocaleString('en-US')}`, 'Ledgerly']]} />,
  // 6 Split Button: Pause splits into Resume and Finish, then melts back.
  (t) => {
    const k = ease(clamp(((t % 4) < 2 ? t % 4 : 4 - (t % 4)) / 0.9))
    return (
      <div style={{ position: 'relative', width: 280, height: 120, display: 'grid', placeItems: 'center' }}>
        <div style={{ ...row(0), position: 'relative', width: 240, height: 56 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, height: 56, width: 240 - k * 112, borderRadius: 24, ...card, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 16 }}>
            {k > 0.5 ? 'Resume' : 'Pause'}
          </div>
          <div style={{ position: 'absolute', right: 0, top: 0, height: 56, width: 100 * k, borderRadius: 24, background: INK, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 16, opacity: k, overflow: 'hidden' }}>
            Finish
          </div>
        </div>
      </div>
    )
  },
  // 7 Photo Editor: the tabs step through Crop, Adjust, Filters and Markup.
  (t) => {
    const tab = Math.floor(t / 1.6) % 4
    const f = (t % 1.6) / 1.6
    const crop = tab === 0 ? 10 + wave(f, 1) * 14 : 0
    const light = tab === 1 ? 0.75 + f * 0.35 : 1
    return (
      <Phone>
        <div style={{ position: 'absolute', left: 12, right: 12, top: 40, height: 170, borderRadius: 8, overflow: 'hidden', background: '#ecebe7', filter: `brightness(${light})${tab === 2 ? ` grayscale(${f})` : ''}` }}>
          <svg width="100%" height="100%" viewBox="0 0 126 170" preserveAspectRatio="none">
            <circle cx={88} cy={48} r={14} fill="none" stroke={INK} strokeWidth={2.5} />
            <path d="M0 140 L40 92 L68 122 L88 102 L126 140" fill="none" stroke={INK} strokeWidth={2.5} />
            {tab === 3 && <path d={`M20 40 Q40 ${20 + f * 30} 60 40`} fill="none" stroke="#ff6f8f" strokeWidth={4} strokeLinecap="round" strokeDasharray={80} strokeDashoffset={80 - f * 80} />}
          </svg>
          {tab === 0 && <div style={{ position: 'absolute', inset: crop, boxShadow: `0 0 0 999px rgba(20,20,20,.35), inset 0 0 0 2px #fff` }} />}
        </div>
        <div style={{ position: 'absolute', left: 8, right: 8, bottom: 18, ...row(0), justifyContent: 'space-around', fontSize: 10, fontWeight: 700 }}>
          {['Crop', 'Adjust', 'Filters', 'Markup'].map((m, i) => <span key={m} style={{ opacity: i === tab ? 1 : 0.35 }}>{m}</span>)}
        </div>
      </Phone>
    )
  },
  // 8 Pull to Search: the list pulls down, a drop forms, and it becomes the search field.
  (t) => {
    const c = t % 4
    const pull = c < 1.4 ? ease(c / 1.4) : c < 3.2 ? 1 : 1 - ease((c - 3.2) / 0.8)
    const field = c > 1.4 && c < 3.2 ? ease(clamp((c - 1.4) / 0.4)) : c >= 3.2 ? 1 - ease((c - 3.2) / 0.8) : 0
    return (
      <Phone>
        <div style={{ position: 'absolute', left: 12, right: 12, top: 34 + pull * 44, ...col(8) }}>
          {['Inbox', 'Receipts', 'Travel', 'Recipes', 'Notes'].map((r) => (
            <div key={r} style={{ ...card, borderRadius: 12, padding: '9px 12px', fontSize: 13, fontWeight: 600 }}>{r}</div>
          ))}
        </div>
        <div style={{ position: 'absolute', top: 36, left: '50%', transform: 'translateX(-50%)', width: 24 + field * 150, height: 10 + pull * 22 - field * 0, borderRadius: 18, ...card, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 600, opacity: pull }}>
          {field > 0.6 ? <span style={{ opacity: 0.5 }}>Search</span> : null}
        </div>
      </Phone>
    )
  },
  // 9 Video Editor: the playhead runs the timeline and the clip splits under it.
  (t) => {
    const p = (t % 4) / 4
    const split = p > 0.45
    return (
      <div style={{ ...col(14), width: 300 }}>
        <div style={{ height: 150, borderRadius: 16, background: INK, color: '#fff', display: 'grid', placeItems: 'center', position: 'relative' }}>
          <svg width={30} height={30} viewBox="0 0 30 30"><path d="M8 5 L25 15 L8 25 Z" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinejoin="round" /></svg>
          <span style={{ position: 'absolute', left: 14, bottom: 12, fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>0:{pad(p * 24)}</span>
          {p > 0.6 && <b style={{ position: 'absolute', top: 18, fontSize: 18 }}>Day one</b>}
        </div>
        <div style={{ position: 'relative', height: 44, ...row(4) }}>
          <div style={{ ...card, borderRadius: 10, height: 40, flex: split ? 0.45 : 1, transition: 'flex .2s' }} />
          {split && <div style={{ ...card, borderRadius: 10, height: 40, flex: 0.55 }} />}
          <div style={{ position: 'absolute', top: -6, bottom: -6, left: `${p * 100}%`, width: 2.5, background: '#ff6f8f', borderRadius: 2 }} />
        </div>
        <div style={{ ...row(8), justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>
          {['Trim', 'Split', '2×', 'Title'].map((m, i) => <span key={m} style={{ ...card, borderRadius: 12, padding: '6px 10px', opacity: (i === 1 && split && p < 0.6) || (i === 3 && p > 0.6) ? 1 : 0.5 }}>{m}</span>)}
        </div>
      </div>
    )
  },
  // 10 Mention Field: type @, a list grows from the caret, the name becomes a token.
  (t) => {
    const c = t % 4.5
    const typed = '@ma'.slice(0, Math.floor(clamp((c - 0.4) / 0.9) * 3))
    const list = c > 1.4 && c < 2.6 ? ease(clamp((c - 1.4) / 0.3)) : 0
    const token = c >= 2.6
    return (
      <div style={{ ...col(8), width: 290 }}>
        <div style={{ ...card, borderRadius: 16, padding: '14px 16px', fontSize: 15, fontWeight: 600, ...row(6) }}>
          <span>Lunch with</span>
          {token ? <span style={{ background: INK, color: '#fff', borderRadius: 9, padding: '3px 9px' }}>Maya</span> : <span>{typed}</span>}
          <span style={{ width: 2, height: 18, background: INK, opacity: t % 1 > 0.5 ? 1 : 0 }} />
        </div>
        <div style={{ ...card, borderRadius: 14, padding: 6, marginLeft: 70, width: 160, transformOrigin: 'top left', transform: `scale(${0.6 + list * 0.4})`, opacity: list, ...col(2) }}>
          {['Maya', 'Marco', 'Mateo'].map((n, i) => <div key={n} style={{ padding: '7px 10px', borderRadius: 9, fontSize: 13, fontWeight: 600, background: i === 0 ? '#efeeeb' : 'none' }}>{n}</div>)}
        </div>
      </div>
    )
  },
  // 11 Gift Card: a redeem code types itself in.
  (t) => {
    const code = 'SP24-GF12-1226'
    const n = Math.floor((t % 5) * 5)
    return (
      <div style={{ ...card, padding: 22, ...col(14), width: 290 }}>
        <div style={{ height: 120, borderRadius: 14, background: INK, color: '#fff', padding: 16, ...col(4), justifyContent: 'space-between' }}>
          <span style={{ ...small, opacity: 0.7, color: '#fff' }}>Gift card</span>
          <b style={{ fontSize: 30 }}>$50</b>
        </div>
        <div style={{ height: 44, borderRadius: 12, boxShadow: `inset 0 0 0 1.5px ${INK}`, padding: '0 14px', display: 'flex', alignItems: 'center', fontWeight: 700, letterSpacing: '.08em', fontVariantNumeric: 'tabular-nums' }}>
          {code.slice(0, n)}
          <span style={{ width: 2, height: 20, background: INK, marginLeft: 2, opacity: t % 1 > 0.5 ? 1 : 0 }} />
        </div>
      </div>
    )
  },
  // 12 Add-on deal: 25% off for three days, Dec 12 to 14.
  (t) => (
    <div style={{ ...col(14), alignItems: 'center' }}>
      <div style={{ ...row(10), alignItems: 'baseline' }}>
        <span style={{ fontSize: 22, fontWeight: 700, textDecoration: 'line-through', opacity: 0.4 }}>$129</span>
        <span style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-.02em' }}>$97</span>
      </div>
      <span style={{ ...small }}>Add-on, either product</span>
      <Countdown secs={71 * 3600 + 59 * 60 + 40 - t} label="Ends in" />
    </div>
  ),
  // 13 Airmail: the style's envelope paper, stamp and par avion stripe.
  (t) => {
    const k = ease(clamp((t % 4) / 0.8))
    return (
      <div style={{ position: 'relative', width: 290, height: 190, borderRadius: 14, background: '#fbf8f1', boxShadow: 'inset 0 0 0 1.5px rgba(20,20,20,.12)', overflow: 'hidden', transform: `rotate(${-3 + k * 3}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 14, padding: 7, background: 'repeating-linear-gradient(135deg,#ff6f8f 0 14px,#fbf8f1 14px 22px,#1f3a93 22px 36px,#fbf8f1 36px 44px)' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: 9, background: '#fbf8f1' }} />
        </div>
        <div style={{ position: 'absolute', right: 22, top: 22, width: 52, height: 62, borderRadius: 4, background: '#fff', boxShadow: `0 0 0 2px #fff, 0 0 0 3.5px ${INK}`, display: 'grid', placeItems: 'center' }}>
          <Sketch n={13} size={38} sw={4} />
        </div>
        <div style={{ position: 'absolute', left: 28, top: 26, ...small, opacity: 0.7, color: '#1f3a93' }}>Par avion</div>
        <div style={{ position: 'absolute', left: 28, top: 92, ...col(9) }}>
          {[140, 110, 80].map((w, i) => <div key={w} style={{ width: w * clamp(k * 1.4 - i * 0.2), height: 3, borderRadius: 2, background: INK }} />)}
        </div>
      </div>
    )
  },
  // 14 App Icon Picker: an icon picked, the home icon swaps.
  (t) => {
    const pick = Math.floor(t / 1.4) % 4
    const icons = [1, 17, 25, 21]
    return (
      <div style={{ ...row(26) }}>
        <div style={{ width: 84, height: 84, borderRadius: 20, background: INK, display: 'grid', placeItems: 'center' }}>
          <div style={{ width: 70, height: 70, borderRadius: 16, background: '#fff', display: 'grid', placeItems: 'center' }}>
            <Sketch n={icons[pick] ?? 1} size={52} sw={3.6} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 64px)', gap: 10 }}>
          {icons.map((n, i) => (
            <div key={`i${n}`} style={{ ...card, width: 64, height: 64, borderRadius: 15, display: 'grid', placeItems: 'center', boxShadow: `inset 0 0 0 ${i === pick ? 2.5 : 1.5}px ${i === pick ? INK : 'rgba(20,20,20,.16)'}` }}>
              <Sketch n={n} size={40} sw={4} />
            </div>
          ))}
        </div>
      </div>
    )
  },
  // 15 Reschedule Drag: an event lifts and slides to a new hour.
  (t) => {
    const c = t % 4
    const k = c < 0.6 ? 0 : c < 1.8 ? ease((c - 0.6) / 1.2) : c < 3.2 ? 1 : 1 - ease((c - 3.2) / 0.8)
    const lift = c > 0.4 && c < 2 ? 1 : 0
    return (
      <div style={{ position: 'relative', width: 280, height: 240 }}>
        {['9 AM', '10 AM', '11 AM', '12 PM', '1 PM'].map((h, i) => (
          <div key={h} style={{ position: 'absolute', left: 0, right: 0, top: i * 48, ...row(10) }}>
            <span style={{ width: 44, fontSize: 11, fontWeight: 700, opacity: 0.45 }}>{h}</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(20,20,20,.12)' }} />
          </div>
        ))}
        <div style={{ position: 'absolute', left: 58, right: 6, top: 8 + k * 144, height: 74, borderRadius: 12, background: INK, color: '#fff', padding: '10px 12px', ...col(2), transform: `scale(${1 + lift * 0.04})`, transition: 'transform .2s', boxShadow: lift ? '0 10px 24px rgba(20,20,20,.18)' : 'none' }}>
          <b style={{ fontSize: 14 }}>Design review</b>
          <span style={{ fontSize: 11, opacity: 0.7 }}>{k > 0.5 ? '12:00 – 1:30 PM' : '9:00 – 10:30 AM'}</span>
        </div>
      </div>
    )
  },
  // 16 Dye: a drop falls on the cloth and its colour spreads.
  (t) => {
    const c = t % 4
    const fall = clamp(c / 0.6)
    const spread = ease(clamp((c - 0.6) / 2.4))
    return (
      <div style={{ position: 'relative', width: 280, height: 250 }}>
        <div style={{ position: 'absolute', left: 20, right: 20, top: 70, bottom: 10, borderRadius: 18, background: '#fbf8f1', boxShadow: 'inset 0 0 0 1.5px rgba(20,20,20,.12)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: '50%', top: '50%', width: 300 * spread, height: 300 * spread, marginLeft: -150 * spread, marginTop: -150 * spread, borderRadius: '50%', background: 'radial-gradient(circle,#dccbf2 0%,#ff6f8f 35%,#ffd3bf 60%,rgba(255,193,214,0) 72%)', opacity: c > 3.6 ? 1 - (c - 3.6) / 0.4 : 1 }} />
        </div>
        {fall < 1 && <div style={{ position: 'absolute', left: 132, top: fall * 130, width: 16, height: 22, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: '#ff6f8f' }} />}
      </div>
    )
  },
  // 17 Rime and Polar: two new styles side by side, one light and one night.
  (t) => (
    <div style={{ ...row(12) }}>
      {[
        { name: 'Rime', bg: 'linear-gradient(160deg,#fbfbfb,#e6e8ea)', fg: INK },
        { name: 'Polar', bg: 'linear-gradient(170deg,#0f1622,#1b2738)', fg: '#eef2f7' }
      ].map((s, i) => (
        <div key={s.name} style={{ width: 140, height: 190, borderRadius: 22, background: s.bg, color: s.fg, padding: 14, boxShadow: 'inset 0 0 0 1.5px rgba(20,20,20,.12)', ...col(8), transform: `translateY(${(i ? 1 : -1) * wave(t, 3) * 4}px)` }}>
          <span style={{ ...small, color: s.fg }}>{s.name}</span>
          <b style={{ fontSize: 26, letterSpacing: '-.02em' }}>{i ? '04:12' : '72°'}</b>
          <div style={{ height: 6, borderRadius: 3, background: s.fg, opacity: 0.25, width: '80%' }} />
          <div style={{ height: 6, borderRadius: 3, background: s.fg, opacity: 0.25, width: '55%' }} />
          <div style={{ marginTop: 'auto', height: 30, borderRadius: 10, background: s.fg, color: i ? '#0f1622' : '#fff', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800 }}>Open</div>
        </div>
      ))}
    </div>
  ),
  // 18 Face ID Button: the frame scans, then closes into a check.
  (t) => {
    const c = t % 3.6
    const scan = c < 1.6 ? (c / 1.6) : 1
    const done = ease(clamp((c - 1.6) / 0.5))
    const s = 44 - done * 14
    return (
      <div style={{ ...col(18), alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 120, height: 120 }}>
          {[[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].map(([x, y, sx, sy]) => (
            <div key={`${x}${y}`} style={{ position: 'absolute', left: x ? 120 - s : 0, top: y ? 120 - s : 0, width: s, height: s, borderLeft: sx! > 0 ? `4px solid ${INK}` : 'none', borderRight: sx! < 0 ? `4px solid ${INK}` : 'none', borderTop: sy! > 0 ? `4px solid ${INK}` : 'none', borderBottom: sy! < 0 ? `4px solid ${INK}` : 'none', borderRadius: 6, opacity: 1 - done }} />
          ))}
          {done < 1 && <div style={{ position: 'absolute', left: 14, right: 14, top: 10 + scan * 96, height: 3, borderRadius: 2, background: INK, opacity: 0.6 * (1 - done) }} />}
          <svg width={120} height={120} viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0 }}>
            <path d="M34 62 L52 80 L88 42" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={90} strokeDashoffset={90 - done * 90} />
          </svg>
        </div>
        <div style={{ height: 44, padding: '0 26px', borderRadius: 18, background: INK, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 14 }}>{done > 0.5 ? 'Unlocked' : 'Unlock with Face ID'}</div>
      </div>
    )
  },
  // 19 Widgets: a small, a medium and a large one on the Home Screen.
  (t) => (
    <Phone w={190} h={300}>
      <div style={{ position: 'absolute', inset: '34px 12px 12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gridAutoRows: 62, gap: 8 }}>
        <div style={{ borderRadius: 16, background: INK, color: '#fff', padding: 8, ...col(2) }}><span style={{ fontSize: 9, fontWeight: 800, opacity: 0.6 }}>PULSE</span><b style={{ fontSize: 20 }}>{70 + Math.round(wave(t, 1.2) * 8)}</b></div>
        <div style={{ ...card, borderRadius: 16, padding: 8, ...col(2) }}><span style={{ fontSize: 9, fontWeight: 800, opacity: 0.5 }}>DRIFT</span><b style={{ fontSize: 20 }}>{(14 + wave(t, 3) * 3).toFixed(1)}</b></div>
        <div style={{ ...card, gridColumn: 'span 2', borderRadius: 16, padding: 10, ...col(6) }}>
          <span style={{ fontSize: 9, fontWeight: 800, opacity: 0.5 }}>LEDGERLY · THIS WEEK</span>
          <div style={{ ...row(4), alignItems: 'flex-end', height: 26 }}>{Array.from({ length: 7 }, (_, i) => <div key={`b${i}`} style={{ flex: 1, height: 6 + 20 * wave(t + i * 0.5, 3), borderRadius: 3, background: INK }} />)}</div>
        </div>
        <div style={{ ...card, gridColumn: 'span 2', gridRow: 'span 2', borderRadius: 16, padding: 10, ...col(6) }}>
          <span style={{ fontSize: 9, fontWeight: 800, opacity: 0.5 }}>ALMANAC</span>
          <b style={{ fontSize: 16 }}>Dec 19</b>
          {['Wrap gifts', 'Call Sam'].map((s) => <span key={s} style={{ fontSize: 12, fontWeight: 600 }}>{s}</span>)}
        </div>
      </div>
    </Phone>
  ),
  // 20 Undo Pill: a row slides away and a pill offers it back.
  (t) => {
    const c = t % 4.5
    const gone = c < 0.6 ? 0 : c < 1.1 ? ease((c - 0.6) / 0.5) : c < 3.2 ? 1 : 1 - ease(clamp((c - 3.2) / 0.5))
    const pill = c > 1 && c < 3.4 ? ease(clamp((c - 1) / 0.35)) : 0
    const rows = ['Groceries', 'Call the bank', 'Book flights', 'Return parcel']
    return (
      <Phone>
        <div style={{ position: 'absolute', left: 12, right: 12, top: 36, ...col(8) }}>
          {rows.map((r, i) => (
            <div key={r} style={{ ...card, borderRadius: 12, boxSizing: 'border-box', padding: i === 1 ? `${9 * (1 - gone)}px 12px` : '9px 12px', maxHeight: i === 1 ? 40 * (1 - gone) : 40, marginBottom: i === 1 ? -8 * gone : 0, whiteSpace: 'nowrap', overflow: 'hidden', fontSize: 13, fontWeight: 600, transform: i === 1 ? `translateX(${-gone * 140}px)` : 'none', opacity: i === 1 ? 1 - gone : 1 }}>{r}</div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: '50%', bottom: 18, transform: `translate(-50%, ${(1 - pill) * 50}px)`, opacity: pill, ...row(10), background: INK, color: '#fff', borderRadius: 18, padding: '8px 14px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
          <span style={{ opacity: 0.7 }}>Deleted</span>
          <span>Undo</span>
        </div>
      </Phone>
    )
  },
  // 21 Wishlist: save it, the ring answers.
  (t) => {
    const on = t % 3 > 1.2
    const a = on ? clamp((t % 3 - 1.2) / 0.8) : 0
    return (
      <div style={{ position: 'relative', ...row(16) }}>
        <div style={{ position: 'relative', width: 88, height: 88 }}>
          <div style={{ position: 'absolute', inset: -a * 26, borderRadius: '50%', boxShadow: `inset 0 0 0 1.5px rgba(20,20,20,${0.4 * (1 - a)})` }} />
          <div style={{ ...card, position: 'absolute', inset: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', background: on ? INK : '#fff' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={on ? '#fff' : 'none'} stroke={on ? '#fff' : INK} strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div style={col(2)}>
          <b style={{ fontSize: 22 }}>{on ? 'On your list' : 'Wishlist'}</b>
          <span style={{ ...small }}>{on ? 4 : 3} saved</span>
        </div>
      </div>
    )
  },
  // 22 Giftlist: gifts tick off.
  (t) => {
    const n = Math.floor(t / 0.9) % 5
    return (
      <div style={{ ...card, padding: 20, width: 290, ...col(12) }}>
        <span style={{ ...small }}>Giftlist · 4 people</span>
        {[
          ['Mum', 'Scarf'],
          ['Sam', 'Headphones'],
          ['Ade', 'Board game'],
          ['Lee', 'Plant']
        ].map(([who, what], i) => (
          <div key={who} style={row(12)}>
            <span style={{ width: 20, height: 20, borderRadius: 6, background: i < n ? INK : '#fff', boxShadow: `inset 0 0 0 2px ${INK}`, color: '#fff', fontSize: 12, fontWeight: 800, display: 'grid', placeItems: 'center' }}>
              {i < n ? '✓' : ''}
            </span>
            <b style={{ width: 44, fontSize: 15 }}>{who}</b>
            <span style={{ fontSize: 15, opacity: i < n ? 0.4 : 0.8, textDecoration: i < n ? 'line-through' : 'none' }}>{what}</span>
          </div>
        ))}
      </div>
    )
  },
  // 23 Live Activities: the island grows, the lock screen card fills.
  (t) => {
    const k = ease(clamp(wave(t, 3.4) * 1.3))
    return (
      <Phone>
        <div style={{ position: 'absolute', top: 8, left: '50%', width: 46 + 84 * k, height: 13 + 30 * k, transform: 'translateX(-50%)', borderRadius: 7 + 12 * k, background: INK, color: '#fff', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: k > 0.6 ? '0 12px' : 0, overflow: 'hidden', whiteSpace: 'nowrap' }}>
          {k > 0.6 && (
            <>
              <span>Order</span>
              <span>{Math.max(1, Math.round(12 - k * 8))} min</span>
            </>
          )}
        </div>
        <div style={{ ...card, position: 'absolute', left: 10, right: 10, bottom: 18, padding: 12, ...col(8) }}>
          <b style={{ fontSize: 13 }}>Arriving soon</b>
          <div style={{ height: 4, borderRadius: 2, background: '#e2e1de' }}>
            <div style={{ height: '100%', width: `${30 + 70 * k}%`, borderRadius: 2, background: INK }} />
          </div>
        </div>
      </Phone>
    )
  },
  // 24 Christmas deal: 50% off everything for three days, Dec 24 to 26.
  (t) => (
    <div style={{ ...col(14), alignItems: 'center' }}>
      <div style={{ ...row(10), alignItems: 'baseline' }}>
        <span style={{ fontSize: 22, fontWeight: 700, textDecoration: 'line-through', opacity: 0.4 }}>$329</span>
        <span style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-.02em' }}>$165</span>
      </div>
      <span style={{ ...small }}>Everything, 50% off</span>
      <Countdown secs={71 * 3600 + 59 * 60 + 50 - t} label="Ends in" />
    </div>
  ),
  // 25 Daily Doors: the template itself, a month of doors opening one a day.
  (t) => {
    const RAMP = ['#f9c3d6', '#ffd3bf', '#ff6f8f', '#dccbf2']
    const INKS = ['#0a0a0a', '#0a0a0a', '#0a0a0a', '#0a0a0a']
    const open = 1 + Math.floor((t * 2.2) % 30) // 1..25, then a short hold on 25
    const shown = Math.min(25, open)
    return (
      <Phone w={176} h={344}>
        <div style={{ position: 'absolute', inset: 0, padding: '38px 14px 14px', display: 'flex', flexDirection: 'column', gap: 4, color: INK }}>
          <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.45 }}>Daily Doors</div>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-.03em', lineHeight: 1 }}>
            Day {shown} <span style={{ opacity: 0.22 }}>of 25</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(25,1fr)', gap: 1.5, margin: '8px 0 12px' }}>
            {Array.from({ length: 25 }, (_, i) => (
              <i key={`t${i}`} style={{ height: 3, borderRadius: 2, background: i < shown ? (i + 1 === shown ? '#ff6f8f' : INK) : 'rgba(20,20,20,.09)' }} />
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 6 }}>
            {Array.from({ length: 25 }, (_, i) => {
              const n = i + 1
              const on = n <= shown
              const now = n === shown
              return (
                <div
                  key={`d${n}`}
                  style={{
                    aspectRatio: '1',
                    borderRadius: 7,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 10,
                    fontWeight: 700,
                    background: on ? RAMP[i % 4] : '#f1f0ed',
                    color: on ? INKS[i % 4] : 'rgba(20,20,20,.3)',
                    transform: now ? 'scale(1.08)' : 'none',
                    boxShadow: now ? '0 0 0 1.5px #fff, 0 0 0 3px #0a0a0a' : 'none',
                    transition: 'background .3s, transform .3s'
                  }}
                >
                  {n}
                </div>
              )
            })}
          </div>
          <div style={{ marginTop: 'auto', height: 30, borderRadius: 12, background: INK, color: '#fff', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700 }}>
            Open door {shown}
          </div>
        </div>
      </Phone>
    )
  }
]

/** The running showcase for day `n` (1-25). */
export function Showcase({ n }: { n: number }) {
  const t = useClock()
  return <>{STAGES[(n - 1) % STAGES.length]?.(t)}</>
}
