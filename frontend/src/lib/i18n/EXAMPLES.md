# Exemples d'Usage i18n

## Traduction Simple
```svelte
<script>
  import { _ } from 'svelte-i18n';
</script>
<h1>{$_('common.welcome')}</h1>
```

## Traduction avec Paramètres
```svelte
<p>{$_('user.greeting', { values: { name: 'John' } })}</p>
```

## Changement de Langue
```svelte
<script>
  import { locale } from 'svelte-i18n';
</script>
<button on:click={() => $locale = 'fr'}>Français</button>
<button on:click={() => $locale = 'en'}>English</button>
```

## Service avec Traductions
```typescript
import { get } from 'svelte/store';
import { _ } from 'svelte-i18n';

export class NotificationService {
  static message(key: string, params?: any) {
    return get(_)(key, params);
  }
}
```