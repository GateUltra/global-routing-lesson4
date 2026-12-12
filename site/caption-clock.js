// The teaching pointer follows the spoken language, even when translated captions
// are selected or hidden. Both use the recording's measured sentence boundaries.
const requests = new Map();
const seconds = value => value.trim().split(':').reduce((sum, part) => sum * 60 + Number(part), 0);

export function captionClock(track, language) {
  const url = track.captions[language];
  if (!url) return Promise.reject(new Error('Missing captions for '+language));
  if (requests.has(url)) return requests.get(url);
  const request = fetch(new URL(url,track.root)).then(async response => {
    if (!response.ok) throw new Error(url+' '+response.status);
    const text = (await response.text()).replace(/\r/g,'');
    const starts = [];
    let total = 0;
    for (const duration of track.durations) { starts.push(total); total += duration; }
    const groups = starts.map(() => []);
    for (const block of text.trim().split(/\n\s*\n/)) {
      const lines = block.trim().split('\n');
      const timing = lines.findIndex(line => line.includes('-->'));
      if (timing < 0) continue;
      const [start, end] = lines[timing].split('-->').map(part => seconds(part.trim().split(/\s+/)[0]));
      const cue = starts.findLastIndex(offset => offset <= start + .001);
      const words = lines.slice(timing+1).join(' ').trim();
      if (cue < 0 || !(start < end) || !words) throw new Error('Invalid subtitle in '+url);
      groups[cue].push({start, end, text:words});
    }
    if (groups.some(group => !group.length)) throw new Error('Incomplete subtitle file '+url);
    return {groups,at(index, progress) {
      const group = groups[index];
      const time = starts[index] + progress * track.durations[index];
      // A paused chapter opens on its first line. Keep the last line through
      // short breathing gaps without borrowing text from another chapter.
      const sentence = Math.max(0, group.findLastIndex(row => row.start <= time));
      const row = group[sentence];
      return {index:sentence, text:row.text, start:row.start, end:row.end};
    }};
  }).catch(error => {requests.delete(url); throw error;});
  requests.set(url, request);
  return request;
}
