import {SwarmClient} from '../sdk/client.mjs';
const s=new SwarmClient(process.env.SWARM_TOKEN);console.log(await s.event('Se oyen campanas en el bosque',.7,'bosque'));console.log(await s.step(6));console.table(await s.agents());
