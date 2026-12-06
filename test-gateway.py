"""Gateway contracts exercised with fake transport, never real credentials or paid requests."""
import unittest
from cloud_gateway import config,execute,CallBudget,GatewayError,build_request,MAX_OUTPUT_TOKENS,parse_response,public_config
ENV={'SWARM_ENABLE_CLOUD':'1','OPENAI_API_KEY':'fixture-openai','SWARM_OPENAI_MODELS':'gpt-fixture',
     'ANTHROPIC_API_KEY':'fixture-claude','SWARM_ANTHROPIC_MODELS':'claude-fixture',
     'GEMINI_API_KEY':'fixture-gemini','SWARM_GEMINI_MODELS':'gemini-fixture'}
RESPONSES={
 'openai':{'status':'completed','output':[{'type':'reasoning','summary':[]},{'type':'message','content':[{'type':'output_text','text':'OpenAI analysis'}]}],'usage':{'input_tokens':100,'output_tokens':20,'total_tokens':120}},
 'anthropic':{'content':[{'type':'thinking','thinking':'private'},{'type':'text','text':'Claude analysis'}],'stop_reason':'end_turn','usage':{'input_tokens':80,'output_tokens':30,'cache_read_input_tokens':5}},
 'gemini':{'candidates':[{'content':{'parts':[{'thought':True,'text':'private'},{'text':'Gemini analysis'}]},'finishReason':'STOP'}],'usageMetadata':{'promptTokenCount':90,'candidatesTokenCount':25,'thoughtsTokenCount':10,'totalTokenCount':125}}
}
class GatewayTests(unittest.TestCase):
 def test_opt_in_and_allowlists(self):
    self.assertEqual(config({**ENV,'SWARM_ENABLE_CLOUD':'0'}),{})
    self.assertEqual(config({**ENV,'SWARM_GEMINI_MODELS':'../../bad'}) .keys(),{'openai','anthropic'})
    with self.assertRaises(GatewayError):execute('openai','not-approved','s','p',env=ENV,send=lambda *x:self.fail('Unexpected transport'))
 def test_protocols(self):
    budget=CallBudget(3)
    for provider,model,host in [('openai','gpt-fixture','https://api.openai.com/v1/responses'),('anthropic','claude-fixture','https://api.anthropic.com/v1/messages'),('gemini','gemini-fixture','https://generativelanguage.googleapis.com/v1beta/models/gemini-fixture:generateContent')]:
        def send(url,headers,body):
            self.assertEqual(url,host);self.assertNotIn('tools',body)
            self.assertIn('fixture-',str(headers));self.assertNotIn('fixture-openai',str(body))
            if provider=='openai':self.assertFalse(body['store']);self.assertEqual(body['max_output_tokens'],MAX_OUTPUT_TOKENS)
            if provider=='anthropic':self.assertEqual(body['max_tokens'],MAX_OUTPUT_TOKENS)
            if provider=='gemini':self.assertEqual(body['generationConfig']['maxOutputTokens'],MAX_OUTPUT_TOKENS)
            return RESPONSES[provider]
        r=execute(provider,model,'system','prompt',env=ENV,budget=budget,send=send)
        self.assertIn('analysis',r['text']);self.assertNotIn('private',r['text']);self.assertIn('input',r['usage']);self.assertFalse(r['truncated'])
        self.assertNotIn('fixture-openai',str(r))
    with self.assertRaises(GatewayError) as e:execute('openai','gpt-fixture','s','p',env=ENV,budget=budget,send=lambda *x:self.fail('Budget bypass'))
    self.assertEqual(e.exception.status,429)
 def test_failure_counts_attempt(self):
    budget=CallBudget(1)
    def fail(*args):raise OSError('secret upstream message')
    with self.assertRaises(GatewayError) as e:execute('openai','gpt-fixture','s','p',env=ENV,budget=budget,send=fail)
    self.assertNotIn('secret',str(e.exception));self.assertEqual(budget.remaining(),0)
 def test_truncation_and_invalid_response(self):
    r=parse_response('openai',{'status':'incomplete','output':[{'type':'message','content':[{'type':'output_text','text':'x'*5100}]}]})
    self.assertTrue(r['truncated']);self.assertEqual(len(r['text']),5000);self.assertIsNone(r['usage'])
    with self.assertRaises(GatewayError):parse_response('gemini',{'candidates':[]})
    with self.assertRaises(GatewayError):parse_response('openai',{'status':'completed','output':[]})
if __name__=='__main__':unittest.main()
