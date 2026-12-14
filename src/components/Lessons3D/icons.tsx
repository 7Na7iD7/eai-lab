const PATHS = {
  play: 'M8 5v14l11-7z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  prev: 'M16 5v14l-9-7zM6 5h2v14H6z',
  next: 'M8 5v14l9-7zM16 5h2v14h-2z',
  again: 'M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z',
  cam: 'M4 7h3l2-2h6l2 2h3v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1z',
  smart: 'M12 2l2.2 6.3L21 10l-5.4 3.8L17 21l-5-3.6L7 21l1.4-7.2L3 10l6.8-1.7z',
  orbit: 'M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6V9l4-4-4-4z',
  full: 'M5 5h5v2H7v3H5zM14 5h5v5h-2V7h-3zM5 14h2v3h3v2H5zM17 14h2v5h-5v-2h3z',
  replay: 'M12 6V3L8 7l4 4V8a4 4 0 1 1-4 4H6a6 6 0 1 0 6-6z',
}

export function Ic({ n }: { n: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
      <path d={PATHS[n]} />
    </svg>
  )
}
