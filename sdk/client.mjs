// Node.js 18+ client; no dependencies.
export class SwarmClient {
 constructor(token){if(!token)throw Error('Token requerido');this.token=token;}
 async request(path,body){const r=await fetch('http://127.0.0.1:8040/api/v1/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||`HTTP ${r.status}`);return d.data;}
 status(){return this.request('status')} agents(){return this.request('agents')} agent(id){return this.request('agents/'+encodeURIComponent(id))} world(){return this.request('world')} step(count=1){return this.request('step',{count})} event(text,severity=.5,place=null){return this.request('event',{text,severity,place})}
 revision(){return this.request('revision')} snapshot(){return this.request('snapshot')} replace(revision,state){return this.request('replace',{revision,state})} research(kind,hours=24,seeds=[404,405,406]){return this.request('research',{kind,hours,seeds})} checkpoints(){return this.request('checkpoints')} checkpoint(revision,label){return this.request('checkpoint',{revision,label})} restore(revision,id){return this.request('restore',{revision,id})} deleteCheckpoint(revision,id){return this.request('deleteCheckpoint',{revision,id})}
}
