import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, AnimatePresence } from 'motion/react'
import content from '../content.json'
import { COMMIT_DAYS } from './scene/signs.jsx'

const { ui, sections, about, education, projects, skills, certifications, contact } = content
// left to right, as the objects stand on the platform
export const SECTION_IDS = ['about', 'contact', 'education', 'projects', 'github', 'skills', 'certificates']

// ---------- shared bits ----------

function Lead({ id }) {
  return <p className="obj-lead">{sections[id].lead}</p>
}

function Row({ k, children, sub }) {
  return (
    <div className="obj-row">
      <span className="obj-row-k">{k}</span>
      <span className="obj-row-v">
        <b>{children}</b>
        {sub && <small>{sub}</small>}
      </span>
    </div>
  )
}

function Go({ href, children }) {
  return (
    <a className="obj-go" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

function CommitGraph() {
  const cells = []
  for (let d = 0; d < 7; d++) {
    for (let w = 0; w < 53; w++) {
      const level = COMMIT_DAYS.get(`${w},${d}`) ?? 0
      cells.push(<i key={`${w}-${d}`} className={`cg-l${level}`} />)
    }
  }
  return (
    <div className="commit-graph" role="img" aria-label={ui.commitGraphLabel}>
      {cells}
    </div>
  )
}

// ---------- the seven objects ----------

function AboutTicket() {
  return (
    <div className="obj-ticket">
      <div className="obj-ticket-main">
        <p className="obj-ticket-tag">{ui.stationLabel}</p>
        <p>{ui.belongsTo}</p>
        <h2>{about.name}</h2>
        <p>
          {about.degree}, {about.year}
          <br />
          {about.school}
        </p>
      </div>
      <div className="obj-ticket-stub">
        <b>{ui.from}</b>
        <br />
        {about.location}
        <br />
        <br />
        <b>{ui.arriving}</b>
        <br />
        {ui.arrivingDate}
      </div>
    </div>
  )
}

function ContactCard() {
  return (
    <div className="obj-dial">
      <h2>{sections.contact.name}</h2>
      <Lead id="contact" />
      {contact.links.map((l) => (
        <a key={l.label} href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
          <b>{l.label}</b>
          <span>{l.text}</span>
        </a>
      ))}
    </div>
  )
}

function EducationBoard() {
  const E = education
  return (
    <div className="obj-board">
      <h2>{sections.education.name}</h2>
      <Lead id="education" />
      <div className="obj-rows">
        <Row k={E.dates} sub={`${E.school}, ${E.campus}`}>
          {E.degree}
        </Row>
        {E.honors.map((h, i) => (
          <Row key={i} k={h.date} sub={h.detail}>
            {h.name}
          </Row>
        ))}
        {E.exams.map((x, i) => (
          <Row key={i} k={x.date}>
            {x.name}
          </Row>
        ))}
      </div>
    </div>
  )
}

function ProjectArticle({ p }) {
  return (
    <article className="obj-proj">
      <h3>{p.name}</h3>
      <span className="obj-sub">
        {p.context}
        {p.date ? `, ${p.date}` : ''}
      </span>
      <p className="obj-tech">{p.tech.join(', ')}</p>
      <ul>
        {p.points.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
      {p.url && <Go href={p.url}>{p.url.replace('https://', '')}</Go>}
    </article>
  )
}

// cover for a project without photos
function DrawnCover() {
  return (
    <svg viewBox="0 0 390 170" className="obj-poster-art" aria-hidden="true">
      <rect width="390" height="170" fill="#D9C79D" />
      <path d="M0 146h390v24H0z" fill="#141A2E" />
      <g stroke="#141A2E" strokeWidth="3">
        <path d="M50 46h30v100H50z" fill="#2B4A78" />
        <path d="M84 34h24v112H84z" fill="#EFE3C8" />
        <path d="M112 56h34v90h-34z" fill="#C79A3E" />
        <path d="M150 40h26v106h-26z" fill="#4A5D8C" />
        <path d="M206 52l28-8 26 94-28 8z" fill="#EFE3C8" />
        <path d="M280 44h30v102h-30z" fill="#141A2E" />
        <path d="M314 60h26v86h-26z" fill="#2B4A78" />
      </g>
    </svg>
  )
}

function ProjectsWall({ onOpenProject }) {
  return (
    <div className="obj-posters">
      {projects.map((p, i) => (
        <button key={p.name} className={`obj-poster obj-p${i}`} onClick={() => onOpenProject(i)}>
          {p.photos.length > 0 ? (
            <span className="obj-poster-pic" style={{ backgroundImage: `url(${p.photos[0].src})` }} />
          ) : (
            <DrawnCover />
          )}
          <h2>{p.name}</h2>
          <p>{p.context}</p>
          <p>{p.tech.join(', ')}</p>
          <span className="obj-poster-open">{p.photos.length > 0 ? ui.seePhotos : ui.seeDetails} ▶</span>
        </button>
      ))}
    </div>
  )
}

function ProjectSheet({ projectIndex, onBack }) {
  const p = projects[projectIndex]
  const [photo, setPhoto] = useState(0)
  const hasPhotos = p.photos.length > 0

  return (
    <div className={`obj-sheet-big obj-p${projectIndex}`}>
      <div className="obj-sheet-look">
        <figure>
          {hasPhotos ? (
            <>
              <img src={p.photos[photo].src} alt={p.photos[photo].caption} />
              <figcaption>{p.photos[photo].caption}</figcaption>
            </>
          ) : (
            <DrawnCover />
          )}
        </figure>
        {hasPhotos && (
          <div className="obj-thumbs">
            {p.photos.map((ph, n) => (
              <button
                key={ph.src}
                aria-pressed={n === photo}
                aria-label={ph.caption}
                onClick={() => setPhoto(n)}
              >
                <img src={ph.src} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="obj-sheet-read">
        <button className="obj-back" onClick={onBack}>
          {ui.backToPosters}
        </button>
        <ProjectArticle p={p} />
      </div>
    </div>
  )
}

function GithubBoard() {
  return (
    <div className="obj-board obj-board-wide">
      <h2>{ui.departures}</h2>
      <Lead id="github" />
      <CommitGraph />
      <Go href={contact.links.find((l) => l.label === 'GitHub').href}>{ui.openGithub}</Go>
    </div>
  )
}

function SleepingCat() {
  return (
    <svg className="obj-lk-cat" viewBox="0 0 180 90" role="img" aria-label={ui.catLabel}>
      <g stroke="#0A0C14" strokeWidth="4">
        <path d="M22 74c-8-34 28-52 66-48 40 3 66 20 62 48z" fill="#D98E4A" />
        <path d="M96 28c18 0 36 5 45 16l-24 10z" fill="#3a2c2c" stroke="none" />
        <path d="M20 72c-10-24 2-42 22-42l4-10 10 9c14 2 20 14 16 28-4 16-40 24-52 15z" fill="#EFE3C8" />
      </g>
      <path d="M31 53q5 5 10 0M50 51q5 5 10 0" fill="none" stroke="#0A0C14" strokeWidth="3" />
      <path d="M150 72c14 6 4 14-30 12H50" fill="none" stroke="#0A0C14" strokeWidth="13" strokeLinecap="round" />
      <path d="M150 72c14 6 4 14-30 12H50" fill="none" stroke="#D98E4A" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

const TILT = [-3, 2, -1.5, 3, -2.5, 1.5] // degrees, so the stickers look stuck on by hand

// Every door opens with a click, and closes with another. The last locker has no skills in it.
function SkillsLockers() {
  const doors = [...skills.map((s) => s.group), ui.mysteryDoor]
  const [open, setOpen] = useState(() => doors.map(() => false))
  const all = open.every(Boolean)
  const toggle = (i) => setOpen((o) => o.map((v, n) => (n === i ? !v : v)))
  return (
    <div className="obj-lockers">
      <div className="obj-lockers-top">
        <p>{sections.skills.lead}</p>
        <button type="button" onClick={() => setOpen(doors.map(() => !all))}>
          {all ? ui.closeAll : ui.openAll}
        </button>
      </div>
      <div className="obj-lockers-wall">
        {doors.map((name, i) => (
          <section key={name} className={open[i] ? 'obj-lk open' : 'obj-lk'} onClick={() => toggle(i)}>
            {/* the door comes first, so Tab and screen readers meet it before what's inside;
                its click reaches the locker around it */}
            <button type="button" className="obj-lk-door" aria-expanded={open[i]} aria-label={name === ui.mysteryDoor ? ui.mysteryLabel : name}>
              <b>{name}</b>
            </button>
            <div className="obj-lk-in">
              {skills[i] ? (
                <>
                  <h3>{name}</h3>
                  <ul>
                    {skills[i].items.map((s, j) => (
                      <li key={s} style={{ '--j': j, '--r': `${TILT[(i + j) % TILT.length]}deg` }}>
                        {s}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <SleepingCat />
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function Stamp({ c, i }) {
  const col = ['#2B4A78', '#3D5A4A', '#7a5a1c'][i % 3]
  const ab = { NASA: '宇宙', DataCamp: '学習', Anthropic: '対話', 'Cisco Networking Academy': '通信' }[c.issuer] || '認定'
  const rot = [-8, 5, -3, 9, -6, 4, -10][i % 7]
  return (
    <svg
      viewBox="0 0 120 120"
      style={{ '--r': `${rot}deg` }}
      className="obj-stamp-svg"
      fill="none"
      stroke={col}
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="55" strokeWidth="4" />
      <circle cx="60" cy="60" r="47" strokeWidth="1.5" />
      <path d="M15 76h90" strokeWidth="1.5" />
      <text x="60" y="64" textAnchor="middle" fontFamily="Shippori Mincho" fontWeight="800" fontSize="32" fill={col} stroke="none">
        {ab}
      </text>
      <text x="60" y="92" textAnchor="middle" fontFamily="Zen Kaku Gothic New" fontWeight="700" fontSize="12" fill={col} stroke="none">
        {c.date}
      </text>
    </svg>
  )
}

function CertificatesCard() {
  return (
    <div className="obj-stamps">
      <h2>{sections.certificates.name}</h2>
      <Lead id="certificates" />
      <ul>
        {certifications.map((c, i) => (
          <li key={c.name} style={{ '--i': i }}>
            <Stamp c={c} i={i} />
            <b>{c.name}</b>
            <small>{c.issuer}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- main section renderer ----------

function SectionBody({ id, project, onProject }) {
  if (id === 'projects') {
    return project != null ? <ProjectSheet projectIndex={project} onBack={() => onProject(null)} /> : <ProjectsWall onOpenProject={onProject} />
  }
  const Body = { about: AboutTicket, contact: ContactCard, education: EducationBoard, github: GithubBoard, skills: SkillsLockers, certificates: CertificatesCard }[id]
  return <Body />
}

// ---------- the overlay: object + bottom bar + close ----------

// from: where the object stands on screen, px from the centre
export default function SectionOverlay({ section, from, onClose, onOpen }) {
  const reduceMotion = useReducedMotion()
  const [project, setProject] = useState(null)
  const dialogRef = useRef(null)
  const scrollRef = useRef(null)
  const opener = useRef(null)
  const isOpen = section != null
  const sheet = section === 'projects' ? project : null

  const i = SECTION_IDS.indexOf(section)
  const prev = SECTION_IDS[(i + SECTION_IDS.length - 1) % SECTION_IDS.length]
  const next = SECTION_IDS[(i + 1) % SECTION_IDS.length]

  // focus goes back to whatever opened the section
  useEffect(() => {
    if (!isOpen) return
    opener.current = document.activeElement
    return () => {
      setProject(null)
      opener.current?.focus?.({ preventScroll: true })
    }
  }, [isOpen])

  // a new object starts at its top, with focus inside (but ◀ ▶ keep theirs)
  useEffect(() => {
    if (!isOpen) return
    scrollRef.current?.scrollTo(0, 0)
    if (!document.activeElement?.closest('.section-walk')) scrollRef.current?.focus({ preventScroll: true })
  }, [isOpen, section, sheet])

  const walk = (id) => {
    setProject(null)
    onOpen(id)
  }

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (sheet != null) setProject(null)
        else onClose()
      } else if (e.key === 'ArrowLeft') walk(prev)
      else if (e.key === 'ArrowRight') walk(next)
      else if (e.key === 'Tab') {
        // Tab stays inside the open object
        const all = [...dialogRef.current.querySelectorAll('a[href], button')]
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

  const start = reduceMotion
    ? { opacity: 0 }
    : sheet != null
      ? { opacity: 0, y: 24 }
      : { opacity: 0, x: from.x, y: from.y, scale: 0.2, rotate: -5 }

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
        >
          <div
            ref={scrollRef}
            className="section-scroll"
            tabIndex={-1}
            onClick={(e) => {
              if (e.target === e.currentTarget || e.target.classList.contains('obj-posters')) onClose()
            }}
          >
            <motion.div
              key={`${section}-${sheet}`}
              className="section-object"
              initial={start}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
              transition={{ duration: reduceMotion ? 0.15 : sheet != null ? 0.35 : 0.8, delay: reduceMotion || sheet != null ? 0 : 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <SectionBody id={section} project={sheet} onProject={setProject} />
            </motion.div>
          </div>

          <button type="button" className="section-close" onClick={onClose} aria-label={ui.closeAriaLabel}>
            {ui.closeLabel}
          </button>
          <nav className="section-walk" aria-label={ui.walkLabel}>
            <button type="button" onClick={() => walk(prev)}>
              ◀ {sections[prev].name}
            </button>
            <b>{sections[section].name}</b>
            <button type="button" onClick={() => walk(next)}>
              {sections[next].name} ▶
            </button>
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
