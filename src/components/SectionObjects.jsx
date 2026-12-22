import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, AnimatePresence } from 'motion/react'
import content from '../content.json'
import Locker from './Locker'
import Certificates from './Certificates'
import GithubCity from './GithubCity'

const { ui, sections, about, education, projects, contact } = content
// left to right, as the objects stand on the platform
export const SECTION_IDS = ['about', 'contact', 'education', 'projects', 'github', 'skills', 'certificates']

// ---------- About: a printed ticket ----------

// fine engraved lines, like the print on a real ticket
function Engraving() {
  return (
    <svg className="wave" preserveAspectRatio="none" viewBox="0 0 600 400" fill="none" stroke="#7f9cc4" strokeWidth=".8" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <path key={i} d={`M0 ${i * 16} q75 ${40 - i * 3} 150 0 t150 0 t150 0 t150 0`} />
      ))}
    </svg>
  )
}

function AboutTicket() {
  return (
    <div className="tk-wrap tilt">
      <div className="tk">
        <div className="tk-main">
          <Engraving />
          <div className="tk-art">
            <b>{ui.stationLabel}</b>
          </div>
          <h2>{about.name}</h2>
          <p>
            {about.degree}, {about.school}
          </p>
          <p className="say">{about.say}</p>
        </div>
        <div className="tk-stub">
          <Engraving />
          <div>
            <small>{ui.ticketFrom}</small>
            <b>{about.location}</b>
          </div>
          <div>
            <small>{ui.graduation}</small>
            <b>{about.graduation}</b>
          </div>
          <div className="bars" />
          <span className="punch" />
        </div>
        <div className="sheen" />
      </div>
    </div>
  )
}

// ---------- Contact: the payphone ----------

function Handset() {
  const cord = 'M118 316c-50 34 60 26 12 56s-60 6-40 40'
  return (
    <svg viewBox="0 0 236 430" aria-hidden="true">
      <g stroke="#0a0c14" strokeWidth="4" strokeLinejoin="round">
        <path d="M66 128h104v26H66zM66 268h104v26H66z" fill="#8d96a8" />
        <path d={cord} fill="none" strokeWidth="13" />
        <path d={cord} fill="none" stroke="#59627a" strokeWidth="7" strokeDasharray="5 3" />
        <g className="hs">
          <path d="M78 62q40-26 80 0l10 58q-14 16-30 10v164q18-6 30 10l-10 58q-40 26-80 0l-10-58q12-16 30-10V130q-18 6-30-10z" fill="#1d2338" />
          <path d="M90 70q28-15 56 0M106 140v144" fill="none" stroke="#6a769a" strokeWidth="5" />
        </g>
      </g>
      <g className="ring" fill="none" stroke="#ffd08a" strokeWidth="5" strokeLinecap="round">
        <path d="M190 60q18 24 6 54M208 46q28 38 10 84" />
      </g>
    </svg>
  )
}

function ContactPhone() {
  const [say, setSay] = useState(ui.phoneIdle)
  const idle = () => setSay(ui.phoneIdle)
  return (
    <div className="ph1 tilt">
      <div className="ph1-l">
        <Handset />
      </div>
      <div className="ph1-r">
        <div className="lcd">
          <h2>{sections.contact.name}</h2>
          <p aria-hidden="true">{say}</p>
        </div>
        {contact.links.map((l, i) => {
          const tell = () => setSay(l.say)
          return (
            <a key={l.label} className="key" href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" onPointerEnter={tell} onPointerLeave={idle} onFocus={tell} onBlur={idle}>
              <i aria-hidden="true">{i + 1}</i>
              <div>
                <b>{l.label}</b>
                <span>{l.text}</span>
              </div>
              <em aria-hidden="true">▶</em>
            </a>
          )
        })}
      </div>
      <div className="sheen" />
    </div>
  )
}

// ---------- Education: split-flap board ----------

// the letters rattle, then land one by one
function Flaps({ word, first }) {
  const still = useReducedMotion()
  const [face, setFace] = useState(still ? word : '')
  useEffect(() => {
    if (still) return
    const set = /\d/.test(word) ? '0123456789' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const t0 = performance.now()
    const timer = setInterval(() => {
      const landed = Math.floor((performance.now() - t0 - 1100) / 170) - first + 1
      setFace([...word].map((l, i) => (i < landed ? l : set[Math.floor(Math.random() * set.length)])).join(''))
      if (landed >= word.length) clearInterval(timer)
    }, 70)
    return () => clearInterval(timer)
  }, [word, first, still])
  return (
    <div className="flaps" role="img" aria-label={word}>
      {[...word].map((_, i) => (
        <i key={i}>{face[i]}</i>
      ))}
    </div>
  )
}

function EducationBoard() {
  const E = education
  return (
    <div className="obj-board edu tilt">
      <div className="big">
        {E.flaps.map((w, i) => (
          <Flaps key={w} word={w} first={i * 3} />
        ))}
        <p>{ui.graduation}</p>
      </div>
      <div>
        <h2>{sections.education.name}</h2>
        <div className="ed">
          <b>{E.degree}</b>
          <span>
            {E.school}, {E.since}
          </span>
        </div>
        {E.honors.map((h) => (
          <div className="ed" key={h.name + h.date}>
            <b>{h.name}</b>
            <span>
              {h.detail}, {h.date}
            </span>
          </div>
        ))}
        {E.exams.map((x) => (
          <div className="ed" key={x.name}>
            <b>{x.name}</b>
            <span>{x.date}</span>
          </div>
        ))}
      </div>
      <div className="sheen" />
    </div>
  )
}

// ---------- Projects: floating screens ----------

// the light of each project's screens: [glow, accent]
const LIGHT = [
  ['rgba(66, 170, 178, .36)', '#6fd3d0'],
  ['rgba(132, 116, 230, .36)', '#b3a6ff'],
]

function ProjectScreens({ p }) {
  const [shot, setShot] = useState(0)
  const n = p.photos.length
  return (
    <div className="stack">
      <div className="screens">
        {p.photos.map((ph, i) => (
          <button key={ph.src} type="button" className="shot" tabIndex={-1} aria-hidden="true" onClick={() => setShot(i === shot ? (i + 1) % n : i)} style={{ '--o': (i - shot + n) % n, '--ar': ph.ratio, backgroundImage: `url(${ph.src})` }} />
        ))}
      </div>
      <div className="cap">
        <span aria-live="polite">{p.photos[shot].caption}</span>
        {n > 1 && (
          <div>
            {p.photos.map((ph, i) => (
              <button key={ph.src} type="button" aria-label={ph.caption} aria-pressed={i === shot} onClick={() => setShot(i)} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Projects() {
  const [at, setAt] = useState(0)
  const p = projects[at]
  const [glow, tone] = LIGHT[at % LIGHT.length]
  return (
    <div className="pj" style={{ '--glow': glow, '--tone': tone }}>
      <div className="pj-tabs">
        {projects.map((x, i) => (
          <button key={x.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="pj-body" key={p.name}>
        <ProjectScreens p={p} />
        <div className="pj-info">
          <h2>{p.name}</h2>
          <p className="ctx">{p.context}</p>
          <p className="sum">{p.summary}</p>
          <div className="facts">
            {p.facts.map(([b, t]) => (
              <div key={b}>
                <b>{b}</b>
                <span>{t}</span>
              </div>
            ))}
          </div>
          <p className="tech">{p.tech.join(' / ')}</p>
          <a className="pj-go" href={p.url} target="_blank" rel="noreferrer">
            {p.go} ▶
          </a>
        </div>
      </div>
      <details key={`${p.name}-more`}>
        <summary>{ui.whatIDid}</summary>
        <ul>
          {p.points.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </details>
    </div>
  )
}

const BODY = { about: AboutTicket, contact: ContactPhone, education: EducationBoard, projects: Projects, github: GithubCity, skills: Locker, certificates: Certificates }

// ---------- the overlay: object + the seven stops + close ----------

// from: where the object stands on screen, px from the centre
export default function SectionOverlay({ section, from, onClose, onOpen }) {
  const reduceMotion = useReducedMotion()
  const dialogRef = useRef(null)
  const scrollRef = useRef(null)
  const opener = useRef(null)
  const isOpen = section != null
  const Body = BODY[section]
  const step = (n) => SECTION_IDS[(SECTION_IDS.indexOf(section) + n + SECTION_IDS.length) % SECTION_IDS.length]

  // focus goes back to whatever opened the section
  useEffect(() => {
    if (!isOpen) return
    opener.current = document.activeElement
    return () => opener.current?.focus?.({ preventScroll: true })
  }, [isOpen])

  // a new object starts at its top, with focus inside (but the stops keep theirs)
  useEffect(() => {
    if (!isOpen) return
    scrollRef.current?.scrollTo(0, 0)
    if (!document.activeElement?.closest('.section-walk')) scrollRef.current?.focus({ preventScroll: true })
  }, [isOpen, section])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') onOpen(step(-1))
      else if (e.key === 'ArrowRight') onOpen(step(1))
      else if (e.key === 'Tab') {
        // Tab stays inside the open object
        const all = [...dialogRef.current.querySelectorAll('a[href], button:not([tabindex="-1"]), summary')]
        const at = all.indexOf(document.activeElement)
        if (e.shiftKey ? at <= 0 : at === all.length - 1) {
          e.preventDefault()
          all[e.shiftKey ? all.length - 1 : 0].focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // the object leans a little towards the mouse (.tilt, .shot and .sheen in sections.css)
  const lean = (e) => {
    if (e.pointerType === 'touch' || reduceMotion) return
    const s = scrollRef.current.style
    s.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3))
    s.setProperty('--py', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3))
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="overlay"
          ref={dialogRef}
          className="section-overlay"
          role="dialog"
          aria-label={sections[section].name}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onPointerMove={lean}
        >
          <div ref={scrollRef} className="section-scroll" tabIndex={-1} onClick={(e) => e.target === e.currentTarget && onClose()}>
            <motion.div
              key={section}
              className="section-object"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: from.x, y: from.y, scale: 0.2, rotate: -5 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
              transition={{ duration: reduceMotion ? 0.15 : 0.8, delay: reduceMotion ? 0 : 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <Body />
            </motion.div>
          </div>

          <button type="button" className="section-close" onClick={onClose} aria-label={ui.closeAriaLabel}>
            {ui.closeLabel}
          </button>
          {/* the seven stops, as a line map */}
          <nav className="section-walk" aria-label={ui.walkLabel}>
            {SECTION_IDS.map((id) => (
              <button key={id} type="button" aria-current={id === section ? 'page' : undefined} onClick={() => onOpen(id)}>
                {sections[id].name}
              </button>
            ))}
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
