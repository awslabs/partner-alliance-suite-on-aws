import { describe, expect, it, test } from 'vitest';

describe('Simple Connections Test', () => {
    it('should show connections data structure', () => {
        console.log('🔗 TEST: Vérification de la structure des connexions');

        const postItsData = [
            {
                id: 'postit-1',
                content: 'Source Post-it (Customer)',
                question: 'customer',
                votes: 5,
                position: { x: 100, y: 100 },
                connectionsRight: ['postit-2'], // Connexion vers postit-2
                connectionsLeft: [],
                analysisId: 'test-analysis-123',
                createdAt: '2024-01-01T10:00:00Z',
                updatedAt: '2024-01-01T10:00:00Z'
            },
            {
                id: 'postit-2',
                content: 'Target Post-it (Problem)',
                question: 'problem',
                votes: 3,
                position: { x: 300, y: 150 },
                connectionsRight: [],
                connectionsLeft: ['postit-1'], // Connexion depuis postit-1
                analysisId: 'test-analysis-123',
                createdAt: '2024-01-01T10:00:00Z',
                updatedAt: '2024-01-01T10:00:00Z'
            }
        ];

        console.log('🔗 TEST: Analyse des connexions:');

        // Extraire toutes les connexions uniques
        const processedConnections = new Set<string>();
        const connections: Array<{ source: string, target: string }> = [];

        postItsData.forEach(postIt => {
            const connectionsRight = postIt.connectionsRight || [];

            console.log(`🔗 TEST: Post-it ${postIt.id} (${postIt.content.substring(0, 30)}...) a ${connectionsRight.length} connexions à droite`);

            connectionsRight.forEach(targetId => {
                // Éviter les connexions en double (A->B et B->A)
                const connectionKey = [postIt.id, targetId].sort().join('-');
                if (processedConnections.has(connectionKey)) {
                    return;
                }
                processedConnections.add(connectionKey);

                connections.push({
                    source: postIt.id,
                    target: targetId
                });

                console.log(`🔗 TEST: Connexion trouvée: ${postIt.id} -> ${targetId}`);
            });
        });

        console.log(`🔗 TEST: Total connexions uniques: ${connections.length}`);
        connections.forEach((conn, index) => {
            console.log(`🔗 TEST: Connexion ${index + 1}: ${conn.source} -> ${conn.target}`);
        });

        // Vérifications
        expect(connections.length).toBe(1);
        expect(connections[0].source).toBe('postit-1');
        expect(connections[0].target).toBe('postit-2');

        console.log('✅ TEST: Structure des connexions validée');
    });
});