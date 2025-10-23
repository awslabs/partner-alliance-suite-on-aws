<!--
  Exemples d'utilisation du composant PageHeader
  
  Démontre les différents cas d'usage avec et sans breadcrumb,
  sous-titre, et différents contextes d'actions.
-->
<script lang="ts">
  import PageHeader from "./PageHeader.svelte";
  import type { ActionConfig } from "./ActionBar/types.js";
  import { _, t } from "$lib/i18n";

  // Exemple 1: Page de liste avec breadcrumb
  const listBreadcrumb = [
    { label: "Dashboard", href: "/dashboard" },
    {
      label: $t("navigation.plan.businessPlans"),
      href: "/dashboard/business-plan",
    },
  ];

  const listActions: ActionConfig[] = [
    {
      type: "back",
      tooltip: $t("actions.retourAuDashboard"),
      onClick: () => console.log($_("common.actions.back")),
    },
    {
      type: "create",
      tooltip: $t("actions.creerUnNouveauBusinessPlan"),
      onClick: () => console.log($_("common.actions.create")),
    },
  ];

  // Exemple 2: Page de détails avec actions complètes
  const detailBreadcrumb = [
    { label: "Dashboard", href: "/dashboard" },
    {
      label: $t("domains.dashboard.metrics.businessPlans.title"),
      href: "/dashboard/business-plan",
    },
    { label: $t("domains.monBusinessPlan") },
  ];

  const detailActions: ActionConfig[] = [
    {
      type: "delete",
      tooltip: $t("actions.supprimerCeBusinessPlan"),
      onClick: () => console.log($_("common.actions.delete")),
    },
    {
      type: "edit",
      tooltip: $t("actions.modifierCeBusinessPlan"),
      onClick: () => console.log($_("common.actions.edit")),
    },
    {
      type: "back",
      tooltip: $t("actions.retourALaListe"),
      onClick: () => console.log("Retour"),
    },
  ];

  // Exemple 3: Page d'édition simple
  let saveLoading: boolean = false;

  const editActions: ActionConfig[] = [
    {
      type: "cancel",
      tooltip: $_("domains.common.general.annulerLesModifications"),
      onClick: () => console.log($_("common.actions.cancel")),
    },
    {
      type: "save",
      tooltip: $t("actions.sauvegarderLesModifications"),
      onClick: async () => {
        saveLoading = true;
        // Simulation d'une sauvegarde
        await new Promise((resolve) => setTimeout(resolve, 2000));
        saveLoading = false;
      },
      loading: saveLoading,
    },
  ];

  // Exemple 4: Page d'édition avancée (sauvegarde automatique)
  const advancedEditActions: ActionConfig[] = [
    {
      type: "back",
      tooltip: $t("actions.retourAuxDetails"),
      onClick: () => console.log("Retour"),
    },
  ];

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];
</script>

<div class="space-y-8">
  <h2 class="text-2xl font-bold mb-6">Exemples PageHeader</h2>

  <!-- Exemple 1: Contexte Liste -->
  <div>
    <h3 class="text-lg font-semibold mb-4">1. Contexte Liste</h3>
    <PageHeader
      title={$t("navigation.plan.businessPlans")}
      subtitle={$t("common.gerezVosPlansDAffaires")}
      breadcrumbItems={listBreadcrumb}
      actions={listActions}
    />
  </div>

  <!-- Exemple 2: Contexte Détails -->
  <div>
    <h3 class="text-lg font-semibold mb-4">2. Contexte Détails</h3>
    <PageHeader
      title={$t("domains.monBusinessPlan")}
      subtitle={$t("common.creeLe15Janvier2024")}
      breadcrumbItems={detailBreadcrumb}
      actions={detailActions}
    />
  </div>

  <!-- Exemple 3: Contexte Édition Simple -->
  <div>
    <h3 class="text-lg font-semibold mb-4">3. Contexte Édition Simple</h3>
    <PageHeader
      title={$t("actions.modifierLeBusinessPlan")}
      actions={editActions}
    />
  </div>

  <!-- Exemple 4: Contexte Édition Avancée -->
  <div>
    <h3 class="text-lg font-semibold mb-4">4. Contexte Édition Avancée</h3>
    <PageHeader
      title={$t("domains.editionAvanceeSwot")}
      subtitle={$t("common.sauvegardeAutomatiqueActivee")}
      actions={advancedEditActions}
    />
  </div>

  <!-- Exemple 5: Sans actions -->
  <div>
    <h3 class="text-lg font-semibold mb-4">5. Sans Actions</h3>
    <PageHeader
      title={$_("domains.common.general.pageDeConsultation")}
      subtitle={$t("states.aucuneActionDisponible")}
    />
  </div>

  <!-- Exemple 6: Titre seul -->
  <div>
    <h3 class="text-lg font-semibold mb-4">6. Titre Seul</h3>
    <PageHeader title={$_("domains.common.general.pageSimple")} />
  </div>
</div>
