// Halima Yusuf has just been issued a temporary password by HR (POST /admin/employees/:id/reset-temporary-password).
type('input[type=email]', 'halima.yusuf@ebonycrest.example');
type('input[placeholder="••••••••"]', 'ZenHR-30cd7d1f');
click('sign in');
await sleep(2500);
