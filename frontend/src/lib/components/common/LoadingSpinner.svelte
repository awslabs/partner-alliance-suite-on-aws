<script lang="ts">
  export let size: 'sm' | 'md' | 'lg' = 'md';
  export let color: string = '#007bff';
  export let text: string = '';
</script>

<div class="loading-spinner" class:size-sm={size === 'sm'} class:size-lg={size === 'lg'}>
  <div class="spinner" style="border-top-color: {color}"></div>
  {#if text}
    <span class="loading-text">{text}</span>
  {/if}
</div>

<style>
  .loading-spinner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }

  .spinner {
    width: 2rem;
    height: 2rem;
    border: 3px solid #f3f3f3;
    border-top: 3px solid #007bff;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  .size-sm .spinner {
    width: 1rem;
    height: 1rem;
    border-width: 2px;
  }

  .size-lg .spinner {
    width: 3rem;
    height: 3rem;
    border-width: 4px;
  }

  .loading-text {
    font-size: 0.875rem;
    color: #6c757d;
    text-align: center;
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
</style>