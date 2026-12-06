import assert from 'node:assert/strict';
import {WORKFLOWS,workflowSpec,workflowSteps,workflowManifest} from './workflows.mjs';
assert.equal(Object.keys(WORKFLOWS).length,5);
for(const k of Object.keys(WORKFLOWS)){
 const spec=workflowSpec(k);assert.ok(spec.goal.length>50);assert.ok(['games','code','systems'].includes(spec.mode));
 const steps=workflowSteps(k,{});assert.equal(steps[0].state,'pending');assert.equal(steps.at(-1).state,'manual');
 assert.equal(steps.some(x=>x.id==='inventory'),spec.repository);
}
assert.throws(()=>workflowSpec('__proto__'));
const state={defined:true,inventory:true,audit:true,auditPartial:true,evidence:2,verifications:1,teamStarted:true,completedRoles:2,repository:'demo/project',commit:'a'.repeat(40)};
const manifest=workflowManifest('game',state);
assert.equal(manifest.steps.find(x=>x.id==='audit').state,'partial');
assert.equal(manifest.steps.find(x=>x.id==='team').state,'partial');
assert.equal(manifest.steps.find(x=>x.id==='verify').state,'ready');
assert.equal(manifest.commit,state.commit);
assert.equal(manifest.evidenceCount,2);
assert.equal(workflowSteps('game',{...state,teamComplete:true,auditPartial:false}).find(x=>x.id==='team').state,'ready');
assert.equal(workflowSteps('systems',state).some(x=>x.id==='audit'),false);
console.log('OK: five guided workflows, artifact-based status, partial coverage and manual release boundary');
