import { useState } from 'react'
import content from '../content.json'

const { ui, sections, certifications } = content

// pictures like the ones on real station stamps: drawn here, no logos
const ART = {
  space: <path d="M61 76a19 19 0 1 0 38 0a19 19 0 1 0-38 0M47 90c-9 10 14 6 38-8s39-31 30-34-20 5-24 8M52 48l3 6 6 2-6 3-3 6-2-6-6-3 6-2zM112 94v8M108 98h8" />,
  learning: <path d="M44 104h74M44 104V50M54 94l14-12 13 5 14-20 14-9M54 94h.1M68 82h.1M81 87h.1M95 67h.1M109 58h.1M60 60h.1M70 66h.1M98 92h.1M108 84h.1" />,
  network: (
    <>
      <path d="M50 62l30-14M50 62l30 14M50 62l30 42M50 92l30-44M50 92l30-16M50 92l30 12M80 48l30 28M80 76h30M80 104l30-28" />
      <g fill="#eee2c7">
        {[[50, 62], [50, 92], [80, 48], [80, 76], [80, 104], [110, 76]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="6" />
        ))}
      </g>
    </>
  ),
  exam: <path d="M52 46h42l14 14v48H52zM94 46v14h14M62 62h20M62 72h34M66 92l10 10 20-22" />,
  prompt: <path d="M48 52h64v42H84l-14 13V94H48zM60 66l9 8-9 8M76 83h18" />,
  api: <path d="M66 48c-13 0-4 27-17 28 13 1 4 28 17 28M94 48c13 0 4 27 17 28-13 1-4 28-17 28M72 76h.1M80 76h.1M88 76h.1" strokeWidth="4.5" />,
  chat: <path d="M44 48h44v30H66L55 88V78H44zM74 86v10h20l12 10V96h10V66H96M54 59h24M54 67h16" />,
  switch: <path d="M42 64h76v25H42zM51 80v-7h8v7M66 80v-7h8v7M81 80v-7h8v7M96 80v-7h12v7M58 54q22-16 44 0M67 46q13-8 26 0M80 89v15M62 104h36" />,
  lan: <path d="M67 46h26v18H67zM80 64v14M50 90V78h60v12M80 78v12M39 90h22v16H39zM69 90h22v16H69zM99 90h22v16H99z" />,
}
// one shape and short name per issuer
const ISSUER = {
  NASA: ['NASA', 'M80 6a74 74 0 1 0 .1 0z'],
  DataCamp: ['DATACAMP', 'M80 5l65 37.5v75L80 155 15 117.5V42.5z'],
  Anthropic: ['ANTHROPIC', 'M50 8h60l42 42v60l-42 42H50L8 110V50z'],
  'Cisco Networking Academy': ['CISCO', 'M22 12h116q10 0 10 10v116q0 10-10 10H22q-10 0-10-10V22q0-10 10-10z'],
  'PhilNITS, ITPEC': ['PHILNITS', 'M80 4l22 14 26 2 8 25 20 17-8 25 2 26-24 11-14 22-26-3-26 13-18-19-26-5-3-26-15-21 13-23-2-26 24-10 15-21 26 5z'],
  'Amazon Web Services (AWS)': ['AWS', 'M32 8h96q4 20 24 24v96q-20 4-24 24H32q-4-20-24-24V32q20-4 24-24z'],
}
const INK = ['#2B4A78', '#7a5210', '#2f5a49', '#4a3f7a']
const TURN = [-8, 5, -3, 7, -6, 4, -9, 6, -5] // degrees: stamped by hand

function Stamp({ c, i }) {
  const [name, edge] = ISSUER[c.issuer]
  const ink = INK[i % INK.length] // three in a row, so no two neighbours alike
  const tight = name === 'DATACAMP' // the hexagon is narrow at the top
  return (
    <svg viewBox="0 0 160 160" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g filter="url(#stamp-ink)">
        <path d={edge} strokeWidth="6" />
        <path d={edge} strokeWidth="1.6" transform="translate(9 9) scale(.8875)" />
        {ART[c.art]}
      </g>
      <g fill={ink} stroke="none" textAnchor="middle" fontFamily="Zen Kaku Gothic New" fontWeight="700">
        <text x="80" y={tight ? 42 : 37} fontSize={tight ? 10.5 : 13} letterSpacing=".6">
          {name}
        </text>
        <text x="80" y="128" fontSize="15">
          {c.date}
        </text>
      </g>
    </svg>
  )
}

// uneven, dry ink
function InkFilter() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="stamp-ink" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" result="d" />
        <feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.9" result="m" />
        <feComposite in="d" in2="m" operator="in" />
      </filter>
    </svg>
  )
}

export default function Certificates() {
  const [at, setAt] = useState(0)
  const c = certifications[at]
  const href = c.url ?? c.photo
  const choose = (i, e) => {
    setAt(i)
    // on phones the certificate is above the stamps
    if (window.innerWidth <= 760) e.currentTarget.closest('.section-scroll').scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <div className="bk">
      <div className="pg" aria-live="polite">
        <InkFilter />
        <div className="show" key={at}>
          {c.photo ? <img src={c.photo} alt={`${c.name}, ${c.issuer}`} /> : c.logo ? <img className="logo" src={c.logo} alt={c.issuer} /> : <Stamp c={c} i={at} />}
        </div>
        <h3>{c.name}</h3>
        <p className="by">
          {c.issuer}, {c.date}
        </p>
        {href && (
          <a className="see" href={href} target="_blank" rel="noreferrer">
            {c.url ? `${ui.seeItOn} ${c.at}` : ui.openCertificate} ▶
          </a>
        )}
      </div>
      <div className="pg">
        <h2>{sections.certificates.name}</h2>
        <div className="grid">
          {certifications.map((x, i) => (
            <button key={x.name} type="button" className="st" aria-pressed={i === at} style={{ '--i': i, '--r': `${TURN[i % TURN.length]}deg` }} onClick={(e) => choose(i, e)}>
              <Stamp c={x} i={i} />
              {x.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
