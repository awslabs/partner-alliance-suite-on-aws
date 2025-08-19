<script lang="ts">
  export let name: string;
  export let size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" = "md";
  export let className: string = "";

  // Tailles pour les SVG custom (SWOT, add-row, add-column)
  const svgSizeClasses = {
    xs: "w-3 h-3",
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
    xl: "w-8 h-8",
    "2xl": "w-12 h-12",
  };

  // Tailles pour les icônes Bootstrap Icons (basées sur font-size)
  const bootstrapSizeClasses = {
    xs: "text-xs",      // 12px
    sm: "text-sm",      // 14px
    md: "text-base",    // 16px
    lg: "text-lg",      // 18px
    xl: "text-xl",      // 20px
    "2xl": "text-3xl",  // 30px
  };

  // Mapping des icônes existantes vers Bootstrap Icons
  const iconMapping: Record<string, string> = {
    // Navigation & Actions
    "plus": "plus-lg",
    "refresh": "arrow-clockwise",
    "x": "x-lg",
    "chevron-right": "chevron-right",
    "chevron-left": "chevron-left",
    "menu": "list",
    "home": "house",
    "back": "arrow-left",
    "arrow-left": "arrow-left",
    
    // Users & People
    "users": "people",
    "user": "person",
    
    // Business & Commerce
    "cube": "box",
    "badge-check": "patch-check",
    "company": "building",
    
    // Actions
    "eye": "eye",
    "pencil": "pencil",
    "edit": "pencil",
    "trash": "trash",
    "share": "share",
    "sign-in": "box-arrow-in-right",
    "sign-out": "box-arrow-right",
    "security": "shield-lock",
    
    // Status & Alerts
    "check": "check",
    "check-circle": "check-circle",
    "check-fill": "check-circle-fill",
    "check-circle-fill": "check-circle-fill",
    "x-circle": "x-circle",
    "error": "exclamation-triangle",
    "warning": "exclamation-triangle",
    "warning-triangle-1": "exclamation-triangle",
    "alert-triangle": "exclamation-triangle",
    "information-circle": "info-circle",
    
    // Documents & Files
    "document": "file-text",
    "document-text": "file-text",
    "folder": "folder",
    "folder-open": "folder-open",
    "download": "download",
    "upload": "upload",
    "save": "floppy",
    "file-pptx": "file-ppt",
    "download-document": "file-arrow-down",
    "not-found": "question-circle",
    "document-missing": "file-x",
    
    // Time & Calendar
    "calendar": "calendar",
    "clock": "clock",
    
    // Charts & Analytics
    "chart-bar": "bar-chart",
    "star": "star",
    "grid": "grid",
    
    // Communication
    "mail": "envelope",
    "phone": "telephone",
    
    // Settings & Tools
    "cog": "gear",
    "bell": "bell",
    
    // Search & Filter
    "search": "search",
    "filter": "funnel",
    
    // Vote & Feedback
    "thumb-up": "hand-thumbs-up",
    "thumb-down": "hand-thumbs-down",
    
    // Text Formatting
    "bold": "type-bold",
    "italic": "type-italic",
    "code-inline": "code",
    "list-bullet": "list-ul",
    "list-numbered": "list-ol",
    "code-block": "code-square",
    "horizontal-rule": "hr",
    "quote": "quote",
    "link": "link",
    "table": "table",
    
    // Connections & Layout
    "squares-2x2": "grid",
    "archive-box-arrow-down": "archive",
    "x-mark": "x",
    "light-bulb": "lightbulb",
    "paper-airplane": "send",
    "plus-circle": "plus-circle",
    "minus-circle": "dash-circle",
    "arrow-trending-up": "graph-up-arrow",
    "dropdown-arrow": "chevron-down",
    "new-item": "plus",
    "arrow-down-tray": "download",
    
    // Matrix & Grid
    "add-row": "plus-square",
    "add-column": "plus-square",
    
    // Icônes spécifiques du projet (garder les noms existants)
    "swot": "border-all",
    "info": "info-circle",
    
    // Icônes legacy avec numérotation
    "chevron-left-1": "chevron-left",
    "chevron-right-1": "chevron-right",
    "plus-add": "plus",
    "plus-add-1": "plus",
    "plus-add-2": "plus",
    "warning-triangle": "exclamation-triangle",
    "warning-triangle-2": "exclamation-triangle",
    "warning-triangle-3": "exclamation-triangle",
    "warning-triangle-4": "exclamation-triangle",
    "warning-triangle-5": "exclamation-triangle",
    "check-circle-1": "check-circle",
    "x-circle-1": "x-circle",
    "error-circle-1": "exclamation-circle",
    "pencil-edit": "pencil",
    "trash-delete": "trash",
    "download-document-1": "file-arrow-down",
    "sign-out-1": "box-arrow-right",
    "document-not-found-1": "file-x",
    "document-not-found-2": "file-x",
    "document-not-found-3": "file-x",
    "document-not-found-4": "file-x",
    "document-not-found-5": "file-x",
    "document-not-found-6": "file-x",
    "folder-open-1": "folder-open",
    "header-icon": "house",
    "header-icon-1": "house",
    
    // Icônes manquantes identifiées
    "category": "tag",
    "flag": "flag",
    "package": "box",
    "shield-check": "shield-check",
    "connection-line": "arrow-right",
    "logo": "house",
    "delete": "trash",
    "alert-circle": "exclamation-circle",
  };

  $: bootstrapIconName = iconMapping[name] || name;
  $: svgClasses = `${svgSizeClasses[size]} ${className}`.trim();
  $: bootstrapClasses = `${bootstrapSizeClasses[size]} ${className}`.trim();
</script>

<style>
  /* Correction de l'alignement vertical et taille des icônes Bootstrap Icons */
  :global(.bi) {
    vertical-align: middle;
    display: inline-block;
    line-height: 1;
  }
  
  /* Tailles spécifiques pour Bootstrap Icons pour correspondre aux anciennes tailles */
  :global(.bi.text-xs) { font-size: 0.75rem; }   /* 12px - équivalent w-3 h-3 */
  :global(.bi.text-sm) { font-size: 1rem; }      /* 16px - équivalent w-4 h-4 */
  :global(.bi.text-base) { font-size: 1.25rem; } /* 20px - équivalent w-5 h-5 */
  :global(.bi.text-lg) { font-size: 1.5rem; }    /* 24px - équivalent w-6 h-6 */
  :global(.bi.text-xl) { font-size: 2rem; }      /* 32px - équivalent w-8 h-8 */
  :global(.bi.text-3xl) { font-size: 3rem; }     /* 48px - équivalent w-12 h-12 */
  
  /* Alignement spécifique pour les SVG custom - garder l'alignement naturel */
  :global(svg.w-3), :global(svg.w-4), :global(svg.w-5), :global(svg.w-6), :global(svg.w-8), :global(svg.w-12) {
    vertical-align: baseline;
    display: inline-block;
  }
</style>

<!-- Icônes complexes spéciales (garder les SVG custom) -->
{#if name === "add-row"}
<svg
  class={svgClasses}
  fill="currentColor"
  viewBox="0 0 24 24"
>
  <rect x="2" y="6" width="20" height="2" rx="1"/>
  <rect x="2" y="10" width="20" height="2" rx="1"/>
  <rect x="2" y="14" width="20" height="2" rx="1"/>
  <circle cx="12" cy="12" r="8" fill="white" stroke="currentColor" stroke-width="1"/>
  <path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
</svg>
{:else if name === "add-column"}
<svg
  class={svgClasses}
  fill="currentColor"
  viewBox="0 0 24 24"
>
  <rect x="6" y="2" width="2" height="20" rx="1"/>
  <rect x="10" y="2" width="2" height="20" rx="1"/>
  <rect x="14" y="2" width="2" height="20" rx="1"/>
  <circle cx="12" cy="12" r="8" fill="white" stroke="currentColor" stroke-width="1"/>
  <path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
</svg>
<!-- Bootstrap Icons standard -->
{:else}
<i class="bi bi-{bootstrapIconName} {bootstrapClasses}"></i>
{/if}