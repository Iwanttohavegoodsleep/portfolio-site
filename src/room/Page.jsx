import { useCallback, useEffect, useRef, useState } from 'react'
import content from '../content.json'
import days from '../contributions.json'
import { createStage } from './stage.js'
import Plain from './Plain.jsx'

const { about, education, skills, certifications, contact, links, room } = content
// About comes late on purpose: she has to seem cold first, so being caught with the photo is a surprise
const PARTS = ['opening', 'skills', 'projects', 'certificates', 'github', 'about', 'contact']
const base = import.meta.env.BASE_URL
const dayText = ([date, n]) => `${room.dayOn} ${new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' })}`.replace('{s}', n === 1 ? '' : 's')
const total = days.reduce((n, d) => n + d[1], 0)

export default function Page() {
  const canvas = useRef(null)
  const stage = useRef(null)
  const sections = useRef({})
  const skillAt = useRef(null)
  const [loaded, setLoaded] = useState(0)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [part, setPart] = useState('opening')
  const [line, setLine] = useState(null)
  const [skill, setSkill] = useState(null) // the screen you are looking at up close
  const [tried, setTried] = useState({}) // parts where something was clicked
  const cue = useRef(null)
  const [day, setDay] = useState(null) // the commit square you point at
  const [open, setOpen] = useState(null)
  const [off, setOff] = useState(false)
  const [pointing, setPointing] = useState(false)

  useEffect(() => {
    let gone = false
    history.scrollRestoration = 'manual'
    createStage(canvas.current, { ...content, days }, {
      progress: (p) => !gone && setLoaded(p),
      say: (text) => setLine({ text, id: Math.random() }),
      part: () => setLine(null),
    }).then((s) => {
      if (gone) return s.dispose()
      stage.current = s
      setReady(true)
      s.replay()
    }).catch((e) => {
      console.warn(e)
      if (!gone) setFailed(true)
    })
    return () => {
      gone = true
      stage.current?.dispose()
    }
  }, [])

  // scroll position -> which part, how far into it, how close to the next cut
  useEffect(() => {
    if (!ready) return
    let raf = 0
    const read = () => {
      raf = 0
      const h = innerHeight
      const mid = scrollY + h / 2
      let now = PARTS[0]
      let progress = 0
      let edge = 0
      for (const p of PARTS) {
        const el = sections.current[p]
        const top = el.offsetTop
        if (mid < top) break
        now = p
        progress = Math.min(1, (mid - top) / el.offsetHeight)
        const near = Math.min(p === PARTS[0] ? 1e9 : mid - top, p === PARTS.at(-1) ? 1e9 : top + el.offsetHeight - mid)
        edge = Math.max(0, 1 - near / (h * 0.16))
      }
      const end = document.documentElement.scrollHeight - h
      // never before the last stop: with the address bar hidden the end is closer than it looks
      const leave = Math.max(end - h * 0.7, sections.current.contact.offsetTop)
      const down = Math.min(1, Math.max(0, (scrollY - leave) / (end - leave)))
      // how close the next stop is
      cue.current?.style.setProperty('--next', now === 'opening' ? Math.min(1, scrollY / (sections.current.opening.offsetHeight - h / 2)) : progress)
      if (skillAt.current !== null && Math.abs(scrollY - skillAt.current) > h * 0.06) { // scrolling on steps back from a screen
        skillAt.current = null
        setSkill(null)
      }
      stage.current.go(now)
      stage.current.scroll(progress, edge, down)
      setPart(now)
      setOff(down > 0.97)
    }
    const ask = () => { raf ||= requestAnimationFrame(read) }
    read()
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', ask)
    return () => {
      removeEventListener('scroll', ask)
      removeEventListener('resize', ask)
      cancelAnimationFrame(raf)
    }
  }, [ready])

  useEffect(() => { stage.current?.skill(skill) }, [skill, ready])
  useEffect(() => { stage.current?.day(day) }, [day, ready])
  useEffect(() => { if (part !== 'github') setDay(null) }, [part])
  const look = (i) => {
    setDay(i ?? null)
    if (i !== undefined) setTried((t) => (t.github ? t : { ...t, github: true }))
  }
  useEffect(() => { // so a certificate opens without waiting for its picture
    if (part === 'certificates') certifications.forEach((c) => { if (c.photo ?? c.logo) new Image().src = base + (c.photo ?? c.logo) })
  }, [part])

  // the room itself can be clicked too
  // (the canvas is taller than the window while a phone shows its address bar)
  const at = (e) => [(e.clientX / canvas.current.clientWidth) * 2 - 1, 1 - (e.clientY / canvas.current.clientHeight) * 2]
  const move = (e) => {
    const s = stage.current
    if (!s) return
    s.point(...at(e))
    if (e.pointerType !== 'mouse') return
    const hit = e.target.closest('a,button,.panel') ? null : s.pick(...at(e))
    s.hoverPaper(hit?.project ?? hit?.certificate ?? hit?.skill ?? null)
    look(hit?.day)
    setPointing(!!hit && hit.day === undefined)
  }
  const click = (e) => {
    if (e.target.closest('a,button,.panel,dialog')) return
    const hit = stage.current?.pick(...at(e))
    if (hit?.project !== undefined) read(hit.project, 'projects')
    else if (hit?.certificate !== undefined) read(hit.certificate)
    else if (hit?.skill !== undefined) toSkill(hit.skill)
    else if (skill !== null) toSkill(skill)
    else if (part === 'github') look(hit?.day)
  }
  const toSkill = (i) => { // look at one screen up close; again to step back
    const next = i === skill ? null : i
    skillAt.current = next === null ? null : scrollY
    setSkill(next)
    setTried((t) => ({ ...t, skills: true }))
  }
  const read = (i, kind = 'certificates') => {
    setOpen({ kind, i })
    setTried((t) => ({ ...t, [kind]: true }))
  }
  const jump = useCallback((p) => {
    const el = sections.current[p]
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    scrollTo({ top: p === PARTS[0] ? 0 : el.offsetTop + Math.max(0, el.offsetHeight - innerHeight) / 2, behavior: calm ? 'auto' : 'smooth' })
  }, [])

  if (failed) return <Plain note={room.noWebgl} />

  const section = (id, children) => (
    <section id={id} key={id} ref={(el) => { sections.current[id] = el }} className={`part ${id}${part === id ? ' on' : ''}`}>
      <div className="view">{children}</div>
    </section>
  )

  return (
    <div className={`site${ready ? ' ready' : ''}${pointing ? ' pointing' : ''}${off ? ' off' : ''}${skill !== null ? ' close-up' : ''}`} onPointerMove={move} onClick={click}>
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      {!ready && (
        <div className="boot" role="status">
          <p>&gt; {room.loading}<span className="caret" /></p>
          <div className="bar"><i style={{ transform: `scaleX(${Math.max(0.03, loaded)})` }} /></div>
        </div>
      )}
      <header className="top">
        <nav aria-label="Parts of this page">
          {PARTS.map((p) => (
            <a key={p} href={`#${p}`} aria-current={part === p ? 'true' : undefined}
              onClick={(e) => { e.preventDefault(); jump(p) }}><span>{room.short[p] ? <><i className="long">{room.nav[p]}</i><i className="brief" aria-hidden="true">{room.short[p]}</i></> : room.nav[p]}</span></a>
          ))}
        </nav>
        <a className="plain-link" href="?plain">{room.plain}</a>
      </header>

      <main>
        {section('opening', <>
          <h1 className="name">{room.hero.map((w) => <span key={w} data-text={w}>{w}</span>)}</h1>
          <p className="intro">{about.say}</p>
        </>)}

        {section('skills', <>
          <h2 className="title">{room.nav.skills}</h2>
          <ol className="groups" aria-label={room.skillsHint}>
            {skills.map((s, i) => (
              <li key={s.group} className={i === skill ? 'now' : ''}>
                <button type="button" aria-pressed={i === skill} onClick={() => toSkill(i)}
                  onPointerEnter={() => stage.current?.hoverPaper(i)} onPointerLeave={() => stage.current?.hoverPaper(null)}>{s.short ?? s.group}</button>
                <ul>{s.items.map((t) => <li key={t}>{t}</li>)}</ul>
              </li>
            ))}
          </ol>
        </>)}

        {section('projects', <>
          <h2 className="title">{room.nav.projects}</h2>
          <div className="panel list-panel">
            <ol>{room.projects.map((p, i) => (
              <li key={p.name}><button type="button" onClick={() => read(i, 'projects')}
                onPointerEnter={() => stage.current?.hoverPaper(i)} onPointerLeave={() => stage.current?.hoverPaper(null)}
                onFocus={() => stage.current?.hoverPaper(i)} onBlur={() => stage.current?.hoverPaper(null)}>
                <span>{p.name}</span><small>{p.line}</small></button></li>
            ))}</ol>
          </div>
        </>)}

        {section('certificates', <>
          <h2 className="title">{room.nav.certificates}</h2>
          <div className="panel list-panel">
            <ol>{certifications.map((c, i) => (
              <li key={c.name}><button type="button" onClick={() => read(i)}
                onPointerEnter={() => stage.current?.hoverPaper(i)} onPointerLeave={() => stage.current?.hoverPaper(null)}
                onFocus={() => stage.current?.hoverPaper(i)} onBlur={() => stage.current?.hoverPaper(null)}>
                <span>{c.name}</span><small>{c.issuer}</small></button></li>
            ))}</ol>
          </div>
        </>)}

        {section('github', <>
          <h2 className="title">{room.nav.github}</h2>
          <p className="count"><b>{day === null ? total.toLocaleString('en') : days[day][1]}</b> {day === null ? room.githubTotal : dayText(days[day])}</p>
          <a className="button" href={contact.links.find((l) => l.label === 'GitHub').href}>{room.githubLink}</a>
        </>)}

        {section('about', <div className="panel card">
          <p className="tag">{room.idCard}</p>
          <h2>{about.name}</h2>
          <dl>
            <div><dt>{room.labels.degree}</dt><dd>{about.degree}, {about.year}</dd></div>
            <div><dt>{room.labels.school}</dt><dd>{about.school}</dd></div>
            <div><dt>{room.labels.location}</dt><dd>{about.location}</dd></div>
            <div><dt>{room.labels.graduation}</dt><dd>{about.graduation}</dd></div>
            <div><dt>{room.labels.awards}</dt><dd>
              {education.exams.map((h) => <span key={h.name}>{h.name}, {h.date}</span>)}
              {education.honors.map((h) => <span key={h.name}>{h.name}, {h.detail}, {h.date}</span>)}
            </dd></div>
          </dl>
        </div>)}

        {section('contact', <div className="panel card">
          <h2>{room.contactTitle}</h2>
          <ul className="contacts">
            {contact.links.map((l) => <li key={l.label}><a href={l.href}><b>{l.label}</b><span>{l.text}</span></a></li>)}
            {links.resumeHref && <li><a href={links.resumeHref}><b>{links.resumeLabel}</b></a></li>}
          </ul>
        </div>)}
        <div className="after" />
      </main>

      {line && !off && <Caption key={line.id} text={line.text} part={part} />}
      {ready && !off && (
        <div className="cue" ref={cue}>
          {room.cues[part] && !tried[part] && <p key={part} className="try">{matchMedia('(pointer: coarse)').matches ? room.cues[part].replace(/click|point at/, 'tap') : room.cues[part]}</p>}
          <button type="button" onClick={() => (part === 'contact' ? scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }) : jump(PARTS[PARTS.indexOf(part) + 1]))}>
            <span>{part === 'contact' ? room.leave : `${room.next} ${room.nav[PARTS[PARTS.indexOf(part) + 1]]}`}</span><i />
          </button>
        </div>
      )}
      {off && (
        <div className="offscreen">
          <p>{room.off}</p>
          <button type="button" className="button" onClick={() => { scrollTo(0, 0); stage.current?.replay() }}>{room.on}</button>
        </div>
      )}
      {open?.kind === 'certificates' && <Certificate key={open.i} index={open.i} stage={stage.current} close={() => setOpen(null)} />}
      {open?.kind === 'projects' && <Project key={open.i} index={open.i} stage={stage.current} close={() => setOpen(null)} />}
    </div>
  )
}

function Caption({ text, part }) {
  const [n, setN] = useState(0)
  const ref = useRef(null)
  useEffect(() => { // on phones she speaks right above the text box
    const below = document.querySelector('.part.on .panel, .part.on .count, .part.on .groups')
    if (below) ref.current.style.setProperty('--above', `${Math.max(0, innerHeight - below.getBoundingClientRect().top)}px`)
  }, [part])
  useEffect(() => {
    if (n >= text.length) return
    const pause = /[.?!]/.test(text[n - 1] ?? '') && text[n] === ' ' ? 260 : 34
    const id = setTimeout(() => setN(n + 1), pause)
    return () => clearTimeout(id)
  }, [n, text])
  return <p ref={ref} className={`says ${part}`} aria-label={text}><span aria-hidden="true">{text.slice(0, n)}</span></p>
}

// comes off the wall, turns to face you, and goes back to its place when you close it
function Sheet({ kind, index, stage, close, label, children }) {
  const ref = useRef(null)
  const from = useRef(null)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const wall = () => {
    const box = ref.current.getBoundingClientRect()
    const w = from.current
    return `translate(${w.x - box.left - box.width / 2}px, ${w.y - box.top - box.height / 2}px) rotate(${-w.turn}rad) scale(${w.width / box.width})`
  }
  useEffect(() => {
    const d = ref.current
    from.current = stage.take(kind, index, true)
    stage.pause(true)
    d.showModal()
    if (!calm) {
      d.animate([
        { transform: wall(), easing: 'cubic-bezier(.3,0,.2,1)' },
        { transform: 'translateY(-10px) rotate(-1.2deg) scale(1.015)', offset: 0.72, easing: 'ease-out' },
        { transform: 'none' },
      ], { duration: 520 })
    }
    return () => {
      stage.take(kind, index, false)
      stage.pause(false)
    }
  }, [])
  const leave = async () => {
    const d = ref.current
    if (d.dataset.leaving) return
    d.dataset.leaving = 'yes'
    if (!calm) await d.animate([{ transform: 'none' }, { transform: wall() }], { duration: 300, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished
    d.close()
  }
  return (
    <dialog ref={ref} className={`paper ${kind}`} onClose={close} onCancel={(e) => { e.preventDefault(); leave() }}
      onClick={(e) => e.target === ref.current && leave()} aria-label={label}>
      <div>{children(leave)}</div>
    </dialog>
  )
}

function Certificate({ index, ...rest }) {
  const item = certifications[index]
  const src = item.photo ?? item.logo
  return (
    <Sheet kind="papers" index={index} label={item.name} {...rest}>{(leave) => <>
      {src ? <img className={item.photo ? '' : 'logo'} src={base + src} alt={`${item.name}, ${item.issuer}`} /> : <Seal />}
      <h3>{item.name}</h3>
      <p>{room.issued} {item.issuer}, {item.date}</p>
      <div className="row">
        {item.url && <a className="button" href={item.url} target="_blank" rel="noreferrer">{room.open} {item.at}</a>}
        <button type="button" className="button quiet" onClick={leave}>{room.close}</button>
      </div>
    </>}</Sheet>
  )
}

function Project({ index, ...rest }) {
  const item = room.projects[index]
  const [shot, setShot] = useState(0)
  return (
    <Sheet kind="games" index={index} label={item.name} {...rest}>{(leave) => <>
      <img src={base + item.shots[shot][0]} alt={item.shots[shot][1]} />
      <div className="shots">{item.shots.map(([src, alt], i) => (
        <button key={src} type="button" aria-label={alt} aria-pressed={i === shot} onClick={() => setShot(i)}><img src={base + src} alt="" /></button>
      ))}</div>
      <h3>{item.name}</h3>
      <p><b>{item.line}</b></p>
      <ul>{item.did.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="made">{item.tech.join(', ')}</p>
      <div className="row">
        {item.url && <a className="button" href={item.url} target="_blank" rel="noreferrer">{item.go}</a>}
        {item.code && <a className={`button${item.url ? ' quiet' : ''}`} href={item.code} target="_blank" rel="noreferrer">{room.code}</a>}
        <button type="button" className="button quiet" onClick={leave}>{room.close}</button>
      </div>
    </>}</Sheet>
  )
}

// for a certificate without a picture: a ribbon seal
function Seal() {
  const edge = Array.from({ length: 32 }, (_, i) => {
    const r = i % 2 ? 41 : 47
    const a = (i / 32) * Math.PI * 2
    return `${(60 + Math.sin(a) * r).toFixed(1)},${(52 - Math.cos(a) * r).toFixed(1)}`
  }).join(' ')
  return (
    <svg className="seal" viewBox="0 0 120 140" aria-hidden="true">
      <path d="M38 80 26 136l19-9 11 13 8-52z M82 80l12 56-19-9-11 13-8-52z" fill="#7a48d8" />
      <polygon points={edge} fill="#5b3aa6" />
      <circle cx="60" cy="52" r="33" fill="none" stroke="#e6def4" strokeWidth="2.5" />
      <path d="M44 53l11 11 21-24" fill="none" stroke="#fff" strokeWidth="8" />
    </svg>
  )
}
