// The Pages build explicitly marks its documents. No remote API discovery or credentials.
export const webEdition=typeof document!=='undefined'&&document.documentElement.dataset.edition==='web';
export const localKey=key=>webEdition?`swarm404-web:${location.pathname.replace(/[^/]*$/,'')}:${key}`:key;
export function configureWeb(){
 if(!webEdition)return;
 const status=document.getElementById('pwaStatus'),install=document.getElementById('installPwa');
 let prompt=null;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;if(install)install.hidden=false;});
 if(install)install.onclick=async()=>{if(!prompt)return;try{await prompt.prompt();await prompt.userChoice;}finally{prompt=null;install.hidden=true;}};
 window.addEventListener('appinstalled',()=>{if(install)install.hidden=true;});
 if(!status)return;
 if(!('serviceWorker' in navigator)||!window.isSecureContext){status.textContent='Modo web · instalación offline requiere HTTPS o localhost.';return;}
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{status.textContent='Recursos offline preparados. Los datos se guardan en este navegador.';}).catch(()=>{status.textContent='Modo web · caché offline no disponible. Puedes seguir utilizando la aplicación.';});
}
