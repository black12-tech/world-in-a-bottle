const icons={
  mute:'M3 9h4l5-4v14l-5-4H3z M17 10l5 5m0-5-5 5',
  sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q6 7 0 14',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
  eye:'M2 12Q12-3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  orbit:'M19 12A7 7 0 1 1 5 12a7 7 0 1 1 14 0M4 12C-4 19 9 18 18 13S20 5 16 7m3-2-3 2 3 2',
  film:'M3 10h18v9q0 2-2 2H5q-2 0-2-2z M3 10L2 6l18-4 1 4z M6 5l4 3m3-4 4 3 M11 13l4 2.5-4 2.5z',
  train:'M5 6q0-3 3-3h8q3 0 3 3v10q0 2-2 2H7q-2 0-2-2z M5 7h14M5 12h14M12 7v5M8 15h1m6 0h1M8 18l-3 3m11-3 3 3',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  reset:'M4 11a8 8 0 1 1 1.6 6M4 5v6h6',
  play:'M7 4l12 8-12 8z',pause:'M8 5v14M16 5v14',
  rise:'M2 17h20M5 20h14M7 14a5 5 0 1 1 10 0M12 6V1M9 4l3-3 3 3M3 7l2 2m14 0 2-2M1 13h2m18 0h2',
  sun:'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.2 2.2m11.6 11.6L20 20M4 20l2.2-2.2M17.8 6.2L20 4',
  set:'M2 17h20M5 20h14M7 14a5 5 0 1 1 10 0M12 6V1M9 3l3 3 3-3M3 7l2 2m14 0 2-2M1 13h2m18 0h2',
  moon:'M20.5 14.5A9 9 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5ZM17 3v5m-2.5-2.5h5'
}
export function icon(button,name,title){
  button.querySelector('svg')?.remove()
  button.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" viewBox="0 0 24 24"><path style="${name==='pause'?'stroke-width:3':name==='play'?'fill:currentColor':''}" d="${icons[name]}"/></svg>`)
  if(title)button.title=title
  if(button.title)button.setAttribute('aria-label',button.title)
}
