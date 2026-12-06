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
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{status.textContent='Recursos offline preparados. Los datos se guardan en este navegador.';}).catch(()=>{status.textContent='Modo web · caché offline no disponible. Puedes seguir utilizando la aplicación.';});
}

/* Presentation preferences: independent of simulation saves and safe with denied storage. */
export const appearancePalettes=Object.freeze(['dark','light','cyber','forest','amber','ocean']);
export const appearanceStyles=Object.freeze(['glass','solid','terminal']);
export function normalizeAppearance(value={}){
 const v=value&&typeof value==='object'?value:{};
 return {palette:appearancePalettes.includes(v.palette)?v.palette:'dark',surface:appearanceStyles.includes(v.surface)?v.surface:'glass',motion:v.motion==='reduced'?'reduced':'auto'};
}
export function configureAppearance(){
 const root=document.documentElement,byId=id=>document.getElementById(id);
 const palette=byId('palette'),surface=byId('surfaceStyle'),motion=byId('motionStyle'),toggle=byId('theme');
 const key=localKey('swarm404-appearance');let prefs=normalizeAppearance();
 try{const saved=localStorage.getItem(key);prefs=normalizeAppearance(saved?JSON.parse(saved):{palette:localStorage.getItem(localKey('swarm404-theme'))});}catch{}
 function apply(next){
  prefs=normalizeAppearance(next);root.dataset.palette=prefs.palette;root.dataset.surface=prefs.surface;root.dataset.motion=prefs.motion;
  root.classList.toggle('light',prefs.palette==='light');
  if(palette)palette.value=prefs.palette;if(surface)surface.value=prefs.surface;if(motion)motion.value=prefs.motion;
  if(toggle)toggle.setAttribute('aria-pressed',String(prefs.palette==='light'));
  try{localStorage.setItem(key,JSON.stringify(prefs));localStorage.setItem(localKey('swarm404-theme'),prefs.palette==='light'?'light':'dark');}catch{}
 }
 if(palette)palette.addEventListener('change',()=>apply({...prefs,palette:palette.value}));
 if(surface)surface.addEventListener('change',()=>apply({...prefs,surface:surface.value}));
 if(motion)motion.addEventListener('change',()=>apply({...prefs,motion:motion.value}));
 if(toggle)toggle.onclick=()=>apply({...prefs,palette:prefs.palette==='light'?'dark':'light'});
 apply(prefs);
}
