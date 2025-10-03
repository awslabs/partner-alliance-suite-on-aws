import { PromptBuilderExtendedService } from '../../../../src/domains/narratives/services/prompt-builder-extended.service';
import { SourceType, SourceData, RoadmapData } from '../../../../src/domains/narratives/types/narrative.types';

describe('PromptBuilderExtendedService', () => {
    let service: PromptBuilderExtendedService;

    beforeEach(() => {
        service = new PromptBuilderExtendedService();
    });

    describe('buildNarrativePrompt', () => {
        const mockSourceData: SourceData = {
            id: 'test-id',
            name: 'Test Business Plan',
            description: 'Test Description',
            data: {
                verticalHeaders: ['Row 1', 'Row 2'],
                horizontalHeaders: ['Col 1', 'Col 2'],
                cells: { '0-0': 'Test Cell' }
            },
            roadmap: {
                workstreams: [{
                    id: 'ws-1',
                    name: 'Test Workstream',
                    description: 'Test Description',
                    activities: [{
                        id: 'act-1',
                        name: 'Test Activity',
                        description: 'Test Activity Description',
                        startDate: '2024-01-01',
                        endDate: '2024-03-01'
                    }]
                }],
                milestones: []
            }
        };

        it('should build a complete narrative prompt for business plan', () => {
            // Act
            const result = service.buildNarrativePrompt(mockSourceData, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result).toContain('FORMAT DE SORTIE ATTENDU:');
            expect(result).toContain('IMPORTANT - FORMATAGE STRICT DU BUSINESS PLAN:');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should build a complete narrative prompt for CVP', () => {
            // Act
            const result = service.buildNarrativePrompt(mockSourceData, SourceType.CVP, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result).toContain('FORMAT DE SORTIE ATTENDU:');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should build a complete narrative prompt for solution matrix', () => {
            // Act
            const result = service.buildNarrativePrompt(mockSourceData, SourceType.SOLUTION_MATRIX, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result).toContain('FORMAT DE SORTIE ATTENDU:');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should use default user name when not provided', () => {
            // Act
            const result = service.buildNarrativePrompt(mockSourceData, SourceType.BUSINESS_PLAN);

            // Assert
            expect(result).toContain('Alliance Lead');
        });

        it('should handle source data without roadmap', () => {
            // Arrange
            const sourceDataWithoutRoadmap: SourceData = {
                ...mockSourceData,
                roadmap: undefined
            };

            // Act
            const result = service.buildNarrativePrompt(sourceDataWithoutRoadmap, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should handle empty roadmap workstreams', () => {
            // Arrange
            const sourceDataWithEmptyRoadmap: SourceData = {
                ...mockSourceData,
                roadmap: { workstreams: [], milestones: [] }
            };

            // Act
            const result = service.buildNarrativePrompt(sourceDataWithEmptyRoadmap, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should throw error when source data is invalid', () => {
            // Arrange
            const invalidSourceData = null as any;

            // Act & Assert
            expect(() => {
                service.buildNarrativePrompt(invalidSourceData, SourceType.BUSINESS_PLAN, 'Test User');
            }).toThrow('Impossible de construire le prompt étendu:');
        });

        it('should handle source data with minimal information', () => {
            // Arrange
            const minimalSourceData: SourceData = {
                id: 'minimal-id',
                name: 'Minimal Plan',
                description: '',
                data: {}
            };

            // Act
            const result = service.buildNarrativePrompt(minimalSourceData, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should include roadmap information when available', () => {
            // Act
            const result = service.buildNarrativePrompt(mockSourceData, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('Test Workstream');
            expect(result).toContain('Test Activity');
        });

        it('should include matrix data when available', () => {
            // Act
            const result = service.buildNarrativePrompt(mockSourceData, SourceType.SOLUTION_MATRIX, 'Test User');

            // Assert
            expect(result).toContain('Row 1');
            expect(result).toContain('Col 1');
        });

        it('should handle complex roadmap with multiple workstreams', () => {
            // Arrange
            const complexRoadmap: RoadmapData = {
                workstreams: [
                    {
                        id: 'ws-1',
                        name: 'Workstream 1',
                        description: 'First workstream',
                        activities: [{
                            id: 'act-1',
                            name: 'Activity 1',
                            description: 'First activity',
                            startDate: '2024-01-01',
                            endDate: '2024-02-01'
                        }]
                    },
                    {
                        id: 'ws-2',
                        name: 'Workstream 2',
                        description: 'Second workstream',
                        activities: [{
                            id: 'act-2',
                            name: 'Activity 2',
                            description: 'Second activity',
                            startDate: '2024-02-01',
                            endDate: '2024-03-01'
                        }]
                    }
                ],
                milestones: []
            };

            const complexSourceData: SourceData = {
                ...mockSourceData,
                roadmap: complexRoadmap
            };

            // Act
            const result = service.buildNarrativePrompt(complexSourceData, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('Workstream 1');
            expect(result).toContain('Workstream 2');
            expect(result).toContain('Activity 1');
            expect(result).toContain('Activity 2');
        });

        it('should handle source data with special characters', () => {
            // Arrange
            const specialCharSourceData: SourceData = {
                id: 'special-id',
                name: 'Plan with "quotes" & symbols',
                description: 'Description with àccénts and émojis 🚀',
                data: {
                    verticalHeaders: ['Row with "quotes"'],
                    horizontalHeaders: ['Col with & symbols'],
                    cells: { '0-0': 'Cell with àccénts' }
                }
            };

            // Act
            const result = service.buildNarrativePrompt(specialCharSourceData, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('Description with àccénts and émojis 🚀');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should validate generated prompt and not throw errors for valid prompts', () => {
            // Act & Assert - Should not throw
            expect(() => {
                service.buildNarrativePrompt(mockSourceData, SourceType.BUSINESS_PLAN, 'Test User');
            }).not.toThrow();
        });

        it('should handle error during prompt construction', () => {
            // Arrange
            const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
            
            // Mock a method to throw an error
            const originalMethod = service['buildPersonaIntroduction'];
            service['buildPersonaIntroduction'] = jest.fn().mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act & Assert
            expect(() => {
                service.buildNarrativePrompt(mockSourceData, SourceType.BUSINESS_PLAN, 'Test User');
            }).toThrow('Impossible de construire le prompt étendu: Test error');

            expect(consoleErrorSpy).toHaveBeenCalledWith(
                '❌ ERREUR - Échec de la construction du prompt étendu:',
                expect.any(Error)
            );

            // Restore
            service['buildPersonaIntroduction'] = originalMethod;
            consoleErrorSpy.mockRestore();
        });
    });

    describe('edge cases and error handling', () => {
        it('should handle undefined source data gracefully', () => {
            // Act & Assert
            expect(() => {
                service.buildNarrativePrompt(undefined as any, SourceType.BUSINESS_PLAN, 'Test User');
            }).toThrow('Impossible de construire le prompt étendu:');
        });

        it('should handle empty string values in source data', () => {
            // Arrange
            const emptySourceData: SourceData = {
                id: '',
                name: '',
                description: '',
                data: {}
            };

            // Act
            const result = service.buildNarrativePrompt(emptySourceData, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should handle very long source data names', () => {
            // Arrange
            const longName = 'A'.repeat(1000);
            const longSourceData: SourceData = {
                id: 'long-id',
                name: longName,
                description: 'Test Description',
                data: {}
            };

            // Act
            const result = service.buildNarrativePrompt(longSourceData, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result.length).toBeGreaterThan(1000);
        });

        it('should handle invalid dates in roadmap', () => {
            // Arrange
            const invalidDateRoadmap: RoadmapData = {
                workstreams: [{
                    id: 'ws-1',
                    name: 'Test Workstream',
                    description: 'Test Description',
                    activities: [{
                        id: 'act-1',
                        name: 'Test Activity',
                        description: 'Test Activity Description',
                        startDate: 'invalid-date',
                        endDate: 'also-invalid'
                    }]
                }],
                milestones: []
            };

            const sourceDataWithInvalidDates: SourceData = {
                id: 'test-id',
                name: 'Test Plan',
                description: 'Test Description',
                data: {},
                roadmap: invalidDateRoadmap
            };

            // Act
            const result = service.buildNarrativePrompt(sourceDataWithInvalidDates, SourceType.BUSINESS_PLAN, 'Test User');

            // Assert
            expect(result).toContain('PERSONA ET CONTEXTE:');
            expect(result.length).toBeGreaterThan(1000);
        });
    });
});