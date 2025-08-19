<script>
  import Icon from '$lib/components/ui/Icon.svelte';
  
  const testIcons = [
    'plus', 'refresh', 'x', 'chevron-right', 'home', 'users', 'pencil', 
    'trash', 'check', 'warning', 'document', 'calendar', 'search'
  ];
</script>

<div class="container mx-auto p-8">
  <h1 class="text-3xl font-bold mb-8">Test des Icônes Bootstrap</h1>
  
  <div class="grid grid-cols-4 gap-6">
    {#each testIcons as iconName}
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body items-center text-center">
          <Icon name={iconName} size="xl" className="text-primary mb-2" />
          <h2 class="card-title text-sm">{iconName}</h2>
          <p class="text-xs opacity-70">
            <code>&lt;Icon name="{iconName}" /&gt;</code>
          </p>
        </div>
      </div>
    {/each}
  </div>
  
  <div class="mt-12">
    <h2 class="text-2xl font-bold mb-4">Test des Tailles</h2>
    <div class="flex items-center gap-4">
      <div class="text-center">
        <Icon name="star" size="xs" />
        <p class="text-xs mt-1">xs</p>
      </div>
      <div class="text-center">
        <Icon name="star" size="sm" />
        <p class="text-xs mt-1">sm</p>
      </div>
      <div class="text-center">
        <Icon name="star" size="md" />
        <p class="text-xs mt-1">md</p>
      </div>
      <div class="text-center">
        <Icon name="star" size="lg" />
        <p class="text-xs mt-1">lg</p>
      </div>
      <div class="text-center">
        <Icon name="star" size="xl" />
        <p class="text-xs mt-1">xl</p>
      </div>
      <div class="text-center">
        <Icon name="star" size="2xl" />
        <p class="text-xs mt-1">2xl</p>
      </div>
    </div>
  </div>
  
  <div class="mt-12">
    <h2 class="text-2xl font-bold mb-4">Test Direct Bootstrap Icons</h2>
    <div class="flex items-center gap-4">
      <i class="bi bi-house text-2xl text-primary"></i>
      <i class="bi bi-pencil text-2xl text-secondary"></i>
      <i class="bi bi-trash text-2xl text-error"></i>
      <i class="bi bi-check-circle text-2xl text-success"></i>
    </div>
    <p class="text-sm mt-2 opacity-70">
      Si vous voyez des icônes ci-dessus, Bootstrap Icons fonctionne !
    </p>
  </div>
</div>