// Everything on one simple page: no 3D, quick to read and print.
import content from '../content.json'

export default function Plain({ note, anyway }) {
  const { about, education, skills, certifications, contact, links, room } = content
  return (
    <main className="plain">
      {note && <p className="plain-note">{note}{anyway && <> <a href="?room">{room.anyway}</a></>}</p>}
      <header>
        <h1>{about.name}</h1>
        <p>{about.degree}, {about.year}. {about.school}, {about.location}.</p>
        <p>{about.say}</p>
        <ul className="plain-links">
          {contact.links.map((l) => <li key={l.label}><a href={l.href}>{l.label}: {l.text}</a></li>)}
          {links.resumeHref && <li><a href={links.resumeHref}>{links.resumeLabel}</a></li>}
        </ul>
      </header>
      <section>
        <h2>Education</h2>
        <h3>{education.degree}</h3>
        <p>{education.school}, {education.since}. {room.labels.graduation} {about.graduation}.</p>
        <ul>{[...education.exams, ...education.honors].map((h) => (
          <li key={h.name}>{h.name}{h.detail ? `, ${h.detail}` : ''} ({h.date})</li>))}</ul>
      </section>
      <section>
        <h2>{room.nav.projects}</h2>
        {room.projects.map((p) => (
          <div key={p.name}>
            <h3>{p.name}</h3>
            <p>{p.line} {p.tech.join(', ')}.</p>
            <ul>{p.did.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="plain-go">{p.url && <a href={p.url}>{p.go}</a>} {p.code && <a href={p.code}>{room.code}</a>}</p>
          </div>
        ))}
      </section>
      <section>
        <h2>{room.nav.skills}</h2>
        <dl>{skills.map((s) => <div key={s.group}><dt>{s.group}</dt><dd>{s.items.join(', ')}</dd></div>)}</dl>
      </section>
      <section>
        <h2>{room.nav.certificates}</h2>
        <ul>{certifications.map((c) => (
          <li key={c.name}>{c.url ? <a href={c.url}>{c.name}</a> : c.name}, {c.issuer} ({c.date})</li>))}</ul>
      </section>
      {!note && <p><a href="?">{room.full}</a></p>}
      <p><a href={links.creditsHref}>{links.creditsLabel}</a></p>
    </main>
  )
}
