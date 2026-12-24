// Opens the game you were last in: the manager's, or a player's career (gaam.mode, set by the buttons that switch between them).
let mode = ''; try { mode = localStorage.getItem('gaam.mode') || ''; } catch {}
if (mode === 'pro') import('./proapp.js?v=20261224125137'); else import('./app.js?v=20261224125137');
