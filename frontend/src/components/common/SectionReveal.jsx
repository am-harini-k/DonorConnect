import { motion } from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1]

/**
 * Smooth scroll-triggered reveal wrapper for landing page sections.
 * Respects MotionConfig reducedMotion="user".
 */
export default function SectionReveal({
  children,
  direction = 'up',
  delay = 0,
  className = '',
}) {
  const offset =
    direction === 'right'
      ? { x: 28, y: 0 }
      : direction === 'left'
        ? { x: -28, y: 0 }
        : { x: 0, y: 20 }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, ...offset }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}
