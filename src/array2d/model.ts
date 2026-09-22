export const SCENES = [
  { id: 'lockers', name: 'Meet the array', title: 'A place for every value.', subtitle: 'Think of an array as a row of identical lockers.', label: 'THE ANALOGY', color: '#f5a679', duration: 10 },
  { id: 'indices', name: 'Give it an index', title: 'Start counting at zero.', subtitle: 'An index tells us a position, measured from the beginning.', label: 'POSITIONS & INDICES', color: '#c1d884', duration: 9 },
  { id: 'memory', name: 'Look inside memory', title: 'Order has an address.', subtitle: 'Equal-size elements. Consecutive locations. A predictable pattern.', label: 'THE MEMORY MODEL', color: '#b5a4ed', duration: 12 },
  { id: 'read', name: 'Go straight there', title: 'Know the index? Go directly.', subtitle: 'Calculate the address. Read the value. No searching required.', label: 'DIRECT ACCESS', color: '#86cbd7', duration: 10 },
  { id: 'search', name: 'Find a value', title: 'Know the value? Look for it.', subtitle: 'Without its position, inspect the elements until you find a match.', label: 'LINEAR SEARCH', color: '#eccc81', duration: 12 },
  { id: 'write', name: 'Make a change', title: 'New value. Same place.', subtitle: 'Replace the contents. Keep the index and address.', label: 'REPLACING A VALUE', color: '#92d1ae', duration: 10 },
] as const;

export type SceneId = typeof SCENES[number]['id'];
export type SceneSetting = { id: SceneId; duration: number; note: string };
export type Project = {
  version: 1;
  values: number[];
  focusIndex: number;
  baseAddress: number;
  replacement: number;
  scenes: SceneSetting[];
};
export const BYTE_SIZE = 4;
export const STORAGE_KEY = 'array-studio.project.v1';
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));

export function createProject(): Project {
  return { version: 1, values: [18, 7, 42, 11, 26], focusIndex: 2, baseAddress: 1000, replacement: 99,
    scenes: SCENES.map(s => ({ id: s.id, duration: s.duration, note: '' })) };
}

export function duration(project: Project) { return project.scenes.reduce((sum, s) => sum + s.duration, 0); }
export function sceneStart(project: Project, index: number) { return project.scenes.slice(0, index).reduce((sum, s) => sum + s.duration, 0); }
export function address(project: Project, index: number) { return project.baseAddress + index * BYTE_SIZE; }
export function formatTime(seconds: number) {
  const value = Math.floor(Math.max(0, seconds));
  return `${Math.floor(value / 60).toString().padStart(2, '0')}:${(value % 60).toString().padStart(2, '0')}`;
}

export function sample(project: Project, requestedTime: number) {
  const time = clamp(Number.isFinite(requestedTime) ? requestedTime : 0, 0, duration(project));
  let sceneIndex = project.scenes.length - 1;
  for (let i = 0; i < project.scenes.length; i++) {
    if (time < sceneStart(project, i) + project.scenes[i].duration) { sceneIndex = i; break; }
  }
  const progress = clamp((time - sceneStart(project, sceneIndex)) / project.scenes[sceneIndex].duration);
  const id = SCENES[sceneIndex].id;
  const target = project.values[project.focusIndex];
  const matchIndex = project.values.indexOf(target);
  const comparisons = id === 'search' && progress >= .24
    ? Math.min(matchIndex + 1, Math.floor(clamp((progress - .24) / .5) * (matchIndex + 1)) + 1) : 0;
  const found = id === 'search' && progress >= .24 + .5 * (matchIndex + .7) / (matchIndex + 1);
  const written = id === 'write' && progress >= .56;
  const values = project.values.map((v, i) => written && i === project.focusIndex ? project.replacement : v);
  const activeIndex = id === 'search' ? comparisons - 1 : project.focusIndex;
  return { time, sceneIndex, id, progress, target, matchIndex, comparisons, found, written, values, activeIndex,
    resultVisible: id === 'read' && progress >= .55 };
}

export type Frame = ReturnType<typeof sample>;

export function narration(project: Project, sceneIndex: number) {
  const custom = project.scenes[sceneIndex].note;
  if (custom.trim()) return custom;
  const { values, focusIndex: i, baseAddress, replacement } = project;
  const value = values[i];
  return [
    `Imagine ${values.length} identical lockers in a row. Each one holds a number. The position of a locker and the value inside it are two different things.`,
    `We label these positions from zero to ${values.length - 1}. Index ${i} means ${i} element-width steps from the start. The value at that index is ${value}.`,
    `In this example, each integer occupies four bytes. Starting at address ${baseAddress}, index ${i} begins at ${baseAddress} plus ${i} times four: address ${address(project, i)}.`,
    `To read index ${i}, calculate its address and go directly there. We get ${value} without inspecting earlier values. Reading leaves the original value in place.`,
    `Now find the value ${value} without using its index. In this unsorted array, check values from the beginning. The first match takes ${values.indexOf(value) + 1} comparisons.`,
    `Replace the value at index ${i} with ${replacement}. The contents change, but the index is still ${i}, and the starting address is still ${address(project, i)}.`,
  ][sceneIndex];
}

export function takeaway(project: Project, frame: Frame) {
  const i = project.focusIndex;
  switch (frame.id) {
    case 'lockers': return 'A position tells you where. A value tells you what.';
    case 'indices': return `${project.values.length} elements. Indices 0–${project.values.length - 1}.`;
    case 'memory': return `Address = start + index × bytes per element`;
    case 'read': return frame.resultVisible ? `Index ${i} returns ${frame.target}. The original stays in place.` : `One address calculation takes us directly to index ${i}.`;
    case 'search': return frame.found ? `Found ${frame.target} after ${frame.comparisons} ${frame.comparisons === 1 ? 'comparison' : 'comparisons'}.` : `Find ${frame.target}: inspect one value at a time.`;
    case 'write': return frame.written ? `Index ${i} now holds ${project.replacement}. Its address is unchanged.` : `Replace the value at index ${i} with ${project.replacement}.`;
  }
}

export function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= -2147483648 && value <= 2147483647;
}

export function validateProject(input: unknown): Project {
  if (!input || typeof input !== 'object') throw new Error('Choose an Array Studio project file.');
  const p = input as Record<string, unknown>;
  if (p.version !== 1) throw new Error('This project version is not supported.');
  if (!Array.isArray(p.values) || p.values.length < 3 || p.values.length > 8 || !p.values.every(integer))
    throw new Error('Use 3–8 whole numbers between −2,147,483,648 and 2,147,483,647.');
  if (!integer(p.focusIndex) || p.focusIndex < 0 || p.focusIndex >= p.values.length)
    throw new Error(`Choose a focus index from 0 to ${p.values.length - 1}.`);
  if (!integer(p.baseAddress) || p.baseAddress < 0 || p.baseAddress > 99999996 || p.baseAddress % 4 !== 0)
    throw new Error('Use a starting address from 0 to 99,999,996 that is divisible by 4.');
  if (!integer(p.replacement)) throw new Error('The replacement must be a signed 32-bit whole number.');
  if (!Array.isArray(p.scenes) || p.scenes.length !== SCENES.length) throw new Error('The project must contain all six scenes.');
  const scenes = p.scenes.map((raw: unknown, i) => {
    if (!raw || typeof raw !== 'object') throw new Error('Invalid scene settings.');
    const scene = raw as Record<string, unknown>;
    if (scene.id !== SCENES[i].id || typeof scene.duration !== 'number' || !Number.isFinite(scene.duration) || scene.duration < 3 || scene.duration > 45)
      throw new Error('Each scene needs the correct ID and a duration between 3 and 45 seconds.');
    if (typeof scene.note !== 'string' || scene.note.length > 1200) throw new Error('Narration notes must be at most 1,200 characters.');
    return { id: SCENES[i].id, duration: scene.duration, note: scene.note };
  });
  return { version: 1, values: [...p.values], focusIndex: p.focusIndex, baseAddress: p.baseAddress, replacement: p.replacement, scenes };
}
