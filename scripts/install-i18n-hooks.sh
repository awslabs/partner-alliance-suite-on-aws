#!/bin/bash

# Script d'installation des hooks Git pour la validation i18n
# Usage: ./scripts/install-i18n-hooks.sh

set -e

echo "🌐 Installation des hooks Git pour la validation i18n..."

# Vérifier qu'on est dans un repo Git
if [ ! -d ".git" ]; then
    echo "❌ Erreur: Ce script doit être exécuté à la racine d'un repository Git"
    exit 1
fi

# Créer le répertoire des hooks s'il n'existe pas
mkdir -p .git/hooks

# Copier le hook pre-commit
if [ -f ".githooks/pre-commit" ]; then
    cp .githooks/pre-commit .git/hooks/pre-commit
    chmod +x .git/hooks/pre-commit
    echo "✅ Hook pre-commit installé"
else
    echo "⚠️  Fichier .githooks/pre-commit non trouvé"
fi

# Vérifier si pre-commit est disponible
if command -v pre-commit &> /dev/null; then
    echo "🔧 Installation des hooks pre-commit..."
    pre-commit install
    echo "✅ Hooks pre-commit installés"
else
    echo "⚠️  pre-commit n'est pas installé. Pour l'installer:"
    echo "   pip install pre-commit"
    echo "   pre-commit install"
fi

# Vérifier l'installation
echo ""
echo "🧪 Test des hooks installés..."

# Tester le hook Git natif
if [ -x ".git/hooks/pre-commit" ]; then
    echo "✅ Hook Git pre-commit installé et exécutable"
else
    echo "❌ Hook Git pre-commit non installé ou non exécutable"
fi

# Tester pre-commit si disponible
if command -v pre-commit &> /dev/null; then
    if pre-commit run --all-files --dry-run &> /dev/null; then
        echo "✅ Configuration pre-commit valide"
    else
        echo "⚠️  Configuration pre-commit à vérifier"
    fi
fi

echo ""
echo "🎉 Installation terminée!"
echo ""
echo "Les hooks suivants sont maintenant actifs:"
echo "- Validation des fichiers de traduction JSON"
echo "- Vérification des clés de traduction manquantes"
echo "- Tests unitaires i18n"
echo "- Détection de texte codé en dur"
echo ""
echo "Pour désactiver temporairement les hooks:"
echo "  git commit --no-verify"
echo ""
echo "Pour tester les hooks manuellement:"
echo "  cd frontend && npm run precommit:i18n"