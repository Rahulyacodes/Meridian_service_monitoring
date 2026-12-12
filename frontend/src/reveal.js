// A stable React ref lets lazy-loaded panels join the same one-time entrance.
export function reveal(element) {
  if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    element.dataset.reveal = 'visible'
    observer.disconnect()
  })
  element.dataset.reveal = 'waiting'
  observer.observe(element)
  return () => {
    observer.disconnect()
    delete element.dataset.reveal
  }
}
