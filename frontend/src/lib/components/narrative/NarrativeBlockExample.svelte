<script lang="ts">
  import { NarrativeBlock } from './index';
  import type { Narrative } from '../../../shared-types';
  
  // Props pour l'exemple
  export let sourceType: 'solution-matrix' | 'cvp' = 'solution-matrix';
  export let sourceId: string = 'example-id';
  export let sourceName: string = 'Exemple de Solution Matrix';
  
  // Callbacks d'exemple
  function handleNarrativeGenerated(narrative: Narrative) {
    console.log('Narrative généré:', narrative);
    // Vous pouvez ajouter ici une notification ou une autre action
  }
  
  function handleNarrativeUpdated(narrative: Narrative) {
    console.log('Narrative mis à jour:', narrative);
    // Vous pouvez ajouter ici une notification ou une autre action
  }
  
  function handleNarrativeDeleted() {
    console.log('Narrative supprimé');
    // Vous pouvez ajouter ici une notification ou une autre action
  }
</script>

<div class="p-4">
  <h1 class="text-2xl font-bold mb-4">Exemple d'utilisation du composant NarrativeBlock</h1>
  
  <div class="mb-4">
    <label class="form-control">
      <span class="label">Type de source</span>
      <select class="select select-bordered" bind:value={sourceType}>
        <option value="solution-matrix">Matrice de Solutions</option>
        <option value="cvp">CVP</option>
      </select>
    </label>
  </div>
  
  <div class="mb-4">
    <label class="form-control">
      <span class="label">ID de la source</span>
      <input type="text" class="input input-bordered" bind:value={sourceId} />
    </label>
  </div>
  
  <div class="mb-4">
    <label class="form-control">
      <span class="label">Nom de la source</span>
      <input type="text" class="input input-bordered" bind:value={sourceName} />
    </label>
  </div>
  
  <div class="border-t border-gray-200 pt-4 mt-4">
    <NarrativeBlock 
      {sourceType}
      {sourceId}
      {sourceName}
      onNarrativeGenerated={handleNarrativeGenerated}
      onNarrativeUpdated={handleNarrativeUpdated}
      onNarrativeDeleted={handleNarrativeDeleted}
    />
  </div>
</div>