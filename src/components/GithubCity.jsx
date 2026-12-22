import { useEffect, useRef } from 'react'
import content from '../content.json'
import days from '../contributions.json'
import { mountCity } from './city'

const { ui, sections, repos, contact } = content
const total = days.reduce((sum, d) => sum + d[1], 0)
const active = days.filter((d) => d[1]).length
const DOT = { Python: '#6fa3e0', 'C#': '#b3a6ff' }

// The last year as a small 3D city, one building per day (city.js draws it)
export default function GithubCity() {
  const box = useRef(null)
  const count = useRef(null)
  const city = useRef(null)
  useEffect(() => {
    const show = (n) => {
      if (count.current.textContent !== String(n)) count.current.textContent = n
    }
    city.current = mountCity(box.current, days, { small: window.innerWidth <= 1000, onCount: show, words: ui })
    return () => city.current.dispose()
  }, [])
  const noHover = window.matchMedia('(hover: none)').matches
  return (
    <div className="gh">
      <div className="gh-top">
        <div>
          <h2>{sections.github.name}</h2>
          <p>{sections.github.lead}</p>
        </div>
        <div className="nums">
          <div>
            <b aria-hidden="true" ref={count} />
            <span className="sr-only">{total}</span>
            <span>{ui.contributions}</span>
          </div>
          <div>
            <b>{active}</b>
            <span>{ui.daysLit}</span>
          </div>
        </div>
      </div>
      <div className="city" ref={box} role="img" aria-label={ui.cityLabel} />
      <div className="gh-bar">
        <button type="button" onClick={() => city.current.replay()}>
          {ui.playAgain}
        </button>
        <p className="hint">{noHover ? ui.tapHint : ui.pointHint}</p>
        <a className="obj-go" href={contact.links.find((l) => l.label === 'GitHub').href} target="_blank" rel="noreferrer">
          {ui.openGithub}
        </a>
      </div>
      <div className="repos">
        {repos.map((r) => (
          <a key={r.name} href={r.href} target="_blank" rel="noreferrer">
            <b>{r.name}</b>
            <span>
              {r.text}
              {r.language && (
                <em>
                  <i style={{ '--c': DOT[r.language] }} />
                  {r.language}
                </em>
              )}
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}
