click('pipeline');
await sleep(2000);
const el = [...document.querySelectorAll('h4')].find(e => /Ifeanyi Okoro/.test(e.textContent));
if (!el) throw new Error('card not found'); el.click();
await sleep(2500);
click('evaluation');
await sleep(1800);
