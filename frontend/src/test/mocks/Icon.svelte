<!-- Mock du composant Icon pour les tests -->
<script lang="ts">
  export let name: string;
  export let size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" = "md";
  export let className: string = "";


</script>

<!-- Rendu simplifié pour les tests -->
<span class="icon-mock {className}" data-icon={name} data-size={size}>
  {name}
</span>