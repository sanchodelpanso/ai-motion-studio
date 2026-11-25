// The demo page's side panel: what an LMS would be told, built only from the lesson's events (a site would forward
// the same events to SCORM or xAPI). Kept out of the HTML, so a page that allows only its own scripts runs it.
const player = document.querySelector('lesson-player');
const list = document.querySelector('.events');
const field = (k) => document.querySelector(`[data-k="${k}"]`);
const words = {
  ready: d => d.webgl === false ? 'opened without 3D' : `opened (${d.restored === 'saved' ? 'resumed where it was left' : d.restored === 'url' ? 'at the address\'s step' : 'new'})`,
  'step-started': d => `started “${d.title}”`,
  input: d => `${d.knob} ${d.from} → ${d.value}`,
  attempt: d => `attempt at ${d.value}: ${d.result}`,
  'step-passed': d => `passed “${d.step}” in ${d.attempts} attempt${d.attempts === 1 ? '' : 's'}`,
  completed: d => `completed · score ${Math.round(d.score * 100)}% · ${d.seconds}s`,
  hint: () => 'opened the hint',
  hotspot: d => `opened the hotspot “${d.pin}”`,
  cta: d => `chose “${d.id}”`,
  reset: () => 'started again',
};
let lastInput = null;
function row(d) {
  if (!list) return;
  const text = (words[d.type] ?? (() => d.type))(d);
  // a run of inputs is one row that keeps count, as an LMS would roll them up
  if (d.type === 'input' && lastInput && lastInput.step === d.step) {
    lastInput.n++; lastInput.el.querySelector('span:last-child').textContent = `${text}  (${lastInput.n} moves)`;
    return;
  }
  const li = document.createElement('li');
  li.className = d.type === 'step-passed' || d.type === 'completed' || d.result === 'pass' ? 'ok' : d.result === 'fail' ? 'no' : '';
  li.innerHTML = `<span class="t">${(d.at / 1000).toFixed(1)}s</span><span><b>${d.type}</b> ${text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</span>`;
  list.append(li); list.scrollTop = list.scrollHeight;
  lastInput = d.type === 'input' ? { step: d.step, n: 1, el: li } : null;
}
function summary() {
  const s = player.state, L = player.lesson;
  if (!s || !L || !field('status')) return;
  const goals = L.steps.filter(x => x.goal), done = goals.filter(x => s.passed.includes(x.id)).length;
  field('status').textContent = s.completed ? 'Completed' : done || s.step !== L.steps[0].id ? 'In progress' : 'Started';
  field('progress').textContent = `${done} of ${goals.length} tasks`;
  field('score').textContent = `${Math.round(done / Math.max(1, goals.length) * 100)}%`;
  field('attempts').textContent = String(Object.values(s.attempts).reduce((a, b) => a + b, 0));
  field('step').textContent = L.steps.find(x => x.id === s.step)?.title ?? s.step;
  document.querySelector('.bar i').style.width = `${done / Math.max(1, goals.length) * 100}%`;
}
player?.addEventListener('lesson-event', e => {
  row(e.detail); summary();
  if (e.detail.type === 'cta' && e.detail.id === 'dof') location.href = 'dof.html';
});
document.querySelector('.reset')?.addEventListener('click', () => { list.textContent = ''; lastInput = null; player.reset(); });
