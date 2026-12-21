import { motion, useReducedMotion } from 'motion/react'

export default function VNTextBox({ vn }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className="vn-box"
      role="note"
      aria-label="Sample visual-novel text box"
      initial={reduceMotion ? false : { opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: 'easeOut', delay: 0.2 }}
    >
      <div className="vn-name">{vn.nameTag}</div>
      <p className="vn-text">{vn.sampleLine}</p>
      <span className="vn-next" aria-hidden="true">
        {vn.advanceLabel}
      </span>
    </motion.div>
  )
}
