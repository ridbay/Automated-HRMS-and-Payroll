window.__TAB__ = 'leave';
// Search the workforce list for Amaka and open her profile, as a user would.
type('input[placeholder^="Search by name"]', 'Amaka');
await sleep(1200);
const row = [...document.querySelectorAll('main tbody tr')].find(r => /Amaka/.test(r.textContent));
if (!row) throw new Error('Amaka not found'); row.click();
await sleep(2500);
const t = (window.__TAB__ || '').toLowerCase();
if (t) { const b = [...document.querySelectorAll('main button')].find(x => x.textContent.trim().toLowerCase() === t); if (b) { b.click(); await sleep(1500); } else throw new Error('no tab ' + t); }
