import assert from 'node:assert/strict';
import {createWorld,template,importWorld} from './studio.mjs';
for(const kind of ['fantasy','scifi','city','village','community','crisis']){const s=template(kind);for(let i=0;i<24;i++)s.step(false);assert.deepEqual(importWorld(JSON.stringify(s.snapshot())).snapshot(),s.snapshot());}
const a=createWorld({count:1000,seed:42,prefix:'NPC'});assert.equal(a.agents.length,1000);assert.deepEqual(a.snapshot(),createWorld({count:1000,seed:42,prefix:'NPC'}).snapshot());assert.throws(()=>createWorld({count:1001}));assert.throws(()=>createWorld({seed:-1}));assert.throws(()=>createWorld({prefix:' '}));console.log('OK: 6 templates, 1000 NPCs, deterministic creation and validated restoration');
