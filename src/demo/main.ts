// The demo host page: shows how another website embeds the widget in an iframe.
import { HEIGHT_MESSAGE } from '../lib/embed.ts'

const iframe = document.querySelector<HTMLIFrameElement>('#weather-widget')!
const themeSelect = document.querySelector<HTMLSelectElement>('#theme')!

// Give the iframe the height of its content, so it never gets its own scrollbar
window.addEventListener('message', (event: MessageEvent<unknown>) => {
  if (event.source !== iframe.contentWindow || !isHeightMessage(event.data)) return
  iframe.style.height = `${event.data.height}px`
})

function setTheme() {
  iframe.src = `/widget.html?theme=${themeSelect.value}`
}

themeSelect.addEventListener('change', setTheme)
// Browsers may restore the previous choice after a reload
if (themeSelect.value !== 'light') setTheme()

function isHeightMessage(data: unknown): data is { height: number } {
  return (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    data.type === HEIGHT_MESSAGE &&
    'height' in data &&
    typeof data.height === 'number'
  )
}
