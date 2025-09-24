# Scripts d'Application de Mappings i18n

## 🎯 Scripts Disponibles

### Mode Patterns (Prédéfinis)
```bash
# Application avec nombre personnalisé
npm run i18n:apply <nombre>              # Applique N mappings patterns

# Aperçu avec nombre personnalisé  
npm run i18n:apply:preview <nombre>      # Aperçu de N mappings patterns
```

### Mode Intelligent (Recommandé)
```bash
# Application avec nombre personnalisé
npm run i18n:apply:smart <nombre>        # Applique N mappings intelligents

# Aperçu avec nombre personnalisé
npm run i18n:apply:preview:smart <nombre> # Aperçu de N mappings intelligents
```

## 🚀 Exemples d'Usage

### Workflow Recommandé

#### 1. Diagnostic Initial
```bash
npm run i18n:find-hardcoded              # Voir le nombre total (ex: 100)
```

#### 2. Aperçu Intelligent
```bash
npm run i18n:apply:preview:smart 10      # Voir 10 mappings proposés
```

#### 3. Application Progressive
```bash
npm run i18n:apply:smart 5               # Appliquer 5 mappings
npm run i18n:find-hardcoded              # Vérifier la réduction (ex: 95)
npm run i18n:apply:smart 5               # Appliquer 5 de plus
npm run i18n:find-hardcoded              # Vérifier (ex: 90)
```

#### 4. Traitement en Lot
```bash
npm run i18n:apply:smart 20              # Traiter 20 mappings d'un coup
```

### Cas d'Usage Spécifiques

#### Nettoyage Rapide (Patterns)
```bash
npm run i18n:apply:preview 15            # Aperçu de 15 patterns
npm run i18n:apply 10                    # Appliquer 10 patterns courants
```

#### Traitement Précis (Intelligent)
```bash
npm run i18n:apply:preview:smart 8       # Aperçu de 8 mappings intelligents
npm run i18n:apply:smart 5               # Appliquer 5 mappings précis
```

## 📊 Comparaison des Modes

### Mode Patterns
- ✅ **Rapide** : Recherche par patterns prédéfinis
- ✅ **Sûr** : Patterns testés (~35 types)
- ❌ **Limité** : Seulement textes courants
- **Exemples** : "Créer", "Modifier", "Chargement...", "Rechercher..."

### Mode Intelligent  
- ✅ **Précis** : Utilise le détecteur de `find-hardcoded`
- ✅ **Adaptatif** : Traite les vrais textes du projet
- ✅ **Efficace** : Réduit vraiment le nombre de textes en dur
- ⚠️ **Plus lent** : Analyse plus complexe
- **Exemples** : Tous textes détectés avec confiance ≥ 0.8

## 🎯 Exemples Concrets

### Réduction Progressive
```bash
# État initial
npm run i18n:find-hardcoded
# → 100 textes en dur trouvés

# Premier lot
npm run i18n:apply:smart 10
# → 10 mappings appliqués

# Vérification
npm run i18n:find-hardcoded  
# → 90 textes en dur trouvés

# Deuxième lot
npm run i18n:apply:smart 15
# → 15 mappings appliqués

# Vérification finale
npm run i18n:find-hardcoded
# → 75 textes en dur trouvés
```

### Test et Validation
```bash
# Tester d'abord
npm run i18n:apply:preview:smart 20
# → Voir les 20 propositions

# Appliquer si OK
npm run i18n:apply:smart 20
# → Appliquer les mappings
```

## 🔧 Configuration

### Paramètres
- **`<nombre>`** : Nombre maximum de mappings à traiter
- **Défaut** : 5 si pas de nombre spécifié
- **Limite recommandée** : 5-20 pour éviter les erreurs en masse

### Sécurité
- **Sauvegardes automatiques** : Créées avant chaque application
- **Rollback** : `npm run i18n:rollback` si problème
- **Mode dry-run** : Toujours disponible avec `:preview`

## 📈 Résultats Attendus

### Mode Patterns (Exemple avec 10)
```
📊 Configuration:
   - Mappings max: 10
   - Mode: Patterns prédéfinis
   - Dry-run: Non

📋 Mappings évidents trouvés: 6
✅ Appliqués: 6
❌ Échoués: 0
```

### Mode Intelligent (Exemple avec 5)
```
📊 Configuration:
   - Mappings max: 5
   - Mode: Intelligent (détecteur)
   - Dry-run: Non

📊 Textes détectés: 30
✂️ Limitation à: 5 mappings
📋 Mappings évidents trouvés: 5
✅ Appliqués: 5
❌ Échoués: 0
```

## 🚨 Bonnes Pratiques

### ✅ À Faire
- **Toujours tester** avec `:preview` d'abord
- **Commencer petit** (5-10 mappings)
- **Vérifier après** avec `find-hardcoded`
- **Utiliser le mode intelligent** pour plus de précision

### ❌ À Éviter
- **Trop de mappings** d'un coup (>20)
- **Ignorer les erreurs** dans les logs
- **Oublier de vérifier** les résultats
- **Mélanger les modes** dans le même workflow

## 🎉 Avantages

1. **Syntaxe simple** : `npm run i18n:apply:smart 10`
2. **Contrôle précis** : Nombre de mappings ajustable
3. **Sécurité** : Mode aperçu intégré
4. **Efficacité** : Réduction mesurable des textes en dur
5. **Flexibilité** : Deux modes selon les besoins

Ces scripts permettent un contrôle total sur le processus de migration des textes en dur vers le système i18n ! 🚀