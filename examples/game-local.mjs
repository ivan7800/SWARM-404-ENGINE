import {mysteryDemo,GameSession,positions3D} from '../game-sdk.mjs';
const game=mysteryDemo();const first=game.view().cases[0];
const witnesses=game.nearby().filter(id=>id!==first.subject).slice(0,2);
for(const id of witnesses){console.log((await game.talk(id,'¿Qué sabes?')).text);game.interview(first.id,id);}
console.log('Final:',game.resolve(first.id,'reconcile').ending);
game.gift(witnesses[0]);game.travel('mercado');game.wait(2);
const restored=GameSession.restore(game.save());console.log('Hora restaurada:',restored.view().tick);console.table(positions3D(restored.view(),{scale:.1}));
