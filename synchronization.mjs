// Three-way comparison: never silently replace concurrent changes.
export function syncDecision(base,local,remote){const dirty=local!==base.state;const changed=remote.revision!==base.revision;if(dirty&&changed)return 'conflict';if(dirty)return 'push';if(changed)return 'pull';return 'idle';}
