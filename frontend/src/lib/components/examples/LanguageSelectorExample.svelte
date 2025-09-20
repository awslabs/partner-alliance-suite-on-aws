<!--
  Exemple d'utilisation du sélecteur de langue
  Démontre toutes les fonctionnalités du système multi-langue
-->
<script lang="ts">
  import { onMount } from "svelte";
  import LanguageSelector from "$lib/components/i18n/LanguageSelector.svelte";
  import {
    isMultiLanguageReady,
    multiLanguageState,
    performanceMetrics,
    getMultiLanguageHealth,
    addMultiLanguageListener,
    removeMultiLanguageListener,
  } from "$lib/i18n/services/multi-language.service";
  import { _ } from "$lib/i18n";
  import Icon from "$lib/components/ui/Icon.svelte";
  import type { LanguageChangeEvent } from "$lib/i18n/services/language-preference.service";

  // État local
  let healthReport: any = null;
  let languageChangeLog: LanguageChangeEvent[] = [];
  let showDebugInfo = false;

  // Listener pour les changements de langue
  function handleLanguageChange(event: LanguageChangeEvent) {
    languageChangeLog = [event, ...languageChangeLog.slice(0, 9)]; // Garder les 10 derniers
    console.log("🌐 Changement de langue détecté:", event);
  }

  // Obtenir le rapport de santé
  function updateHealthReport() {
    try {
      healthReport = getMultiLanguageHealth();
    } catch (error) {
      console.error(
        "Erreur lors de la récupération du rapport de santé:",
        error,
      );
    }
  }

  onMount(() => {
    // Ajouter le listener
    addMultiLanguageListener(handleLanguageChange);

    // Mettre à jour le rapport de santé périodiquement
    updateHealthReport();
    const interval = setInterval(updateHealthReport, 5000);

    // Nettoyage
    return () => {
      removeMultiLanguageListener(handleLanguageChange);
      clearInterval(interval);
    };
  });

  // Fonction pour obtenir la couleur du statut
  function getStatusColor(status: string): string {
    switch (status) {
      case "healthy":
        return "text-success";
      case "degraded":
        return "text-warning";
      case "critical":
        return "text-error";
      default:
        return "text-base-content";
    }
  }

  // Fonction pour obtenir l'icône du statut
  function getStatusIcon(status: string): string {
    switch (status) {
      case "healthy":
        return "check-circle";
      case "degraded":
        return "exclamation-triangle";
      case "critical":
        return "x-circle";
      default:
        return "question-circle";
    }
  }
</script>

<div class="container mx-auto p-6 max-w-4xl">
  <div class="mb-8">
    <h1 class="text-3xl font-bold mb-4">
      {$_("examples.languageSelector.title")}
    </h1>
    <p class="text-base-content/70 mb-6">
      {$_("examples.languageSelector.description")}
    </p>
  </div>

  <!-- État du système -->
  <div class="card bg-base-100 shadow-xl mb-6">
    <div class="card-body">
      <h2 class="card-title flex items-center gap-2">
        <Icon name="gear" size="md" />
        {$_("examples.languageSelector.systemStatus")}

        {#if $isMultiLanguageReady}
          <div class="badge badge-success">
            <Icon name="check" size="xs" />
            Prêt
          </div>
        {:else}
          <div class="badge badge-warning">
            <Icon name="clock" size="xs" />
            Initialisation...
          </div>
        {/if}
      </h2>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <!-- État actuel -->
        <div class="stats shadow">
          <div class="stat">
            <div class="stat-figure text-primary">
              <Icon name="globe" size="lg" />
            </div>
            <div class="stat-title">Langue actuelle</div>
            <div class="stat-value text-primary">
              {$multiLanguageState.currentLocale.toUpperCase()}
            </div>
            <div class="stat-desc">
              {#if $multiLanguageState.fallbackMode}
                <span class="text-warning">Mode fallback actif</span>
              {:else}
                <span class="text-success">Fonctionnement normal</span>
              {/if}
            </div>
          </div>
        </div>

        <!-- Métriques de performance -->
        <div class="stats shadow">
          <div class="stat">
            <div class="stat-figure text-secondary">
              <Icon name="speedometer" size="lg" />
            </div>
            <div class="stat-title">Performance</div>
            <div class="stat-value text-secondary">
              {$performanceMetrics.initializationTime}ms
            </div>
            <div class="stat-desc">Temps d'initialisation</div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Sélecteurs de langue -->
  <div class="card bg-base-100 shadow-xl mb-6">
    <div class="card-body">
      <h2 class="card-title">
        <Icon name="translate" size="md" />
        {$_("examples.languageSelector.selectors")}
      </h2>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
        <!-- Variante Dropdown -->
        <div class="form-control">
          <div class="label">
            <span class="label-text font-semibold">Dropdown</span>
          </div>
          <LanguageSelector
            variant="dropdown"
            size="md"
            showFlags={true}
            showNames={true}
          />
          <div class="label">
            <span class="label-text-alt">Idéal pour les en-têtes</span>
          </div>
        </div>

        <!-- Variante Boutons -->
        <div class="form-control">
          <div class="label">
            <span class="label-text font-semibold">Boutons</span>
          </div>
          <LanguageSelector
            variant="buttons"
            size="md"
            showFlags={true}
            showNames={true}
          />
          <div class="label">
            <span class="label-text-alt">Pour les paramètres</span>
          </div>
        </div>

        <!-- Variante Compacte -->
        <div class="form-control">
          <div class="label">
            <span class="label-text font-semibold">Compacte</span>
          </div>
          <LanguageSelector
            variant="compact"
            size="sm"
            showFlags={true}
            showNames={false}
          />
          <div class="label">
            <span class="label-text-alt">Pour les espaces réduits</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Rapport de santé -->
  {#if healthReport}
    <div class="card bg-base-100 shadow-xl mb-6">
      <div class="card-body">
        <h2 class="card-title flex items-center gap-2">
          <Icon
            name={getStatusIcon(healthReport.overall)}
            size="md"
            className={getStatusColor(healthReport.overall)}
          />
          Rapport de santé
          <div
            class="badge {healthReport.overall === 'healthy'
              ? 'badge-success'
              : healthReport.overall === 'degraded'
                ? 'badge-warning'
                : 'badge-error'}"
          >
            {healthReport.overall}
          </div>
        </h2>

        <!-- Services -->
        <div class="grid grid-cols-2 md:grid-cols-5 gap-2 mt-4">
          {#each Object.entries(healthReport.services) as [service, status]}
            <div class="stat bg-base-200 rounded-lg p-3">
              <div class="stat-title text-xs">{service}</div>
              <div
                class="stat-value text-sm {status === 'ok'
                  ? 'text-success'
                  : status === 'warning'
                    ? 'text-warning'
                    : 'text-error'}"
              >
                <Icon
                  name={status === "ok"
                    ? "check"
                    : status === "warning"
                      ? "exclamation-triangle"
                      : "x"}
                  size="sm"
                />
              </div>
            </div>
          {/each}
        </div>

        <!-- Recommandations -->
        {#if healthReport.recommendations.length > 0}
          <div class="alert alert-warning mt-4">
            <Icon name="lightbulb" size="sm" />
            <div>
              <h3 class="font-bold">Recommandations</h3>
              <ul class="list-disc list-inside text-sm">
                {#each healthReport.recommendations as recommendation}
                  <li>{recommendation}</li>
                {/each}
              </ul>
            </div>
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Journal des changements -->
  <div class="card bg-base-100 shadow-xl mb-6">
    <div class="card-body">
      <div class="flex items-center justify-between">
        <h2 class="card-title">
          <Icon name="clock-history" size="md" />
          Journal des changements
        </h2>
        <button
          class="btn btn-ghost btn-sm"
          on:click={() => (languageChangeLog = [])}
        >
          <Icon name="trash" size="sm" />
          Effacer
        </button>
      </div>

      {#if languageChangeLog.length > 0}
        <div class="overflow-x-auto mt-4">
          <table class="table table-zebra">
            <thead>
              <tr>
                <th>Heure</th>
                <th>De</th>
                <th>Vers</th>
                <th>Source</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {#each languageChangeLog as event}
                <tr>
                  <td class="text-xs"
                    >{new Date(event.timestamp).toLocaleTimeString()}</td
                  >
                  <td>
                    <div class="badge badge-outline">
                      {event.from.toUpperCase()}
                    </div>
                  </td>
                  <td>
                    <div class="badge badge-primary">
                      {event.to.toUpperCase()}
                    </div>
                  </td>
                  <td>
                    <div
                      class="badge {event.source === 'user'
                        ? 'badge-info'
                        : 'badge-secondary'}"
                    >
                      {event.source}
                    </div>
                  </td>
                  <td>
                    {#if event.success}
                      <Icon
                        name="check-circle"
                        size="sm"
                        className="text-success"
                      />
                    {:else}
                      <Icon name="x-circle" size="sm" className="text-error" />
                    {/if}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <div class="text-center py-8 text-base-content/50">
          <Icon name="inbox" size="2xl" className="mx-auto mb-2" />
          <p>Aucun changement de langue enregistré</p>
        </div>
      {/if}
    </div>
  </div>

  <!-- Informations de débogage -->
  <div class="card bg-base-100 shadow-xl">
    <div class="card-body">
      <div class="flex items-center justify-between">
        <h2 class="card-title">
          <Icon name="bug" size="md" />
          Informations de débogage
        </h2>
        <button
          class="btn btn-ghost btn-sm"
          on:click={() => (showDebugInfo = !showDebugInfo)}
        >
          <Icon name={showDebugInfo ? "eye-slash" : "eye"} size="sm" />
          {showDebugInfo ? "Masquer" : "Afficher"}
        </button>
      </div>

      {#if showDebugInfo}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <!-- État du système -->
          <div>
            <h3 class="font-semibold mb-2">État du système</h3>
            <pre
              class="bg-base-200 p-3 rounded text-xs overflow-auto">{JSON.stringify(
                $multiLanguageState,
                null,
                2,
              )}</pre>
          </div>

          <!-- Métriques -->
          <div>
            <h3 class="font-semibold mb-2">Métriques</h3>
            <pre
              class="bg-base-200 p-3 rounded text-xs overflow-auto">{JSON.stringify(
                $performanceMetrics,
                null,
                2,
              )}</pre>
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .container {
    animation: fadeIn 0.5s ease-in-out;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .stats .stat {
    padding: 1rem;
  }

  .table th {
    font-weight: 600;
  }

  pre {
    max-height: 200px;
  }
</style>
