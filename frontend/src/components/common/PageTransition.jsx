import { motion } from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1]

/**
 * Smooth right-to-left ease transition for page route changes.
 * Pass stickySafe={true} for pages with sticky/fixed 3D canvases so no
 * CSS transform interferes with containing blocks.
 */
export default function PageTransition({ children, stickySafe = false }) {
  if (stickySafe) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.24, ease: EASE }}
      >
        {children}
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 28 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.28, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}
