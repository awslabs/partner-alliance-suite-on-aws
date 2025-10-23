<script lang="ts">
  import Icon from "./Icon.svelte";

  export let message: string;
  export let type: "error" | "warning" | "info" = "error";

  // Auto-generated variable declarations to fix TypeScript errors
  let error: string | null = null;
  export const className: string = "";
</script>

<div class="alert alert-{type}">
  <Icon name="alert-circle" className="w-5 h-5" />
  <span>{message}</span>
</div>
