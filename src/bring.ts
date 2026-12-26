/** Scrolls something new into view, if it opened where the learner cannot see it. */
export function bring(el: Element | null | undefined, block: ScrollLogicalPosition = 'nearest') {
  el?.scrollIntoView({ block, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

/** On a phone there is room for one thing at a time. The same width is used in styles.css. */
export const onPhone = () => matchMedia('(max-width: 50rem)').matches
