// Stroke icons and the five chapter illustrations for each course.
const marks = {
  trace:'<path d="M2 12h5l3-9 4 18 3-9h5" stroke-width="2"/>',
  class:'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M9 21h6m-3-3v3m-2-13 5 3-5 3z"/>',
  pencil:'<path d="m4 15-1 6 6-1L21 8l-5-5zm10-10 5 5M4 15l5 5"/>',
  book:'<path d="M12 6C9 3 5 4 2 4v15q6-1 10 1 4-2 10-1V4c-3 0-7-1-10 2zm0 0v14"/>',
  layers:'<path d="M2 7 12 2l10 5-10 5zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  hand:'<path d="M8 13V4a1.6 1.6 0 0 1 3.2 0v6-7a1.6 1.6 0 0 1 3.2 0v7-5a1.6 1.6 0 0 1 3.2 0v6-3a1.6 1.6 0 0 1 3.2 0v6a8 8 0 0 1-8 8c-3 0-4.6-1.5-6-3.4l-4-5c-1.4-2 1-3.7 2.6-2.3L8 14z"/>',
  expand:'<path d="M3 9V4h6m6 0h6v5M3 15v5h6m6 0h6v-5"/>',
  shrink:'<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
  play:'<path d="M7 4.7c0-.9.8-1.3 1.6-.9l11.3 7.3a1.1 1.1 0 0 1 0 1.8L8.6 20.2c-.8.4-1.6 0-1.6-.9Z" fill="currentColor" stroke="none"/>',
  pause:'<path d="M6 4h4v16H6zm8 0h4v16h-4z" fill="currentColor" stroke="none"/>',
  volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  muted:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  audio:'<path d="M3 10v4m4.5-9v14M12 2v20m4.5-16v12M21 9v6"/>',
  rewind:'<path d="M3 8a9.5 9.5 0 1 1 .1 8M3 3v5h5"/><path d="M7.5 11 9 10v6m5-6q-2 0-2 3t2 3 2-3-2-3" stroke-width="1.4"/>',
  reset:'<path d="M4 10a8.3 8.3 0 1 1 1.8 8.5M4 4v6h6"/>',
  undo:'<path d="M4 10h10a6 6 0 0 1 0 12h-3M9 5l-5 5 5 5"/>',
  cc:'<rect x="1.5" y="4.5" width="21" height="15" rx="3"/><path d="M10 10a3 3 0 1 0 0 4m8-4a3 3 0 1 0 0 4"/>',
  list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1" stroke-width="2.2"/>',
  lines:'<path d="M4 5h16M4 10h16M4 15h16M4 20h10"/>',
  flask:'<path d="M8 2h8m-6 0v7L3.5 19c-.7 1 0 2.5 1.5 2.5h14c1.5 0 2.2-1.5 1.5-2.5L14 9V2M7 14h10"/>',
  bulb:'<path d="M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 21h4"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  compare:'<path d="M12 3v18M9 5H4v14h5m6 0h5V5h-5"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.2"/>',
  close:'<path d="M6 6l12 12m0-12L6 18"/>',
  external:'<path d="M13 4h7v7M20 4 9 15M10 5H4v15h15v-6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  pointer:'<path d="m4 3 16 8-7 2-2 7Z" />'
};
export const icon = id => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${marks[id]}</svg>`;

export function vignette(detail, index) {
  const ink='#245447', jade='#80b69a', gold='#edb345', white='#fff9e6', blue='#82aecc';
  const line=(d,fill='none',stroke=ink,w=1.35)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const dot=(x,y,r,fill=gold)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="1.4"/>`;
  function chip(y,fill){
    return `<g transform="translate(0 ${y})">${line('M8 19 31 8 55 19V23L31 34 8 23Z',jade)}${line('M8 19 31 8 55 19 31 30Z',fill)}${line('M31 30v4')} </g>`;
  }
  const pass=(path,colour)=>line(path,'none',ink,4.6)+line(path,'none',colour,2);
  const via=`<g>${line('M26 14h10v17q-5 4-10 0Z',gold)}${line('M29 17v13','none',white)}${line('M26 14c0-4 10-4 10 0s-10 4-10 0',white)}</g>`;
  let body;
  if (detail) {
    body=[
      chip(8,'#b3ddcd')+pass('M18 26 41 36',blue)+chip(-4,white)+pass('M19 21 43 10',gold),
      chip(3,white)+pass('M17 21 31 14 46 21',blue)+dot(17,21,3)+dot(46,21,3)+dot(31,14,3,jade),
      chip(8,'#b5dbde')+via+line('M19 11 31 6 44 11 31 17Z',gold)+dot(31,11,2,white),
      line('M12 33V12h36','none',ink,2)+pass('M12 33H48V12',gold)+dot(12,33,3)+dot(48,12,3)+dot(48,33,4,blue),
      chip(4,white)+pass('M19 22 31 16 45 22',gold)+dot(44,28,10,'#9bd3ac')+line('m39 28 4 4 6-8','none',ink,2.4)
    ][index];
  } else {
    body=[
      chip(5,'#deebd2')+chip(0,'#abcfac')+pass('M18 20 31 14 44 20',gold)+dot(18,20,3,white)+dot(44,20,3,white),
      pass('M13 32V12H48',blue)+pass('M13 32H48V12',gold)+dot(13,32,3,white)+dot(48,12,3,white),
      line('M10 12h42M10 32h42M17 7v30M45 7v30','none','#79a296',2)+pass('M17 32H45V12',gold)+pass('M12 28H32','#e67f5b')+dot(27,30,6,'#e67f5b')+line('M27 27v3m0 3h.1','none',white,2),
      line('M11 32H49V11','none','#748e80',1.8)+pass('M11 32V11H49',jade)+line('m26 27 7-7m-6 0h6v6')+dot(11,32,3)+dot(49,11,3),
      line('M12 11H50V32H12Z','none','#9fb1a1',2)+pass('M12 32H31V11H50',gold)+dot(12,32,3,white)+dot(50,11,3,white)
    ][index];
  }
  return `<svg class="thumb" viewBox="0 0 62 44" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
