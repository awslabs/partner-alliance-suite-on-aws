<script lang="ts">
  import Icon from './Icon.svelte';

  export let message: string;
  export let type: 'error' | 'warning' | 'info' = 'error';
</script>

<div class="alert alert-{type}">
  <Icon name="alert-circle" className="w-5 h-5" />
  <span>{message}</span>
</div>