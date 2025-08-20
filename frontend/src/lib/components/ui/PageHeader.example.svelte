<!--
  Exemples d'utilisation du composant PageHeader
  
  Démontre les différents cas d'usage avec et sans breadcrumb,
  sous-titre, et différents contextes d'actions.
-->
<script lang="ts">
  import PageHeader from './PageHeader.svelte';
  import type { ActionConfig } from './ActionBar/types.js';

  // Exemple 1: Page de liste avec breadcrumb
  const listBreadcrumb = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Business Plans', href: '/dashboard/business-plan' }
  ];

  const listActions: ActionConfig[] = [
    {
      type: 'back',
      tooltip: 'Retour au dashboard',
      onClick: () => console.log('Retour')
    },
    {
      type: 'create',
      tooltip: 'Créer un nouveau business plan',
      onClick: () => console.log('Créer')
    }
  ];

  // Exemple 2: Page de détails avec actions complètes
  const detailBreadcrumb = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Business Plans', href: '/dashboard/business-plan' },
    { label: 'Mon Business Plan' }
  ];

  const detailActions: ActionConfig[] = [
    {
      type: 'delete',
      tooltip: 'Supprimer ce business plan',
      onClick: () => console.log('Supprimer')
    },
    {
      type: 'edit',
      tooltip: 'Modifier ce business plan',
      onClick: () => console.log('Modifier')
    },
    {
      type: 'back',
      tooltip: 'Retour à la liste',
      onClick: () => console.log('Retour')
    }
  ];

  // Exemple 3: Page d'édition simple
  let saveLoading = false;
  
  const editActions: ActionConfig[] = [
    {
      type: 'cancel',
      tooltip: 'Annuler les modifications',
      onClick: () => console.log('Annuler')
    },
    {
      type: 'save',
      tooltip: 'Sauvegarder les modifications',
      onClick: async () => {
        saveLoading = true;
        // Simulation d'une sauvegarde
        await new Promise(resolve => setTimeout(resolve, 2000));
        saveLoading = false;
      },
      loading: saveLoading
    }
  ];

  // Exemple 4: Page d'édition avancée (sauvegarde automatique)
  const advancedEditActions: ActionConfig[] = [
    {
      type: 'back',
      tooltip: 'Retour aux détails',
      onClick: () => console.log('Retour')
    }
  ];
</script>

<div class="space-y-8">
  <h2 class="text-2xl font-bold mb-6">Exemples PageHeader</h2>

  <!-- Exemple 1: Contexte Liste -->
  <div>
    <h3 class="text-lg font-semibold mb-4">1. Contexte Liste</h3>
    <PageHeader
      title="Business Plans"
      subtitle="Gérez vos plans d'affaires"
      breadcrumbItems={listBreadcrumb}
      actions={listActions}
    />
  </div>

  <!-- Exemple 2: Contexte Détails -->
  <div>
    <h3 class="text-lg font-semibold mb-4">2. Contexte Détails</h3>
    <PageHeader
      title="Mon Business Plan"
      subtitle="Créé le 15 janvier 2024"
      breadcrumbItems={detailBreadcrumb}
      actions={detailActions}
    />
  </div>

  <!-- Exemple 3: Contexte Édition Simple -->
  <div>
    <h3 class="text-lg font-semibold mb-4">3. Contexte Édition Simple</h3>
    <PageHeader
      title="Modifier le Business Plan"
      actions={editActions}
    />
  </div>

  <!-- Exemple 4: Contexte Édition Avancée -->
  <div>
    <h3 class="text-lg font-semibold mb-4">4. Contexte Édition Avancée</h3>
    <PageHeader
      title="Édition Avancée - SWOT"
      subtitle="Sauvegarde automatique activée"
      actions={advancedEditActions}
    />
  </div>

  <!-- Exemple 5: Sans actions -->
  <div>
    <h3 class="text-lg font-semibold mb-4">5. Sans Actions</h3>
    <PageHeader
      title="Page de Consultation"
      subtitle="Aucune action disponible"
    />
  </div>

  <!-- Exemple 6: Titre seul -->
  <div>
    <h3 class="text-lg font-semibold mb-4">6. Titre Seul</h3>
    <PageHeader
      title="Page Simple"
    />
  </div>
</div>