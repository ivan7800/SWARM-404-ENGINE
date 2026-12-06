"""Local SWARM SDK; Python standard library only."""
import json
from urllib.request import Request, build_opener, ProxyHandler
class SwarmClient:
    def __init__(self, token):
        if not token: raise ValueError('Token requerido')
        self.token=token
    def request(self,path,body=None):
        req=Request('http://127.0.0.1:8040/api/v1/'+path, data=None if body is None else json.dumps(body).encode(),headers={'Authorization':'Bearer '+self.token,'Content-Type':'application/json'})
        with build_opener(ProxyHandler({})).open(req,timeout=30) as r: return json.load(r)['data']
    def status(self): return self.request('status')
    def agents(self): return self.request('agents')
    def agent(self,id): return self.request('agents/'+str(int(id)))
    def world(self): return self.request('world')
    def step(self,count=1): return self.request('step',{'count':count})
    def event(self,text,severity=.5,place=None): return self.request('event',dict(text=text,severity=severity,place=place))
    def revision(self): return self.request('revision')
    def snapshot(self): return self.request('snapshot')
    def replace(self,revision,state): return self.request('replace',dict(revision=revision,state=state))
    def research(self,kind,hours=24,seeds=(404,405,406)): return self.request('research',dict(kind=kind,hours=hours,seeds=list(seeds)))
    def checkpoints(self): return self.request('checkpoints')
    def checkpoint(self,revision,label): return self.request('checkpoint',dict(revision=revision,label=label))
    def restore(self,revision,id): return self.request('restore',dict(revision=revision,id=id))
    def delete_checkpoint(self,revision,id): return self.request('deleteCheckpoint',dict(revision=revision,id=id))
