# Frontend SvelteKit - AWS DDD API

Application frontend SvelteKit en mode CSR (Client-Side Rendering) qui se connecte à l'infrastructure AWS existante.

## 🏗️ Architecture

- **Framework**: SvelteKit en mode CSR
- **Styling**: Tailwind CSS + DaisyUI
- **Authentification**: AWS Cognito
- **API**: AWS API Gateway + Lambda
- **TypeScript**: Support complet

## 📁 Structure du projet

```
src/
├── lib/
│   ├── components/          # Composants Svelte
│   │   ├── auth/           # Composants d'authentification
│   │   ├── layout/         # Header, Sidebar, etc.
│   │   └── domains/        # Composants par domaine métier
│   ├── services/           # Services API et Auth
│   ├── stores/             # Stores Svelte
│   ├── types/              # Types TypeScript
│   └── utils/              # Utilitaires et configuration
└── routes/                 # Pages SvelteKit
    ├── login/              # Page de connexion
    └── dashboard/          # Pages authentifiées
```

## 🚀 Démarrage rapide

### Prérequis

- Node.js 18+
- npm ou yarn

### Installation

```bash
npm install
```

### Configuration AWS

1. Récupérez les informations depuis vos stacks CDK :
   - User Pool ID (AuthStack)
   - Client ID (AuthStack)
   - URL API Gateway (ApiStack)

2. Modifiez `src/lib/utils/config.ts` avec vos vraies valeurs :

```typescript
export const AWS_CONFIG = {
  region: 'votre-region',
  userPoolId: 'votre-user-pool-id',
  userPoolWebClientId: 'votre-client-id',
  apiUrl: 'votre-api-gateway-url'
};
```

### Développement

```bash
npm run dev
```

L'application sera accessible sur `http://localhost:5173`

### Build

```bash
npm run build
```

## 🎯 Fonctionnalités

### Authentification
- Connexion via AWS Cognito (utilisateurs pré-créés)
- Gestion automatique des tokens JWT
- Déconnexion sécurisée

### Domaines métier
- **Customer References**: CRUD complet
- **Packaged Offerings**: CRUD complet  
- **APN Designations**: CRUD complet

### Interface utilisateur
- Design responsive avec DaisyUI
- États de chargement cohérents
- Gestion d'erreurs utilisateur
- Navigation intuitive

## 🔧 Configuration

### Mode CSR
L'application est configurée en mode Client-Side Rendering pour une expérience utilisateur optimale avec l'authentification AWS.

### Tailwind CSS + DaisyUI
- Thème personnalisé configuré
- Classes utilitaires prêtes à l'emploi
- Composants DaisyUI utilisés directement

### TypeScript
- Configuration stricte
- Types pour tous les domaines métier
- IntelliSense complet

## 📋 État d'avancement

### ✅ Phase 1 - Configuration initiale (TERMINÉE)
- [x] Projet SvelteKit initialisé
- [x] Dépendances installées
- [x] Tailwind CSS + DaisyUI configurés
- [x] Mode CSR configuré
- [x] Structure de dossiers créée
- [x] Pages de base (login, dashboard)

### 🔄 Phase 2 - Authentification AWS (À FAIRE)
- [ ] Service d'authentification AWS Cognito
- [ ] Store d'authentification Svelte
- [ ] Composant LoginForm
- [ ] Gestion des tokens JWT

### 🔄 Phase 3 - Interface utilisateur (À FAIRE)
- [ ] Header avec menu utilisateur
- [ ] Sidebar de navigation
- [ ] Layout authentifié

### 🔄 Phase 4 - Client API (À FAIRE)
- [ ] Client API générique avec Axios
- [ ] Services par domaine métier
- [ ] Types TypeScript alignés avec l'API

### 🔄 Phase 5 - Stores (À FAIRE)
- [ ] Stores par domaine métier
- [ ] Gestion d'état globale
- [ ] Cache intelligent

### 🔄 Phase 6 - Interfaces CRUD (À FAIRE)
- [ ] Composants Customer References
- [ ] Composants Packaged Offerings
- [ ] Composants APN Designations

### 🔄 Phase 7 - Dashboard (À FAIRE)
- [ ] Statistiques rapides
- [ ] Navigation améliorée
- [ ] UX optimisée

### 🔄 Phase 8 - Optimisation (À FAIRE)
- [ ] Performance et lazy loading
- [ ] Gestion d'erreurs avancée
- [ ] Tests et validation

## 🛠️ Scripts disponibles

- `npm run dev` - Serveur de développement
- `npm run build` - Build de production
- `npm run preview` - Aperçu du build
- `npm run check` - Vérification TypeScript
- `npm run lint` - Linting (si configuré)

## 📚 Documentation

- [SvelteKit](https://kit.svelte.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [DaisyUI](https://daisyui.com/)
- [AWS Amplify Auth](https://docs.amplify.aws/lib/auth/getting-started/)

## 🔗 Liens utiles

- **Backend API**: Voir le dossier `../cdk/` pour l'infrastructure AWS
- **Plan détaillé**: Voir `../FRONTEND_PLAN.md`
- **Tests**: Voir `../cdk/TEST_GUIDE.md` pour tester l'API

---

**Note**: Cette application nécessite une infrastructure AWS déployée (Cognito + API Gateway + Lambda). Consultez le dossier `cdk/` pour plus d'informations.
