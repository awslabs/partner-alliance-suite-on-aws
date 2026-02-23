# Document d'Exigences

## Introduction

La fonctionnalité "Narrative de Solution Matrix" vise à permettre la génération automatique de narratives (récits) à partir des données d'une matrice de solutions ou d'un CVP (Customer Value Proposition). Ces narratives sont des documents textuels concis qui synthétisent les informations clés de la matrice de solutions ou du CVP, y compris sa description, les données du tableau et la roadmap associée. Le système permettra également de versionner, afficher, modifier et télécharger ces narratives au format DOCX.

## Exigences

### Exigence 1 : Stockage des Narratives

**Récit Utilisateur :** En tant qu'administrateur système, je veux stocker les narratives dans une base de données DynamoDB, afin de pouvoir les récupérer, les versionner et les gérer efficacement.

#### Critères d'Acceptation

1. QUAND un narrative est généré ALORS le système DOIT le stocker dans une table DynamoDB
2. QUAND un narrative est stocké ALORS le système DOIT enregistrer sa version
3. QUAND un narrative est stocké ALORS le système DOIT maintenir l'association avec sa matrice de solutions ou CVP correspondante
4. QUAND un narrative est stocké ALORS le système DOIT limiter sa taille à l'équivalent d'une page Word avec marges étroites, en police Calibri 11
5. QUAND un narrative est modifié ALORS le système DOIT créer une nouvelle version dans la table DynamoDB (qu'il soit généré par IA ou par l'utilisateur)

### Exigence 2 : Génération de Narratives

**Récit Utilisateur :** En tant qu'utilisateur, je veux générer automatiquement un narrative à partir des données de ma matrice de solutions ou de mon CVP, afin d'obtenir rapidement un document synthétique et cohérent.

#### Critères d'Acceptation

1. QUAND l'utilisateur demande la génération d'un narrative ALORS le système DOIT utiliser Amazon Bedrock pour générer le contenu
2. QUAND le système génère un narrative à partir d'une matrice de solutions ALORS il DOIT utiliser comme contexte les informations de la matrice de solutions (nom, description)
3. QUAND le système génère un narrative à partir d'un CVP ALORS il DOIT utiliser comme contexte les informations du CVP (nom, description, données)
4. QUAND le système génère un narrative ALORS il DOIT utiliser comme contexte les données du tableau de la source (matrice de solutions ou CVP)
5. QUAND le système génère un narrative ALORS il DOIT utiliser comme contexte la roadmap associée
6. QUAND le système génère un narrative ALORS il DOIT produire du contenu au format Markdown
7. QUAND le système génère un narrative ALORS il DOIT appliquer les règles de narration définies dans un fichier de configuration externe
8. SI la source (matrice de solutions ou CVP) ou la roadmap n'est pas complétée ALORS le système DOIT empêcher la génération du narrative

### Exigence 3 : Interface Utilisateur pour les Narratives

**Récit Utilisateur :** En tant qu'utilisateur, je veux accéder, visualiser et gérer les narratives depuis la page de détails de la matrice de solutions ou du CVP, afin de pouvoir les consulter et les manipuler facilement.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède à la page de détails d'une matrice de solutions ou d'un CVP ALORS le système DOIT afficher un bloc permettant de générer un narrative
2. QUAND le bloc de narrative est affiché ALORS le système DOIT présenter un bouton "Générer", qu'il y ait ou non des versions existantes
3. QUAND un narrative est généré ALORS le système DOIT l'afficher comme un one-pager
4. QUAND un narrative est affiché ALORS le système DOIT proposer une boîte de sélection pour accéder aux versions précédentes
5. QUAND un narrative est affiché ALORS le système DOIT proposer un bouton "Modifier"
6. QUAND l'utilisateur clique sur "Modifier" ALORS le système DOIT ouvrir une nouvelle page d'édition (pas de modale)
7. QUAND l'utilisateur sauvegarde un narrative modifié ALORS le système DOIT créer une nouvelle version
8. QUAND un narrative est affiché ALORS le système DOIT proposer un bouton "Supprimer"
9. QUAND l'utilisateur clique sur "Supprimer" ALORS le système DOIT supprimer le narrative et toutes ses versions
10. QUAND un narrative est affiché ALORS le système DOIT proposer un bouton "Télécharger DOCX"
11. QUAND l'utilisateur clique sur "Télécharger DOCX" ALORS le système DOIT générer et télécharger un document Word avec le même look and feel que la version affichée

### Exigence 4 : Composant Centralisé et Réutilisable

**Récit Utilisateur :** En tant que développeur, je veux utiliser un composant centralisé pour les narratives, afin de maintenir une cohérence fonctionnelle et de faciliter la maintenance entre les matrices de solutions et les CVPs.

#### Critères d'Acceptation

1. QUAND le composant narrative est développé ALORS il DOIT être conçu pour fonctionner avec les deux types de sources (matrices de solutions et CVPs)
2. QUAND le composant narrative est intégré ALORS il DOIT utiliser des propriétés configurables pour s'adapter au type de source
3. QUAND le composant narrative est utilisé ALORS il DOIT maintenir la même interface utilisateur et les mêmes fonctionnalités quel que soit le type de source
4. QUAND le composant narrative est modifié ALORS les changements DOIVENT s'appliquer automatiquement aux deux types de sources

### Exigence 5 : Cohérence Visuelle et Intégration

**Récit Utilisateur :** En tant qu'utilisateur, je veux que l'interface des narratives soit cohérente avec le reste de l'application, afin de bénéficier d'une expérience utilisateur fluide et intuitive.

#### Critères d'Acceptation

1. QUAND le bloc de narrative est affiché ALORS le système DOIT appliquer un style cohérent avec le reste de la page de détails
2. QUAND le narrative est affiché en mode one-pager ALORS le système DOIT utiliser un style cohérent avec l'identité visuelle de l'application
3. QUAND la page d'édition est ouverte ALORS le système DOIT maintenir la cohérence visuelle avec le reste de l'application