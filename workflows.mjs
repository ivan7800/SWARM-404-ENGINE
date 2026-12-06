// Guided foreground workflows, not unattended execution.
export const WORKFLOWS=Object.freeze({
 game:{title:'Auditoría de videojuego',mode:'games',repository:true,goal:'Evalúa jugabilidad, estabilidad, controles, rendimiento y criterios de aceptación. Distingue hallazgos observados de hipótesis. No declares pruebas ejecutadas sin evidencia.'},
 code:{title:'Revisión técnica de código',mode:'code',repository:true,goal:'Revisa arquitectura, mantenibilidad y errores potenciales. Contrasta cada propuesta con evidencias y define pruebas reproducibles.'},
 security:{title:'Revisión de seguridad',mode:'code',repository:true,goal:'Prioriza riesgos y controles defensivos. Verifica cada candidato en contexto, distingue vulnerabilidad demostrada de alerta heurística y propone mitigaciones.'},
 systems:{title:'Diagnóstico de incidencia IT',mode:'systems',repository:false,goal:'Identifica causa raíz a partir de logs y configuración. Propón comprobaciones no destructivas, criterios de validación y reversión. No inventes resultados.'},
 release:{title:'Preparación de publicación',mode:'games',repository:true,goal:'Prepara una decisión de publicación basada en cobertura, pruebas y riesgos pendientes. Separa aceptación automatizada, pruebas manuales y límites. No publiques ni certifiques automáticamente.'}
});
export function workflowSpec(kind){
 if(!Object.hasOwn(WORKFLOWS,kind))throw Error('Flujo no válido');
 return {...WORKFLOWS[kind]};
}
export function workflowSteps(kind,state){
 const w=workflowSpec(kind),s=state??{},steps=[{id:'define',label:'Definir objetivo',state:s.defined?'ready':'pending'}];
 if(w.repository){
  steps.push({id:'inventory',label:'Fijar repositorio y commit',state:s.inventory?'ready':'pending'});
  steps.push({id:'audit',label:'Auditoría estática',state:s.audit?(s.auditPartial?'partial':'ready'):'pending'});
 }
 steps.push({id:'evidence',label:'Seleccionar evidencias',state:s.evidence?'ready':'pending'});
 steps.push({id:'verify',label:'Verificaciones técnicas (opcional)',state:s.verifications?'ready':'optional'});
 steps.push({id:'team',label:'Revisión de especialistas',state:s.teamComplete?'ready':s.teamStarted?'partial':'pending'});
 steps.push({id:'archive',label:'Revisar y exportar resultados',state:'manual'});
 return steps;
}
export function workflowManifest(kind,state){
 const spec=workflowSpec(kind);
 return {format:'swarm-workflow-status-v1',workflow:kind,title:spec.title,steps:workflowSteps(kind,state),repository:state.repository??null,commit:state.commit??null,evidenceCount:state.evidence??0,verificationCount:state.verifications??0,completedRoles:state.completedRoles??0,method:'Estado de artefactos disponibles, no certificación, aprobación ni ejecución de pruebas. Exportación manual; no automatización desatendida.'};
}
