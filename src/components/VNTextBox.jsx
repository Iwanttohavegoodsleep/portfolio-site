import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import content from '../content.json'

const TYPE_CPS = 35 // characters per second

const vn = content.vn

// One page of a section. In page mode the text types out (aria-hidden, so
// screen readers never hear single letters) and the extra content (points,
// tech, links) appears once the page is complete; the full page text is
// published to a polite live region at that moment, once. In show-all mode
// everything is plain visible semantic content.
function PageView({ page, typed, done, full }) {
  const showExtras = full || done
  return (
    <div className="vn-page">
      {page.heading && <h3 className="vn-heading">{page.heading}</h3>}
      {full ? (
        <p className="vn-text">{page.text}</p>
      ) : (
        <p className="vn-text" aria-hidden="true">
          {typed}
        </p>
      )}
      {showExtras && page.points && (
        <ul className="vn-points">
          {page.points.map((pt, i) => (
            <li key={i}>{pt}</li>
          ))}
        </ul>
      )}
      {showExtras && page.tech && <p className="vn-tech">{page.tech.join(' · ')}</p>}
      {showExtras && page.links && (
        <p className="vn-links">
          {page.links.map((l) => (
            <a key={l.href} href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
              {l.label}
            </a>
          ))}
        </p>
      )}
    </div>
  )
}

// box: null (closed) or { id, name, pages }. onClose closes the box.
export default function VNTextBox({ box, onClose }) {
  const reduceMotion = useReducedMotion()
  const [pageIndex, setPageIndex] = useState(0)
  const [chars, setChars] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const panelRef = useRef(null)
  const restoreFocusRef = useRef(null)
  const prevIdRef = useRef(null)

  // fresh page state whenever another section (or the welcome) opens;
  // reset during render so effects never see the previous section's page
  const [lastId, setLastId] = useState(box?.id)
  if (box?.id !== lastId) {
    setLastId(box?.id)
    setPageIndex(0)
    setChars(0)
    setShowAll(false)
  }

  const pages = box?.pages ?? []
  const page = pages[pageIndex]
  const text = page?.text ?? ''
  const typing = !reduceMotion && !showAll && chars < text.length
  const done = !typing
  const shown = reduceMotion || showAll ? text : text.slice(0, chars)
  const isLast = pageIndex >= pages.length - 1

  // typewriter: one character per tick at ~35 chars/sec; the interval lives
  // until the page is complete (done flips) or the page/section changes
  useEffect(() => {
    if (!box || reduceMotion || showAll || done) return
    const iv = setInterval(() => {
      setChars((c) => Math.min(c + 1, text.length))
    }, 1000 / TYPE_CPS)
    return () => clearInterval(iv)
  }, [box, reduceMotion, showAll, done, text])

  const advance = useCallback(() => {
    if (!box || showAll) return
    if (typing) {
      setChars(text.length) // first press: show the whole page
      return
    }
    if (!isLast) {
      setPageIndex((i) => i + 1)
      setChars(0)
    } else {
      onClose() // last page: close
    }
  }, [box, showAll, typing, text, isLast, onClose])

  // Esc closes; Space/Enter advance (unless a link/button has focus, or the
  // box is in show-all mode where Space should scroll)
  useEffect(() => {
    if (!box) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== ' ' && e.key !== 'Enter') return
      if (showAll) return
      if (e.target.closest?.('a, button, input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      advance()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [box?.id, showAll, advance, onClose])

  // focus moves into the dialog on open and back to where it was on close
  useEffect(() => {
    const id = box?.id ?? null
    if (id && !prevIdRef.current) {
      restoreFocusRef.current = document.activeElement
      panelRef.current?.focus()
    } else if (!id && prevIdRef.current) {
      const el = restoreFocusRef.current
      restoreFocusRef.current = null
      if (el && el.focus) el.focus()
    }
    prevIdRef.current = id
  }, [box?.id])

  const onPanelClick = (e) => {
    if (e.target.closest?.('a, button')) return
    advance()
  }

  const fullPageText = page ? [page.heading, page.text, ...(page.points ?? [])].filter(Boolean).join(' ') : ''

  return (
    <AnimatePresence>
      {box && (
        <motion.div
          key="vn-box"
          ref={panelRef}
          className="vn-box"
          role="dialog"
          aria-label={box.name}
          tabIndex={-1}
          onClick={onPanelClick}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 26 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          <div className="vn-name">{box.name}</div>
          <button type="button" className="vn-close" onClick={onClose} aria-label={vn.closeAriaLabel}>
            {vn.closeLabel}
          </button>

          <div className="vn-body">
            {showAll ? (
              <div className="vn-all">
                {pages.map((p, i) => (
                  <PageView key={i} page={p} full />
                ))}
              </div>
            ) : (
              page && (
                <>
                  <PageView page={page} typed={shown} done={done} />
                  {/* screen readers get the full page once, when typing ends */}
                  <p className="sr-only" aria-live="polite">
                    {done ? fullPageText : ''}
                  </p>
                </>
              )
            )}
          </div>

          <div className="vn-controls">
            <button type="button" className="vn-showall" onClick={() => setShowAll((s) => !s)}>
              {showAll ? vn.pagesLabel : vn.showAllLabel}
            </button>
            {!showAll && done && (
              <span className="vn-next" aria-hidden="true">
                {isLast ? vn.closeLabel : vn.advanceLabel}
              </span>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
