/** Message type the host page listens for; see src/demo/main.ts. */
export const HEIGHT_MESSAGE = 'weather-widget:height'

/**
 * Tells the host page how tall the document is, so it can size the iframe.
 * Returns a function that stops reporting.
 */
export function reportHeight(element: HTMLElement): () => void {
  const observer = new ResizeObserver(() => {
    const height = Math.ceil(element.getBoundingClientRect().height)
    // '*' because any site may embed the widget; a height is not sensitive
    window.parent.postMessage({ type: HEIGHT_MESSAGE, height }, '*')
  })
  observer.observe(element)
  return () => observer.disconnect()
}
