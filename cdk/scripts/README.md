# Scripts Partner Alliance Suite on AWS

## 🚀 Démarrage Rapide

### Configuration Initiale Complète
```bash
# Rechargement complet (recommandé pour démarrer)
npm run reload
```

## 📋 Scripts Disponibles

### Génération de Données
| Script | Commande | Description |
|--------|----------|-------------|
| **Génération Complète** | `npm run generate-demo-content` | Génère toutes les données de démonstration |
| **Génération Complète (Test)** | `npm run generate-demo-content:dry-run` | Mode test sans insertion en base |
| **🏢 Génération Enterprise** | `npm run generate-enterprise-demo` | Génère une entreprise de démonstration réaliste |
| **🏢 Génération Enterprise (Test)** | `npm run generate-enterprise-demo:dry-run` | Mode test Enterprise sans insertion |

### Nettoyage et Maintenance
| Script | Commande | Description |
|--------|----------|-------------|
| **Nettoyage Complet** | `npm run clean-tables-content` | Nettoie toutes les tables DynamoDB |
| **Nettoyage Complet (Force)** | `npm run clean-tables-content:force` | Sans confirmation |
| **Nettoyage Ressources** | `npm run clean-retained-resources` | Nettoie les ressources AWS retenues |

### Configuration et Déploiement
| Script | Commande | Description |
|--------|----------|-------------|
| **Déploiement** | `npm run deploy` | Déploie l'infrastructure AWS |
| **Déploiement Hot** | `npm run deploy:hot` | Déploiement avec hotswap |
| **Configuration Frontend** | `npm run generate-frontend-config` | Génère la config frontend |
| **Création Utilisateur Test** | `npm run create-test-user` | Crée un utilisateur de test |

### Utilitaires
| Script | Commande | Description |
|--------|----------|-------------|
| **Rechargement Complet** | `npm run reload` | Rechargement complet de l'environnement |
| **Nettoyage JS** | `npm run clean-src-js` | Nettoie les fichiers JS générés |

## 📚 Documentation Détaillée

Pour plus de détails sur des scripts spécifiques :
- **Enterprise Demo** : Voir les commentaires dans `generate-enterprise-demo.ts`
- **TypeScript Scripts** : Tous les scripts utilisent TypeScript avec ts-node
- **Reload Process** : Voir les commentaires dans `reload.ts`

## 🔧 Configuration

Assurez-vous d'avoir configuré votre profil AWS :
```bash
aws configure --profile dev
```

## ⚠️ Notes Importantes

- Utilisez toujours les modes `dry-run` pour tester avant l'exécution réelle
- Les scripts de nettoyage sont irréversibles
- Le rechargement complet peut prendre plusieurs minutes