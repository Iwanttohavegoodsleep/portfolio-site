import { useState } from 'react'
import content from '../content.json'

// Skills = the station's six-door cabinet (lockerParts in scene/Station.jsx), opened up.
// Every skill is a thing kept inside; the note on the last door says where it was used.
const { ui, sections, skills, skillsUsed } = content
const short = (s) => (s === 'Hugging Face Transformers' ? 'Hugging Face' : s)
const usedIn = (s) => Object.keys(skillsUsed).filter((p) => skillsUsed[p].includes(s))

// [cover, letters, bands]
const BOOKS = [
  ['#2b4a78', '#efe3c8', '#c79a3e'],
  ['#3d5a4a', '#efe3c8', '#efe3c8'],
  ['#efe3c8', '#141a2e', '#2b4a78'],
  ['#5b4b8a', '#efe3c8', '#ffc266'],
  ['#c79a3e', '#141a2e', '#141a2e'],
  ['#1b2038', '#ffd08a', '#ffd08a'],
  ['#7584a8', '#0a0c14', '#efe3c8'],
]
const pick = (list, i) => list[i % list.length]

// what the things in each locker look like: [box class, item class, style of item i]
const KINDS = {
  Languages: ['books', 'book', (i, s) => {
    const [c, t, b] = pick(BOOKS, i * 3 + (i >> 2))
    return { '--c': c, '--t': t, '--b': b, '--w': 32 + Math.min(usedIn(s).length, 3) * 3, '--h': `${188 + ((i * 37) % 44)}px` }
  }],
  'Machine Learning & Data': ['tapes', 'tape', (i) => ({ '--c': pick(['#5b4b8a', '#c79a3e', '#2f6f86', '#efe3c8'], i), '--x': `${pick([-6, 7, -9, 4], i)}px` })],
  'Web & Frameworks': ['laptop-box', 'sticker', (i) => ({ '--c': pick(['#0c0f1b', '#5b4b8a', '#2b4a78', '#a9dcd9'], i), '--t': i % 4 === 3 ? '#141a2e' : '#fff', '--r': `${pick([-6, 4, 5, -4], i)}deg` })],
  Databases: ['tins', 'tin', (i) => ({ '--c': pick(['#3d6650', '#2b4a78', '#7584a8', '#c79a3e'], i) })],
  Tools: ['toolbox', 'drawer', () => ({})],
}
// the laptop and the toolbox stand between the locker and its things
const HOLDER = { 'Web & Frameworks': 'laptop', Tools: 'chest' }

function Note({ skill }) {
  if (!skill) {
    return (
      <>
        <h2>{sections.skills.name}</h2>
        <p>{sections.skills.lead}</p>
      </>
    )
  }
  const used = usedIn(skill)
  return (
    <>
      <small>{skills.find((g) => g.items.includes(skill)).group}</small>
      <h2>{short(skill)}</h2>
      {used.length > 0 && (
        <>
          <p>{ui.usedIn}</p>
          <ul>
            {used.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

export default function Locker() {
  const [on, setOn] = useState(null)
  return (
    <div className="lk">
      <div className="lk-top" />
      <div className="lk-grid">
        {skills.map(({ group, items }, n) => {
          const [box, item, style] = KINDS[group]
          const things = items.map((s, i) => (
            <button key={s} type="button" className={`it ${item}${on === s ? ' on' : ''}`} style={style(i, s)} aria-pressed={on === s} onClick={() => setOn(on === s ? null : s)}>
              <span>{short(s)}</span>
            </button>
          ))
          return (
            <section key={group} className="cell" aria-label={group}>
              <b className="plate">{group}</b>
              <div className={`cub ${box}`}>{HOLDER[group] ? <div className={HOLDER[group]}>{things}</div> : things}</div>
              {/* starts closed, like in the station, then swings open */}
              <div className="dr" style={{ animationDelay: `${0.7 + n * 0.13}s` }} aria-hidden="true">
                <i className="pl" />
                <i className="hd" />
              </div>
            </section>
          )
        })}
        <section className="cell shut">
          <b className="plate">{ui.myLocker}</b>
          <div className="cub">
            <div className="note" aria-live="polite">
              <div key={on} className={on ? 'pinned' : undefined}>
                <Note skill={on} />
              </div>
            </div>
            <i className="hd" />
          </div>
        </section>
      </div>
      <div className="lk-foot" />
    </div>
  )
}
