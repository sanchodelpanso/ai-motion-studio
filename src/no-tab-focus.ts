// Tab does not walk the page's buttons and controls (a keyboard accessibility mode may come later, as an option): it
// moves on only from a text field, to the next field of the same form or dialog.
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement
  || (el instanceof HTMLInputElement && !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'color', 'file', 'image'].includes(el.type)));

window.addEventListener('keydown', e => { if (e.key === 'Tab' && !typing(e.target)) e.preventDefault(); }, true);
