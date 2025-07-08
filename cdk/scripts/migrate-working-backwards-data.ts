import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, PutCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

/**
 * Script pour migrer les données Working Backwards existantes
 * Ajoute les nouvelles propriétés de stacking aux post-its existants
 */

const region = 'us-east-1';
const client = new DynamoDBClient({ region });
const docClient = DynamoDBDocumentClient.from(client);

// Noms des tables (à adapter selon votre environnement)
const POSTIT_TABLE_NAME = 'WorkingBackwardsPostIt';

interface OldPostIt {
  id: string;
  content: string;
  question: string;
  votes: number;
  position: { x: number; y: number };
  connections: string[];
  analysisId: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

interface NewPostIt extends OldPostIt {
  stackParentId?: string;
  stackChildren: string[];
  stackOrder: number;
  connectionsRight: string[];
  connectionsLeft: string[];
}

async function migratePostIts() {
  console.log('🔄 Début de la migration des post-its Working Backwards...');

  try {
    // 1. Scanner tous les post-its existants
    console.log('📖 Lecture des post-its existants...');
    const scanCommand = new ScanCommand({
      TableName: POSTIT_TABLE_NAME
    });

    const result = await docClient.send(scanCommand);
    const oldPostIts = result.Items as OldPostIt[];

    console.log(`📊 ${oldPostIts.length} post-its trouvés`);

    if (oldPostIts.length === 0) {
      console.log('✅ Aucun post-it à migrer');
      return;
    }

    // 2. Migrer chaque post-it
    let migratedCount = 0;
    let errorCount = 0;

    for (const oldPostIt of oldPostIts) {
      try {
        // Vérifier si le post-it a déjà les nouvelles propriétés
        if ('stackChildren' in oldPostIt) {
          console.log(`⏭️  Post-it ${oldPostIt.id} déjà migré`);
          continue;
        }

        // Créer le nouveau post-it avec les propriétés de stacking
        const newPostIt: NewPostIt = {
          ...oldPostIt,
          stackParentId: undefined,
          stackChildren: [],
          stackOrder: 0,
          connectionsRight: [],
          connectionsLeft: [],
          updatedAt: new Date().toISOString()
        };

        // Sauvegarder le post-it migré
        const putCommand = new PutCommand({
          TableName: POSTIT_TABLE_NAME,
          Item: newPostIt
        });

        await docClient.send(putCommand);
        migratedCount++;
        console.log(`✅ Post-it ${oldPostIt.id} migré avec succès`);

      } catch (error) {
        errorCount++;
        console.error(`❌ Erreur lors de la migration du post-it ${oldPostIt.id}:`, error);
      }
    }

    console.log(`\n📊 Résumé de la migration:`);
    console.log(`   - Post-its migrés: ${migratedCount}`);
    console.log(`   - Erreurs: ${errorCount}`);
    console.log(`   - Total traité: ${oldPostIts.length}`);

    if (errorCount === 0) {
      console.log('🎉 Migration terminée avec succès!');
    } else {
      console.log('⚠️  Migration terminée avec des erreurs');
    }

  } catch (error) {
    console.error('💥 Erreur fatale lors de la migration:', error);
    throw error;
  }
}

async function cleanupInvalidPostIts() {
  console.log('🧹 Nettoyage des post-its invalides...');

  try {
    const scanCommand = new ScanCommand({
      TableName: POSTIT_TABLE_NAME
    });

    const result = await docClient.send(scanCommand);
    const postIts = result.Items || [];

    let deletedCount = 0;

    for (const postIt of postIts) {
      // Supprimer les post-its qui n'ont pas les propriétés requises
      if (!postIt.content || !postIt.question || !postIt.analysisId) {
        try {
          const deleteCommand = new DeleteCommand({
            TableName: POSTIT_TABLE_NAME,
            Key: { id: postIt.id }
          });

          await docClient.send(deleteCommand);
          deletedCount++;
          console.log(`🗑️  Post-it invalide ${postIt.id} supprimé`);
        } catch (error) {
          console.error(`❌ Erreur lors de la suppression du post-it ${postIt.id}:`, error);
        }
      }
    }

    console.log(`✅ ${deletedCount} post-its invalides supprimés`);

  } catch (error) {
    console.error('💥 Erreur lors du nettoyage:', error);
    throw error;
  }
}

async function main() {
  console.log('🚀 Démarrage du script de migration Working Backwards');
  console.log(`📍 Région: ${region}`);
  console.log(`📋 Table: ${POSTIT_TABLE_NAME}`);
  console.log('');

  try {
    // 1. Nettoyer les post-its invalides
    await cleanupInvalidPostIts();
    console.log('');

    // 2. Migrer les post-its existants
    await migratePostIts();
    console.log('');

    console.log('🎯 Script terminé avec succès!');
  } catch (error) {
    console.error('💥 Échec du script de migration:', error);
    process.exit(1);
  }
}

// Exécuter le script si appelé directement
if (require.main === module) {
  main();
}

export { migratePostIts, cleanupInvalidPostIts };