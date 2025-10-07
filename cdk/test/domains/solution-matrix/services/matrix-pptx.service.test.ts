import { MatrixPptxService } from '../../../../src/domains/solution-matrix/services/matrix-pptx.service';
import { MatrixExportData, RoadmapExportData } from '../../../../src/domains/solution-matrix/types/export.types';

// Mock JSZip
const mockZip = {
  file: jest.fn().mockReturnThis(),
  generateAsync: jest.fn().mockResolvedValue(Buffer.from('mock-pptx-content'))
};

jest.mock('jszip', () => {
  return jest.fn().mockImplementation(() => mockZip);
});

describe('MatrixPptxService', () => {
  let service: MatrixPptxService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MatrixPptxService();
  });

  const mockMatrixExportData: MatrixExportData = {
    name: 'Test Solution Matrix',
    description: 'Test matrix description',
    verticals: ['Retail', 'Healthcare', 'Finance'],
    horizontals: ['Migration', 'Analytics', 'Security'],
    cells: [
      [
        { customTexts: ['Retail migration content'], linkedReferences: [], linkedOfferings: [], isEmpty: false },
        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
      ],
      [
        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
        { customTexts: ['Healthcare analytics content'], linkedReferences: [], linkedOfferings: [], isEmpty: false },
        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
      ],
      [
        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
        { customTexts: ['Finance security content'], linkedReferences: [], linkedOfferings: [], isEmpty: false }
      ]
    ],
    voting: {
      verticalVotes: [10, 8, 12],
      horizontalVotes: [15, 9, 11]
    },
    status: 'active',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  };

  const mockRoadmapData: RoadmapExportData = {
    startQuarter: 'Q1 2024',
    endQuarter: 'Q4 2024',
    quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
    workstreams: [
      {
        name: 'Migration',
        color: '#2196F3',
        activities: [
          {
            name: 'Assessment',
            description: 'Initial assessment',
            startQuarter: 'Q1 2024',
            endQuarter: 'Q2 2024',
            status: 'active'
          }
        ],
        milestones: [
          {
            name: 'Migration Complete',
            description: 'All systems migrated',
            quarter: 'Q4 2024',
            status: 'planned'
          }
        ]
      }
    ]
  };

  describe('generatePptx', () => {
    it('should generate PPTX successfully with matrix data only', async () => {
      const result = await service.generatePptx(mockMatrixExportData);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.toString()).toBe('mock-pptx-content');
      expect(mockZip.file).toHaveBeenCalled();
      expect(mockZip.generateAsync).toHaveBeenCalledWith({ type: 'nodebuffer' });
    });

    it('should generate PPTX with matrix and roadmap data', async () => {
      const result = await service.generatePptx(mockMatrixExportData, mockRoadmapData);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
      expect(mockZip.generateAsync).toHaveBeenCalledWith({ type: 'nodebuffer' });
    });

    it('should handle matrix with minimal data', async () => {
      const minimalMatrix: MatrixExportData = {
        name: 'Minimal Matrix',
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };

      const result = await service.generatePptx(minimalMatrix);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix without description', async () => {
      const matrixWithoutDescription = {
        ...mockMatrixExportData,
        description: undefined
      };

      const result = await service.generatePptx(matrixWithoutDescription);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle empty cells', async () => {
      const matrixWithEmptyData: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1', 'Sector2'],
        horizontals: ['Service1'],
        cells: [
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: ['Some content'], linkedReferences: [], linkedOfferings: [], isEmpty: false }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithEmptyData);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix without voting data', async () => {
      const matrixWithoutVoting = {
        ...mockMatrixExportData,
        voting: undefined
      };

      const result = await service.generatePptx(matrixWithoutVoting);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle large matrix data', async () => {
      const largeMatrix: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: Array.from({ length: 10 }, (_, i) => `Sector${i + 1}`),
        horizontals: Array.from({ length: 8 }, (_, i) => `Service${i + 1}`),
        cells: Array.from({ length: 8 }, () =>
          Array.from({ length: 10 }, () => ({
            customTexts: ['Large matrix content'],
            linkedReferences: [],
            linkedOfferings: [],
            isEmpty: false
          }))
        ),
        voting: {
          verticalVotes: Array.from({ length: 10 }, (_, i) => i + 1),
          horizontalVotes: Array.from({ length: 8 }, (_, i) => i + 1)
        }
      };

      const result = await service.generatePptx(largeMatrix);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle special characters in content', async () => {
      const matrixWithSpecialChars: MatrixExportData = {
        ...mockMatrixExportData,
        name: 'Matrix with Special Chars: <>&"\'',
        description: 'Description with special chars: <>&"\'',
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: ['Content with special chars: <>&"\' and émojis 🚀'],
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithSpecialChars);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle very long content', async () => {
      const longContent = 'This is a very long content that should be handled properly by the PPTX generator. '.repeat(20);

      const matrixWithLongContent: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: [longContent],
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithLongContent);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle linked references and offerings', async () => {
      const matrixWithLinks: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: ['Content with links'],
              linkedReferences: ['ref-1', 'ref-2'],
              linkedOfferings: ['offer-1'],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithLinks);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle custom notes in cells', async () => {
      const matrixWithNotes: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: ['Content with note'],
              customNote: 'This is a custom note',
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithNotes);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });
  });

  describe('Error handling', () => {
    it('should handle JSZip errors gracefully', async () => {
      mockZip.generateAsync.mockRejectedValueOnce(new Error('JSZip error'));

      await expect(service.generatePptx(mockMatrixExportData))
        .rejects.toThrow('JSZip error');
    });

    it('should handle null matrix data', async () => {
      await expect(service.generatePptx(null as any))
        .rejects.toThrow();
    });

    it('should handle matrix with null headers', async () => {
      const matrixWithNullHeaders = {
        ...mockMatrixExportData,
        verticals: null as any,
        horizontals: null as any
      };

      await expect(service.generatePptx(matrixWithNullHeaders))
        .rejects.toThrow();
    });

    it('should handle matrix with empty headers', async () => {
      const matrixWithEmptyHeaders = {
        ...mockMatrixExportData,
        verticals: [],
        horizontals: [],
        cells: []
      };

      await expect(service.generatePptx(matrixWithEmptyHeaders))
        .rejects.toThrow('Matrix verticals are required and must be a non-empty array');
    });

    it('should handle malformed cells array', async () => {
      const matrixWithMalformedCells = {
        ...mockMatrixExportData,
        cells: null as any
      };

      await expect(service.generatePptx(matrixWithMalformedCells))
        .rejects.toThrow();
    });
  });

  describe('Data validation', () => {
    it('should handle matrix with mismatched voting data', async () => {
      const matrixWithMismatchedVoting = {
        ...mockMatrixExportData,
        voting: {
          verticalVotes: [1, 2], // Less votes than headers
          horizontalVotes: [1, 2, 3, 4] // More votes than headers
        }
      };

      const result = await service.generatePptx(matrixWithMismatchedVoting);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix with negative votes', async () => {
      const matrixWithNegativeVotes = {
        ...mockMatrixExportData,
        voting: {
          verticalVotes: [-1, -2, -3],
          horizontalVotes: [-4, -5, -6]
        }
      };

      const result = await service.generatePptx(matrixWithNegativeVotes);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix with zero votes', async () => {
      const matrixWithZeroVotes = {
        ...mockMatrixExportData,
        voting: {
          verticalVotes: [0, 0, 0],
          horizontalVotes: [0, 0, 0]
        }
      };

      const result = await service.generatePptx(matrixWithZeroVotes);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });
  });

  describe('Roadmap integration', () => {
    it('should handle roadmap with multiple workstreams', async () => {
      const complexRoadmap: RoadmapExportData = {
        ...mockRoadmapData,
        workstreams: [
          ...mockRoadmapData.workstreams,
          {
            name: 'Training',
            color: '#4CAF50',
            activities: [
              {
                name: 'Staff Training',
                description: 'Train all staff',
                startQuarter: 'Q2 2024',
                endQuarter: 'Q3 2024',
                status: 'planned'
              }
            ],
            milestones: []
          }
        ]
      };

      const result = await service.generatePptx(mockMatrixExportData, complexRoadmap);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle roadmap without workstreams', async () => {
      const emptyRoadmap: RoadmapExportData = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024',
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: []
      };

      const result = await service.generatePptx(mockMatrixExportData, emptyRoadmap);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle roadmap with activities but no milestones', async () => {
      const roadmapNoMilestones: RoadmapExportData = {
        ...mockRoadmapData,
        workstreams: [
          {
            name: 'Development',
            activities: [
              {
                name: 'Code Development',
                startQuarter: 'Q1 2024',
                endQuarter: 'Q3 2024',
                status: 'active'
              }
            ],
            milestones: []
          }
        ]
      };

      const result = await service.generatePptx(mockMatrixExportData, roadmapNoMilestones);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });
  });

  describe('Performance and edge cases', () => {
    it('should handle matrix with many empty cells', async () => {
      const matrixWithManyCells: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: Array.from({ length: 5 }, (_, i) => `Sector${i + 1}`),
        horizontals: Array.from({ length: 5 }, (_, i) => `Service${i + 1}`),
        cells: Array.from({ length: 5 }, (_, i) =>
          Array.from({ length: 5 }, (_, j) => ({
            customTexts: i === 0 && j === 0 ? ['Only one cell has content'] : [],
            linkedReferences: [],
            linkedOfferings: [],
            isEmpty: !(i === 0 && j === 0)
          }))
        )
      };

      const result = await service.generatePptx(matrixWithManyCells);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix with unicode characters', async () => {
      const matrixWithUnicode: MatrixExportData = {
        ...mockMatrixExportData,
        name: 'Matrix with Unicode: 中文 العربية русский 🌟',
        verticals: ['Secteur français', 'Sektor Deutsch', '部门中文'],
        horizontals: ['Service français', 'Dienst Deutsch', '服务中文'],
        cells: [
          [
            {
              customTexts: ['Contenu en français avec accents: éàùç'],
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: false
            },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ],
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ],
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithUnicode);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });
  });

  describe('Export options', () => {
    it('should handle custom title option', async () => {
      const customTitle = 'Custom Matrix Title';
      const options = { customTitle, includeMatrix: true, includeRoadmap: false };

      const result = await service.generatePptx(mockMatrixExportData, undefined, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle includeMatrix false option', async () => {
      const options = { includeMatrix: false, includeRoadmap: false };

      const result = await service.generatePptx(mockMatrixExportData, undefined, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle default options', async () => {
      const result = await service.generatePptx(mockMatrixExportData, undefined, {});

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });
  });

  describe('XML escaping', () => {
    it('should properly escape XML special characters', async () => {
      const matrixWithXmlChars: MatrixExportData = {
        ...mockMatrixExportData,
        name: 'Matrix with XML chars: <tag>&amp;"quote"\'apostrophe\'',
        description: 'Description with XML: <>&"\'',
        verticals: ['Sector<1>', 'Sector&2', 'Sector"3'],
        horizontals: ['Service\'1', 'Service<2>'],
        cells: [
          [
            {
              customTexts: ['Content with <XML> & "quotes" and \'apostrophes\''],
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: false
            },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ],
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithXmlChars);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle empty and null text values', async () => {
      const matrixWithEmptyText: MatrixExportData = {
        ...mockMatrixExportData,
        name: 'Valid Name', // Name cannot be empty
        description: undefined,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: ['', null as any, undefined as any, 'Valid text'],
              customNote: '',
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithEmptyText);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });
  });

  describe('Cell content formatting', () => {
    it('should handle cells with all types of content', async () => {
      const matrixWithAllContent: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: ['Custom text 1', 'Custom text 2'],
              customNote: 'This is a note',
              linkedReferences: ['ref-1', 'ref-2'],
              linkedOfferings: ['offer-1', 'offer-2'],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithAllContent);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle cells with empty arrays', async () => {
      const matrixWithEmptyArrays: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: [],
              customNote: '',
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: true
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithEmptyArrays);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle cells with null/undefined arrays', async () => {
      const matrixWithNullArrays: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: null as any,
              customNote: undefined as any,
              linkedReferences: undefined as any,
              linkedOfferings: null as any,
              isEmpty: true
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithNullArrays);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });
  });

  describe('Matrix dimensions validation', () => {
    it('should validate cell dimensions match headers', async () => {
      const matrixWithWrongDimensions: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1', 'Sector2'],
        horizontals: ['Service1', 'Service2'],
        cells: [
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
            // Missing second column
          ],
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ]
        ]
      };

      await expect(service.generatePptx(matrixWithWrongDimensions))
        .rejects.toThrow('Matrix cells row 0 must have 2 columns');
    });

    it('should validate all rows have correct column count', async () => {
      const matrixWithInconsistentRows: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1', 'Sector2'],
        horizontals: ['Service1', 'Service2'],
        cells: [
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ],
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true } // Extra column
          ]
        ]
      };

      await expect(service.generatePptx(matrixWithInconsistentRows))
        .rejects.toThrow('Matrix cells row 1 must have 2 columns');
    });
  });

  describe('Error handling edge cases', () => {
    it('should handle different error types', async () => {
      // Test with string error
      mockZip.generateAsync.mockRejectedValueOnce('String error');

      await expect(service.generatePptx(mockMatrixExportData))
        .rejects.toThrow('Erreur de génération PPTX Matrix: String error');
    });

    it('should handle null error', async () => {
      mockZip.generateAsync.mockRejectedValueOnce(null);

      await expect(service.generatePptx(mockMatrixExportData))
        .rejects.toThrow('Erreur de génération PPTX Matrix: Null error');
    });

    it('should handle undefined error', async () => {
      mockZip.generateAsync.mockRejectedValueOnce(undefined);

      await expect(service.generatePptx(mockMatrixExportData))
        .rejects.toThrow('Erreur de génération PPTX Matrix: Undefined error');
    });

    it('should handle object error without message', async () => {
      mockZip.generateAsync.mockRejectedValueOnce({ someProperty: 'value' });

      await expect(service.generatePptx(mockMatrixExportData))
        .rejects.toThrow('Erreur de génération PPTX Matrix: [object Object]');
    });

    it('should handle primitive error types', async () => {
      mockZip.generateAsync.mockRejectedValueOnce(42);

      await expect(service.generatePptx(mockMatrixExportData))
        .rejects.toThrow('Erreur de génération PPTX Matrix: 42');
    });
  });

  describe('Private method coverage', () => {
    it('should handle matrix with no slides generated', async () => {
      const options = { includeMatrix: false, includeRoadmap: false };

      const result = await service.generatePptx(mockMatrixExportData, undefined, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
      // Should generate empty slide when no content is included
    });

    it('should handle matrix with complex cell content formatting', async () => {
      const matrixWithComplexContent: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: ['Text 1', 'Text 2', 'Text 3'],
              customNote: 'Complex note with multiple lines\nLine 2\nLine 3',
              linkedReferences: ['ref-1', 'ref-2', 'ref-3'],
              linkedOfferings: ['offer-1', 'offer-2'],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithComplexContent);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix with empty content but not marked as empty', async () => {
      const matrixWithEmptyContent: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: [],
              customNote: '',
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: false // Not marked as empty but has no content
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithEmptyContent);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix with whitespace-only content', async () => {
      const matrixWithWhitespace: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: ['   ', '\t\n', '  \r\n  '],
              customNote: '   ',
              linkedReferences: ['  ', ''],
              linkedOfferings: ['\t'],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithWhitespace);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix with mixed empty and valid references', async () => {
      const matrixWithMixedRefs: MatrixExportData = {
        ...mockMatrixExportData,
        verticals: ['Sector1'],
        horizontals: ['Service1'],
        cells: [
          [
            {
              customTexts: ['Valid text'],
              customNote: 'Valid note',
              linkedReferences: ['', 'valid-ref', '', 'another-ref', '   '],
              linkedOfferings: ['valid-offer', '', '  ', 'another-offer'],
              isEmpty: false
            }
          ]
        ]
      };

      const result = await service.generatePptx(matrixWithMixedRefs);

      expect(result).toBeInstanceOf(Buffer);
      expect(mockZip.file).toHaveBeenCalled();
    });

    it('should handle matrix name validation edge cases', async () => {
      const matrixWithInvalidName = {
        ...mockMatrixExportData,
        name: null as any
      };

      await expect(service.generatePptx(matrixWithInvalidName))
        .rejects.toThrow('Matrix name is required and must be a string');
    });

    it('should handle matrix horizontals validation edge cases', async () => {
      const matrixWithInvalidHorizontals = {
        ...mockMatrixExportData,
        horizontals: null as any
      };

      await expect(service.generatePptx(matrixWithInvalidHorizontals))
        .rejects.toThrow('Matrix horizontals are required and must be a non-empty array');
    });

    it('should handle error with toString method', async () => {
      const errorWithToString = {
        toString: () => 'Custom toString error'
      };
      mockZip.generateAsync.mockRejectedValueOnce(errorWithToString);

      await expect(service.generatePptx(mockMatrixExportData))
        .rejects.toThrow('Erreur de génération PPTX Matrix: Custom toString error');
    });
  });
});