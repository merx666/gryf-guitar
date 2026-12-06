import { NoteHit } from '../types';

/**
 * Parses standard 6-string ASCII guitar tablature blocks (e|..., B|..., G|..., D|..., A|..., E|...)
 * into timed NoteHit events for the Gryf note highway.
 */
export function parseAsciiTab(rawTab: string, bpm = 110, subdivisionsPerBeat = 4): NoteHit[] {
  const lines = rawTab
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^[eEBGDA][|: -]/.test(line));

  if (lines.length === 0) {
    return [];
  }

  const secondsPerBeat = 60 / Math.max(30, bpm);
  const stepTime = secondsPerBeat / Math.max(1, subdivisionsPerBeat);
  const notes: NoteHit[] = [];

  for (let i = 0; i < lines.length; i += 6) {
    const block = lines.slice(i, i + 6);
    if (block.length < 6) break;

    const stringTracks: string[] = [];
    for (let s = 0; s < 6; s++) {
      const content = block[5 - s]?.replace(/^[eEBGDA]\|?/, '') ?? '';
      stringTracks.push(content);
    }

    const maxLen = Math.max(...stringTracks.map((tr) => tr.length));

    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const lineStr = stringTracks[sIdx] ?? '';
      for (let col = 0; col < maxLen; col++) {
        const char = lineStr[col];
        if (!char || !/\d/.test(char)) continue;

        if (col > 0 && /\d/.test(lineStr[col - 1])) {
          continue;
        }

        let fret = parseInt(char, 10);
        let digits = 1;
        if (col + 1 < lineStr.length && /\d/.test(lineStr[col + 1])) {
          fret = parseInt(char + lineStr[col + 1], 10);
          digits = 2;
        }

        const time = Number((col * stepTime + 1.5).toFixed(3));
        const duration = Number((stepTime * 3).toFixed(3));

        let technique: NoteHit['technique'] = 'pick';
        const nextChar = lineStr[col + digits];
        if (nextChar === 'h') technique = 'hammer';
        else if (nextChar === 'p') technique = 'pull';
        else if (nextChar === '/') technique = 'slide';
        else if (nextChar === 'b') technique = 'bend';
        else if (nextChar === 'v' || nextChar === '~') technique = 'harmonic';

        notes.push({
          string: sIdx,
          fret: Math.max(0, Math.min(24, fret)),
          time,
          duration,
          technique,
        });
      }
    }
  }

  notes.sort((a, b) => a.time - b.time || a.string - b.string);
  return notes;
}
