"""Opt-in cloud gateway. Fixed HTTPS destinations, environment-only credentials, no tools or retries."""
import json, os, re, threading, urllib.request, urllib.error
from urllib.parse import quote

PROVIDERS={
    'openai':('OPENAI_API_KEY','SWARM_OPENAI_MODELS','OpenAI'),
    'anthropic':('ANTHROPIC_API_KEY','SWARM_ANTHROPIC_MODELS','Claude'),
    'gemini':('GEMINI_API_KEY','SWARM_GEMINI_MODELS','Gemini'),
}
MODEL=re.compile(r'[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}\Z')
MAX_OUTPUT_TOKENS=1400
MAX_RESPONSE_BYTES=2_000_000
class GatewayError(Exception):
    def __init__(self,status,message):
        super().__init__(message);self.status=status

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        raise urllib.error.HTTPError(req.full_url,code,'Redirection denied',headers,fp)

def config(env=None):
    env=os.environ if env is None else env
    enabled=env.get('SWARM_ENABLE_CLOUD')=='1'
    result={}
    if enabled:
        for provider,(keyvar,modelvar,label) in PROVIDERS.items():
            key=env.get(keyvar,'').strip()
            names=list(dict.fromkeys(x.strip() for x in env.get(modelvar,'').split(',') if MODEL.fullmatch(x.strip())))[:20]
            if key and len(key)<=8192 and '\n' not in key and '\r' not in key and names:
                result[provider]={'key':key,'models':names,'label':label}
    return result

def call_limit(env=None):
    env=os.environ if env is None else env
    try:return max(1,min(100,int(env.get('SWARM_CLOUD_CALL_LIMIT','12'))))
    except (ValueError,TypeError):return 12

class CallBudget:
    def __init__(self,limit):
        self.limit=limit;self.used=0;self.lock=threading.Lock()
    def reserve(self):
        with self.lock:
            if self.used>=self.limit:raise GatewayError(429,'Límite de solicitudes cloud de este proceso alcanzado.')
            self.used+=1
    def remaining(self):
        with self.lock:return self.limit-self.used
BUDGET=CallBudget(call_limit())

def public_config():
    return {'providers':[{'id':p,'label':c['label'],'models':c['models']} for p,c in config().items()],
            'cloudRemaining':BUDGET.remaining(),'cloudLimit':BUDGET.limit,'maxOutputTokens':MAX_OUTPUT_TOKENS}

def build_request(provider,model,system,prompt,key):
    common={'Content-Type':'application/json','Accept':'application/json'}
    if provider=='openai':
        return 'https://api.openai.com/v1/responses',{**common,'Authorization':'Bearer '+key},{'model':model,'instructions':system,'input':prompt,'max_output_tokens':MAX_OUTPUT_TOKENS,'store':False}
    if provider=='anthropic':
        return 'https://api.anthropic.com/v1/messages',{**common,'x-api-key':key,'anthropic-version':'2023-06-01'},{'model':model,'system':system,'messages':[{'role':'user','content':prompt}],'max_tokens':MAX_OUTPUT_TOKENS}
    if provider=='gemini':
        return 'https://generativelanguage.googleapis.com/v1beta/models/'+quote(model,safe='')+':generateContent',{**common,'x-goog-api-key':key},{'systemInstruction':{'parts':[{'text':system}]},'contents':[{'role':'user','parts':[{'text':prompt}]}],'generationConfig':{'maxOutputTokens':MAX_OUTPUT_TOKENS,'candidateCount':1}}
    raise GatewayError(400,'Proveedor no permitido.')

def transport(url,headers,body):
    request=urllib.request.Request(url,data=json.dumps(body,ensure_ascii=False).encode('utf-8'),headers=headers,method='POST')
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()).open(request,timeout=120) as response:
            raw=response.read(MAX_RESPONSE_BYTES+1)
            if len(raw)>MAX_RESPONSE_BYTES:raise GatewayError(503,'Respuesta del proveedor demasiado grande.')
            return json.loads(raw)
    except urllib.error.HTTPError as e:
        code=e.code
        # Never return upstream bodies or exception strings: they may contain secrets or submitted data.
        e.close()
        if code in (401,403):raise GatewayError(503,'Proveedor rechazó la autenticación o permisos.')
        if code==429:raise GatewayError(429,'Proveedor limitó la cuota o frecuencia.')
        if code in (400,404,422):raise GatewayError(503,'Proveedor rechazó el modelo, contexto o parámetros.')
        raise GatewayError(503,'Proveedor no disponible o redirección rechazada.')
    except (OSError,ValueError,urllib.error.URLError):raise GatewayError(503,'Error de conexión o respuesta del proveedor.')

def count(value):
    return value if type(value) is int and 0<=value<=1000000000 else None

def usage_fields(**values):
    return {k:n for k,v in values.items() if (n:=count(v)) is not None}

def parse_response(provider,r):
    if not isinstance(r,dict):raise GatewayError(503,'Respuesta del proveedor inválida.')
    if provider=='openai':
        text='\n'.join(part['text'] for item in r.get('output',[]) if isinstance(item,dict) and item.get('type')=='message' for part in item.get('content',[]) if isinstance(part,dict) and part.get('type')=='output_text' and isinstance(part.get('text'),str))
        u=r.get('usage') or {};usage=usage_fields(input=u.get('input_tokens'),output=u.get('output_tokens'),total=u.get('total_tokens'))
        truncated=r.get('status')=='incomplete'
        if r.get('status') not in ('completed','incomplete'):raise GatewayError(503,'El proveedor no completó la respuesta.')
    elif provider=='anthropic':
        text='\n'.join(p['text'] for p in r.get('content',[]) if isinstance(p,dict) and p.get('type')=='text' and isinstance(p.get('text'),str))
        u=r.get('usage') or {};usage=usage_fields(input=u.get('input_tokens'),output=u.get('output_tokens'),cacheRead=u.get('cache_read_input_tokens'),cacheWrite=u.get('cache_creation_input_tokens'))
        truncated=r.get('stop_reason')=='max_tokens'
    elif provider=='gemini':
        candidates=r.get('candidates') or []
        if not candidates:raise GatewayError(503,'El proveedor no devolvió candidatos de texto.')
        candidate=candidates[0]
        text='\n'.join(p['text'] for p in candidate.get('content',{}).get('parts',[]) if isinstance(p,dict) and not p.get('thought') and isinstance(p.get('text'),str))
        u=r.get('usageMetadata') or {};usage=usage_fields(input=u.get('promptTokenCount'),output=u.get('candidatesTokenCount'),total=u.get('totalTokenCount'),reasoning=u.get('thoughtsTokenCount'),cacheRead=u.get('cachedContentTokenCount'))
        truncated=candidate.get('finishReason')=='MAX_TOKENS'
    else:raise GatewayError(400,'Proveedor no permitido.')
    if not text.strip():raise GatewayError(503,'El proveedor no devolvió texto visible; revisa el modelo o el límite.')
    return {'text':text[:5000],'truncated':truncated or len(text)>5000,'usage':usage or None}

def execute(provider,model,system,prompt,*,env=None,budget=None,send=None):
    options=config(env);c=options.get(provider)
    if not c or not isinstance(model,str) or model not in c['models']:raise GatewayError(400,'Proveedor o modelo cloud no habilitado en el servidor.')
    budget=BUDGET if budget is None else budget
    url,headers,body=build_request(provider,model,system,prompt,c['key'])
    budget.reserve() # Counts attempts, including failures; no automatic retry.
    try:
        result=parse_response(provider,(transport if send is None else send)(url,headers,body))
    except GatewayError:raise
    except Exception:raise GatewayError(503,'Formato de respuesta del proveedor no compatible.')
    return {**result,'provider':provider,'model':model,'cloudRemaining':budget.remaining()}
