// Word-keyed time helpers for timeline.json.
// T(scene, word, nth = 1): start time of the nth spoken word in `scene`
//   whose bare lowercase form (letters, digits and − only) equals `word`.
// TE(scene, word, nth = 1): end time of the same word.
// S(scene): { start, end }.
// Throws loudly if a scene or nth word is missing so script edits never fail silently.

export function bareWord(raw) {
  return String(raw)
    .toLowerCase()
    .replace(/[^a-z0-9\u2212-]/g, '');
}

export function createTimeHelpers(timeline) {
  const sceneMap = new Map();
  for (const sc of timeline.scenes) {
    const indexedWords = sc.words.map(([text, start, end]) => ({
      raw: text,
      bare: bareWord(text),
      start,
      end,
    }));
    sceneMap.set(sc.id, {
      id: sc.id,
      start: sc.start,
      end: sc.end,
      words: indexedWords,
    });
  }

  function findWord(sceneId, word, nth = 1) {
    const sc = sceneMap.get(sceneId);
    if (!sc) {
      throw new Error(`timeline: unknown scene "${sceneId}"`);
    }
    const target = bareWord(word);
    let count = 0;
    for (const w of sc.words) {
      if (w.bare === target) {
        count += 1;
        if (count === nth) return w;
      }
    }
    throw new Error(
      `timeline: missing word "${word}" (bare "${target}", nth=${nth}) in scene "${sceneId}"`
    );
  }

  function T(sceneId, word, nth = 1) {
    return findWord(sceneId, word, nth).start;
  }

  function TE(sceneId, word, nth = 1) {
    return findWord(sceneId, word, nth).end;
  }

  function S(sceneId) {
    const sc = sceneMap.get(sceneId);
    if (!sc) {
      throw new Error(`timeline: unknown scene "${sceneId}"`);
    }
    return { start: sc.start, end: sc.end };
  }

  return { T, TE, S };
}
