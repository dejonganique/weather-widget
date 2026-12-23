export type Theme = 'light' | 'dark' | 'system'

/** Reads the theme from the embed URL, e.g. widget.html?theme=dark. */
export function parseTheme(search: string): Theme {
  const theme = new URLSearchParams(search).get('theme')
  return theme === 'light' || theme === 'dark' ? theme : 'system'
}
