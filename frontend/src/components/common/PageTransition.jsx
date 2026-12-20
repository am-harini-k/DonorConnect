import { motion } from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1]

/**
 * Smooth right-to-left ease transition for page route changes.
 */
export default function PageTransition({ children }) {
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
