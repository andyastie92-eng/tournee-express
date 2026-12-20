// Keep the full-screen map shell tidy while the game modules prepare the UI.
const message=document.getElementById('game-loading-message');
const loading=()=>document.body.classList.contains('is-loading');
const failed=()=>{if(loading())message.textContent='Le chargement a été interrompu. Tu peux recharger le jeu.';};
window.addEventListener('error',failed);
window.addEventListener('unhandledrejection',failed);
setTimeout(()=>{if(loading())message.textContent='La préparation prend un peu de temps. Tu peux patienter ou recharger le jeu.';},20000);
