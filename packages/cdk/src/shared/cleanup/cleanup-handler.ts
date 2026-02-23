/**
 * Lambda Handler pour nettoyer les anciennes versions du frontend dans S3
 * 
 * Exécuté hebdomadairement par EventBridge
 * Garde uniquement la dernière version (ou N versions selon KEEP_VERSIONS)
 */

import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';

const s3Client = new S3Client({});
const BUCKET_NAME = process.env.BUCKET_NAME!;
const KEEP_VERSIONS = parseInt(process.env.KEEP_VERSIONS || '1');

interface CleanupResult {
  totalVersions: number;
  keptVersions: string[];
  deletedVersions: string[];
  deletedFiles: number;
}

export const handler = async (): Promise<CleanupResult> => {
  console.log('🧹 Démarrage du nettoyage des anciennes versions frontend');
  console.log(`Bucket: ${BUCKET_NAME}`);
  console.log(`Garder: ${KEEP_VERSIONS} version(s)`);

  try {
    // 1. Lister tous les objets dans le bucket
    const listResponse = await s3Client.send(
      new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
      })
    );

    if (!listResponse.Contents || listResponse.Contents.length === 0) {
      console.log('✅ Aucun fichier à nettoyer');
      return {
        totalVersions: 0,
        keptVersions: [],
        deletedVersions: [],
        deletedFiles: 0,
      };
    }

    // 2. Identifier les dossiers de version (format: [commit-hash]/)
    const versionFolders = new Set<string>();
    const otherFiles: string[] = [];

    for (const obj of listResponse.Contents) {
      const key = obj.Key!;
      
      // Ignorer index.html et aws-config.json à la racine
      if (key === 'index.html' || key === 'aws-config.json') {
        continue;
      }

      // Extraire le dossier de version (premier segment du path)
      const parts = key.split('/');
      if (parts.length > 1) {
        versionFolders.add(parts[0]);
      } else {
        otherFiles.push(key);
      }
    }

    const versions = Array.from(versionFolders).sort().reverse(); // Plus récent en premier
    console.log(`📦 Versions trouvées: ${versions.length}`);
    console.log(`Versions: ${versions.join(', ')}`);

    // 3. Déterminer les versions à garder et à supprimer
    const keptVersions = versions.slice(0, KEEP_VERSIONS);
    const deletedVersions = versions.slice(KEEP_VERSIONS);

    console.log(`✅ Versions à garder: ${keptVersions.join(', ')}`);
    console.log(`🗑️  Versions à supprimer: ${deletedVersions.join(', ')}`);

    if (deletedVersions.length === 0) {
      console.log('✅ Aucune version à supprimer');
      return {
        totalVersions: versions.length,
        keptVersions,
        deletedVersions: [],
        deletedFiles: 0,
      };
    }

    // 4. Supprimer les fichiers des anciennes versions
    const filesToDelete: string[] = [];

    for (const obj of listResponse.Contents) {
      const key = obj.Key!;
      const versionFolder = key.split('/')[0];
      
      if (deletedVersions.includes(versionFolder)) {
        filesToDelete.push(key);
      }
    }

    console.log(`🗑️  Fichiers à supprimer: ${filesToDelete.length}`);

    // Supprimer par batch de 1000 (limite S3)
    const batchSize = 1000;
    let totalDeleted = 0;

    for (let i = 0; i < filesToDelete.length; i += batchSize) {
      const batch = filesToDelete.slice(i, i + batchSize);
      
      await s3Client.send(
        new DeleteObjectsCommand({
          Bucket: BUCKET_NAME,
          Delete: {
            Objects: batch.map(key => ({ Key: key })),
            Quiet: true,
          },
        })
      );

      totalDeleted += batch.length;
      console.log(`✅ Supprimé ${totalDeleted}/${filesToDelete.length} fichiers`);
    }

    console.log('🎉 Nettoyage terminé avec succès');

    return {
      totalVersions: versions.length,
      keptVersions,
      deletedVersions,
      deletedFiles: totalDeleted,
    };

  } catch (error: any) {
    console.error('❌ Erreur lors du nettoyage:', error);
    throw error;
  }
};
