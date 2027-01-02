import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import content from '../content.json'
import days from '../contributions.json'
import { createStage } from './stage.js'
import Plain from './Plain.jsx'

const { about, skills, certifications, contact, links, room } = content
// About comes late on purpose: first what he can do, then she breaks into his file
const PARTS = ['opening', 'skills', 'projects', 'certificates', 'github', 'about', 'contact']
// every project is its own stop; after contact she switches the screen off
const fileStop = (i) => (i ? `projects-${i}` : 'projects')
const STOPS = [...PARTS.flatMap((p) => (p === 'projects' ? room.projects.map((_, i) => fileStop(i)) : p)), 'leave']
const partOf = (stop) => (stop === 'leave' ? 'contact' : stop.startsWith('projects') ? 'projects' : stop)
const base = import.meta.env.BASE_URL
const dayText = ([date, n]) => `${room.dayOn} ${new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' })}`.replace('{s}', n === 1 ? '' : 's')
// the code that runs down her screen; the second half repeats the first, so it can go round
const HALF = Array.from({ length: 40 }, () => Array.from({ length: 20 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(' ')).join('\n')
const BITS = `${HALF}\n${HALF}\n`
const total = days.reduce((n, d) => n + d[1], 0)

export default function Page() {
  const canvas = useRef(null)
  const stage = useRef(null)
  const sections = useRef({})
  const skillAt = useRef(null)
  const here = useRef('opening')
  const turn = useRef(null)
  const [loaded, setLoaded] = useState(0)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [part, setPart] = useState('opening')
  const [line, setLine] = useState(null)
  const [skill, setSkill] = useState(null) // the screen you are looking at up close
  const [tried, setTried] = useState({}) // parts where something was clicked
  const [file, setFile] = useState(0) // the project that is open
  const [shot, setShot] = useState(0) // which of its pictures
  const [near, setNear] = useState(false) // in front of the TV, looking at the pictures
  const bar = useRef(null)
  const swipe = useRef(null)
  const [more, setMore] = useState(false) // small phones: the list of what was built instead of the summary
  const [stop, setStop] = useState('opening')
  const [day, setDay] = useState(null) // the commit square you point at
  const [open, setOpen] = useState(null)
  const [off, setOff] = useState(false)
  const [inside, setInside] = useState(false) // About: looking out of her screen
  const [pointing, setPointing] = useState(false)

  useEffect(() => {
    let gone = false
    history.scrollRestoration = 'manual'
    const insist = new URLSearchParams(location.search).has('room') // came back from the plain page on purpose
    createStage(canvas.current, { ...content, days }, {
      progress: (p) => !gone && setLoaded(p),
      say: (text) => setLine({ text, id: Math.random() }),
      part: () => { setLine(null); setInside(false) },
      inside: () => { setLine(null); setInside(true) },
      off: setOff,
      insist,
      slow: () => !gone && !insist && setFailed('slow'),
    }).then((s) => {
      if (gone) return s.dispose()
      stage.current = s
      setReady(true)
      s.replay()
    }).catch((e) => {
      console.warn(e)
      if (!gone) setFailed(e.slow ? 'slow' : 'none')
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
      let now = STOPS[0]
      let progress = 0
      let edge = 0
      for (const p of STOPS) {
        const el = sections.current[p]
        const top = el.offsetTop
        if (mid < top) break
        now = p
        progress = Math.min(1, (mid - top) / el.offsetHeight)
        const near = Math.min(p === STOPS[0] ? 1e9 : mid - top, p === 'contact' || p === 'leave' ? 1e9 : top + el.offsetHeight - mid)
        edge = Math.max(0, 1 - near / (h * 0.16))
      }
      if (skillAt.current !== null && Math.abs(scrollY - skillAt.current) > h * 0.06) { // scrolling on steps back from a screen
        skillAt.current = null
        setSkill(null)
      }
      stage.current.go(now === 'leave' ? now : partOf(now))
      stage.current.scroll(progress, now === 'leave' || partOf(now) === 'projects' ? 0 : edge)
      here.current = now
      setStop(now)
      setPart(partOf(now))
      if (partOf(now) === 'projects') setFile(Number(now.slice(9)) || 0)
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

  // Mouse wheel and keys: one push is one stop, and each stop stays long enough to see what she does.
  // The rest of the same push (a trackpad keeps rolling for a second) is ignored. Touch does this in room.css
  useEffect(() => {
    if (!ready) return
    let sum = 0
    let last = 0
    let size = 0
    let steady = 0
    let busy = 0
    let spent = false // this push already moved the page
    const step = (dir) => {
      const to = STOPS[STOPS.indexOf(here.current) + dir]
      if (!to) return
      busy = performance.now() + 1400
      jump(to)
    }
    const wheel = (e) => {
      if (e.ctrlKey || document.querySelector('dialog[open]')) return
      e.preventDefault()
      const now = performance.now()
      const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1)
      const fresh = now - last > 170
      last = now
      if (fresh) { sum = 0; steady = 0; spent = now < busy }
      // a rolling trackpad fades out; a hand that keeps scrolling doesn't
      steady = Math.abs(d) >= size * 0.98 && Math.abs(d) > 30 ? steady + 1 : 0
      const again = Math.abs(d) > size * 1.7 + 12
      size = Math.abs(d)
      if (now < busy) return
      if (spent && !again && steady < 4) return
      if (spent) { spent = false; sum = 0; steady = 0 }
      sum += d
      if (Math.abs(sum) < 30) return
      spent = true
      step(Math.sign(sum))
      sum = 0
    }
    const key = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
      const side = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (side && partOf(here.current) === 'projects') return turn.current(side)
      const dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key]
      if (!dir || (e.key === ' ' && e.target.closest?.('a,button'))) return
      e.preventDefault()
      if (performance.now() >= busy) step(dir)
    }
    addEventListener('wheel', wheel, { passive: false })
    addEventListener('keydown', key)
    return () => {
      removeEventListener('wheel', wheel)
      removeEventListener('keydown', key)
    }
  }, [ready])

  useEffect(() => { stage.current?.skill(skill) }, [skill, ready])
  useEffect(() => { stage.current?.day(day) }, [day, ready])
  // right in front of the TV: the stage fits it between the menu and the bar with the pictures
  useEffect(() => {
    const fit = () => stage.current?.tv(file, shot, near ? { top: document.querySelector('.top').offsetHeight + 6, bottom: innerHeight - bar.current.getBoundingClientRect().top + 10 } : null)
    fit()
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [file, shot, near, ready])
  useEffect(() => { if (part !== 'projects') setNear(false) }, [part])
  useEffect(() => {
    if (!near) return
    if (document.activeElement?.matches('.look')) bar.current.querySelector('.reel .after').focus({ preventScroll: true })
    const key = (e) => e.key === 'Escape' && setNear(false)
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [near])
  useEffect(() => { setShot(0); setMore(false); stage.current?.react() }, [file])
  turn.current = (side) => { // arrow keys: the pictures when the TV is close, otherwise the projects
    if (near) return show(shot + side)
    const i = file + side
    if (!room.projects[i]) return
    if (document.activeElement?.closest('.dial')) document.querySelectorAll('.dial button')[i].focus({ preventScroll: true })
    jump(fileStop(i))
  }
  const show = (i) => {
    const n = room.projects[file].shots.length
    setShot((i + n) % n)
  }
  const goNear = () => {
    setNear(true)
    setTried((t) => ({ ...t, projects: true }))
  }
  // a sideways swipe changes the picture; up and down still scrolls to the next project
  const down = (e) => { swipe.current = near && e.pointerType === 'touch' ? [e.clientX, e.clientY] : null }
  const up = (e) => {
    if (!swipe.current) return
    const [x, y] = swipe.current
    swipe.current = null
    const d = e.clientX - x
    if (Math.abs(d) > 40 && Math.abs(d) > Math.abs(e.clientY - y) * 1.5) show(shot - Math.sign(d))
  }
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
    s.hoverPaper(hit?.certificate ?? hit?.skill ?? null)
    look(hit?.day)
    setPointing(!!hit && hit.day === undefined)
  }
  const click = (e) => {
    if (e.target.closest('a,button,.panel,dialog')) return
    const hit = stage.current?.pick(...at(e))
    if (hit?.tv) near ? show(shot + 1) : goNear()
    else if (near) setNear(false)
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
  const read = (i) => {
    setOpen(i)
    setTried((t) => ({ ...t, certificates: true }))
  }
  const jump = useCallback((p) => { // p: a stop
    const el = sections.current[p]
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    scrollTo({ top: p === PARTS[0] ? 0 : el.offsetTop + Math.max(0, el.offsetHeight - innerHeight) / 2, behavior: calm ? 'auto' : 'smooth' })
  }, [])

  const after = STOPS[STOPS.indexOf(stop) + 1] ?? stop

  if (failed) return <Plain note={failed === 'slow' ? room.tooSlow : room.noWebgl} anyway={failed === 'slow'} />

  const section = (id, children) => (
    <section id={id} key={id} ref={(el) => { sections.current[id] = el }} className={`part ${id}${part === id ? ' on' : ''}`}>
      <div className="view">{children}</div>
    </section>
  )

  return (
    <div className={`site${ready ? ' ready' : ''}${pointing ? ' pointing' : ''}${off ? ' off' : ''}${stop === 'leave' ? ' leaving' : ''}${skill !== null ? ' close-up' : ''}${near ? ' near' : ''}${inside ? ' inside' : ''}`} onPointerMove={move} onPointerDown={down} onPointerUp={up} onClick={click}>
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
          <div ref={bar} className={`panel set${more ? ' more' : ''}`}>
            <div className="dial">{room.projects.map((p, i) => (
              <button key={p.name} type="button" aria-pressed={i === file} onClick={() => jump(fileStop(i))}><i />{p.name}</button>
            ))}</div>
            {/* they lie on top of each other, so the box and its buttons stay where they are */}
            <div className="files">{room.projects.map((p, i) => (
              <article key={p.name} className={i === file ? 'now' : ''} aria-label={p.name}>
                <h3>{p.name}</h3>
                <p className="what">{p.line}</p>
                <ul className="did">{p.did.map((t) => <li key={t}>{t}</li>)}</ul>
                <p className="tech">{p.tech.join(' / ')}</p>
                <div className="row">
                  {p.url && <a className="button" href={p.url} target="_blank" rel="noreferrer">{p.go}</a>}
                  {p.code && <a className={`button${p.url ? ' quiet' : ''}`} href={p.code} target="_blank" rel="noreferrer">{room.code}</a>}
                  <button type="button" className="button quiet flip" onClick={() => setMore(!more)}>{more ? room.back : room.did}</button>
                  <button type="button" className="button quiet look" onClick={goNear}>{room.pictures}</button>
                </div>
              </article>
            ))}</div>
            {near && <div className="reel">
              <button type="button" className="before" aria-label={room.before} onClick={() => show(shot - 1)}><i /></button>
              <p aria-live="polite"><b>{shot + 1}/{room.projects[file].shots.length}</b> {room.projects[file].shots[shot]?.[1]}</p>
              <button type="button" className="after" aria-label={room.after} onClick={() => show(shot + 1)}><i /></button>
              <button type="button" className="back" onClick={() => setNear(false)}>{room.stepBack}</button>
            </div>}
          </div>
        </>)}
        {room.projects.slice(1).map((p, i) => <section key={p.name} id={fileStop(i + 1)} ref={(el) => { sections.current[fileStop(i + 1)] = el }} className="part" aria-hidden="true" />)}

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

        {section('about', <>
          <div className="bits" aria-hidden="true"><pre>{BITS}</pre></div>
          <div className="glass decoded" key={inside ? 'open' : 'shut'}>
            <p className="ran" aria-hidden="true">{room.hack.open}</p>
            <h2>{room.hack.name.map((w, i) => <span key={w}><Decode line={i}>{w}</Decode> </span>)}</h2>
            <dl>
              <div><dt>{room.labels.degree}</dt><dd><Decode line={1}>{about.degree}, {about.year}</Decode></dd></div>
              <div><dt>{room.labels.school}</dt><dd><Decode line={2}>{about.school}</Decode></dd></div>
              <div><dt>{room.labels.location}</dt><dd><Decode line={3}>{about.location}</Decode></dd></div>
              <div><dt>{room.labels.graduation}</dt><dd><Decode line={4}>{about.graduation}</Decode></dd></div>
            </dl>
            <p className="ran end" aria-hidden="true">&gt; <span className="caret" /></p>
          </div>
        </>)}

        {section('contact', <div className="panel card">
          <h2>{room.contactTitle}</h2>
          <ul className="contacts">
            {contact.links.map((l) => <li key={l.label}><a href={l.href}><b>{l.label}</b><span>{l.text}</span></a></li>)}
            {links.resumeHref && <li><a href={links.resumeHref}><b>{links.resumeLabel}</b></a></li>}
          </ul>
        </div>)}
        <section id="leave" ref={(el) => { sections.current.leave = el }} className="part" aria-hidden="true" />
      </main>

      {line && !off && <Caption key={line.id} text={line.text} part={part} stage={stage.current} />}
      {ready && !off && !near && stop !== 'leave' && (
        <div className="cue">
          {room.cues[part] && !tried[part] && <p key={part} className="try">{matchMedia('(pointer: coarse)').matches ? room.cues[part].replace(/click|point at/, 'tap') : room.cues[part]}</p>}
          <button type="button" onClick={() => jump(after)}>
            <span>{part === 'contact' ? room.leave : `${room.next} ${part === 'projects' && partOf(after) === part ? room.projects[file + 1]?.name : room.nav[partOf(after)]}`}</span><i />
          </button>
        </div>
      )}
      {off && (
        <div className="offscreen">
          <h2>{about.name}</h2>
          <button type="button" className="button" onClick={() => { scrollTo({ top: 0, behavior: 'instant' }) }}>{room.on}</button>
        </div>
      )}
      {open !== null && <Certificate key={open} index={open} stage={stage.current} close={() => setOpen(null)} />}
    </div>
  )
}

// text that arrives as gibberish and turns into words while she breaks in. The real text is always there underneath, for
// screen readers and so nothing moves
function Decode({ children, line }) {
  const text = [children].flat().join('')
  const [n, setN] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(1e9)
    const t0 = performance.now()
    const id = setInterval(() => {
      const open = Math.floor((performance.now() - t0 - 250 - line * 130) / 20)
      setN(open > 0 ? open : -Math.random()) // a new value each time, so the gibberish keeps changing
      if (open >= text.length) clearInterval(id)
    }, 60)
    return () => clearInterval(id)
  }, [text, line])
  if (n >= text.length) return text
  const noise = [...text.slice(Math.max(0, Math.floor(n)))].map((c) => c === ' ' ? ' ' : '#%$01/<>x7=+?'[Math.floor(Math.random() * 13)]).join('')
  return <span className="code"><span className="real">{text}</span><span className="junk" aria-hidden="true">{text.slice(0, Math.max(0, Math.floor(n)))}<i>{noise}</i></span></span>
}

// what she says, next to her head wherever there is room for it
function Caption({ text, part, stage }) {
  const [n, setN] = useState(0)
  const [spot, setSpot] = useState(null)
  const ref = useRef(null)
  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current
      if (!el) return
      const [w, h] = [el.offsetWidth, el.offsetHeight]
      const head = stage.head()
      const taken = [...document.querySelectorAll('.part.on .view > *, .cue > *, .top a')].map((e) => {
        if (e.tagName !== 'H2') return e.getBoundingClientRect()
        const words = document.createRange() // a title's box is as wide as the page, its words are not
        words.selectNodeContents(e)
        return words.getBoundingClientRect()
      })
      const show = stage.keepClear()
      const fits = (list) => ([x, y]) => x >= 12 && y >= 8 && x + w <= innerWidth - 12 && y + h <= innerHeight - 12 &&
        list.every((r) => x > r.right + 8 || x + w < r.left - 8 || y > r.bottom + 4 || y + h < r.top - 4)
      const mid = Math.max(12, Math.min(innerWidth - w - 12, head.x - w / 2))
      const spots = [
        ['up', mid, head.top - h - 18], ['right', head.x + head.r + 24, head.y - h * 0.7], ['left', head.x - head.r - 24 - w, head.y - h * 0.7],
        ['right', head.x + head.r + 24, head.y + h * 0.6], ['left', head.x - head.r - 60 - w, head.y + head.r + h], ['left', head.x - head.r - 24 - w, head.y + h * 0.6],
      ]
      const pick = (list) => spots.find(([, ...at]) => fits(list)(at))
      const found = pick([...taken, ...show])
      if (found) return setSpot({ side: found[0], x: found[1], y: found[2], tail: Math.max(18, Math.min(w - 18, head.x - found[1])) })
      // no free place right beside her (phones): the spot that hides the least of her and the screens, as close to her as it gets
      const cover = (r, x, y, gap = 6) => Math.max(0, Math.min(x + w, r.right + gap) - Math.max(x, r.left - gap)) * Math.max(0, Math.min(y + h, r.bottom + gap) - Math.max(y, r.top - gap))
      const face = { left: head.x - head.r * 1.3, right: head.x + head.r * 1.3, top: head.top, bottom: head.y + head.r * 1.6 }
      const body = { left: head.x - head.r * 2, right: head.x + head.r * 2, top: face.bottom, bottom: head.y + head.r * 9 }
      let best = { cost: Infinity }
      const box = document.querySelector('.part.on .panel, .part.on .count')?.getBoundingClientRect()
      const floor = innerWidth < innerHeight * 0.85 && box?.top > innerHeight * 0.3 ? box.top - 6 : innerHeight - 12 // never under the text box
      for (let y = 8; y + h <= floor; y += 6) {
        for (let x = 12; x + w <= innerWidth - 12; x += 6) {
          const cost = taken.reduce((sum, r) => sum + cover(r, x, y, 0) * 50, 0) + show.reduce((sum, r) => sum + cover(r, x, y) * 4, 0) +
            cover(face, x, y) * 6 + cover(body, x, y) * 1.5 + Math.hypot(x + w / 2 - head.x, y + h / 2 - head.y) * 2
          if (cost < best.cost) best = { cost, x, y }
        }
      }
      const over = best.y + h < head.top + 4 && head.x > best.x + 14 && head.x < best.x + w - 14
      setSpot({ side: over ? 'up' : 'low', x: best.x, y: best.y, tail: head.x - best.x })
    }
    place()
    const again = setTimeout(place, 420) // she has finished turning by then
    addEventListener('resize', place)
    return () => {
      clearTimeout(again)
      removeEventListener('resize', place)
    }
  }, [part])
  useEffect(() => {
    if (n >= text.length) return
    const pause = /[.?!]/.test(text[n - 1] ?? '') && /\s/.test(text[n]) ? 200 : 22
    const id = setTimeout(() => setN(n + 1), pause)
    return () => clearTimeout(id)
  }, [n, text])
  return (
    <p ref={ref} className={`says ${spot?.side ?? ''}`} aria-label={text} style={spot && { left: spot.x, top: spot.y, '--tail': `${spot.tail}px` }}>
      <span aria-hidden="true">{text.slice(0, n)}</span><i aria-hidden="true">{text.slice(n)}</i>
    </p>
  )
}

// comes off the wall, turns to face you, and goes back to its place when you close it
function Sheet({ index, stage, close, label, children }) {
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
    from.current = stage.take(index, true)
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
      stage.take(index, false)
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
    <dialog ref={ref} className="paper" onClose={close} onCancel={(e) => { e.preventDefault(); leave() }}
      onClick={(e) => e.target === ref.current && leave()} aria-label={label}>
      <div>{children(leave)}</div>
    </dialog>
  )
}

function Certificate({ index, ...rest }) {
  const item = certifications[index]
  const src = item.photo ?? item.logo
  return (
    <Sheet index={index} label={item.name} {...rest}>{(leave) => <>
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
