<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let votes: number = 0;
  export let readonly: boolean = false;
  export let disabled: boolean = false;

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    vote: void;
  }>();

  function handleVote() {
    if (readonly || disabled) return;
    dispatch('vote');
  }

  // Déterminer la couleur en fonction du nombre de votes
  $: voteClass = votes > 0 ? 'text-primary' : 'text-gray-400';
  $: buttonClass = readonly 
    ? 'cursor-default' 
    : disabled 
      ? 'cursor-not-allowed opacity-50' 
      : 'cursor-pointer hover:bg-primary/10 hover:text-primary';
</script>

<button
  class="flex items-center gap-1 p-1 rounded transition-colors {buttonClass}"
  on:click={handleVote}
  {disabled}
  title={readonly ? `${votes} vote${votes !== 1 ? 's' : ''}` : `Voter (${votes} vote${votes !== 1 ? 's' : ''})`}
>
  <Icon 
    name="thumb-up" 
    size="sm" 
    className="{voteClass} transition-colors"
  />
  <span class="text-sm font-medium {voteClass}">{votes}</span>
</button>