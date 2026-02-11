import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock seulement randomUUID, pas tout le module crypto
const mockUuid = 'test-uuid-123';
vi.mock('crypto', async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    randomUUID: vi.fn(() => mockUuid)
  };
});

// Mock AWS SDK
const mockSend = vi.fn();
vi.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: vi.fn().mockImplementation(function() { return {}; })
}));

vi.mock('@aws-sdk/lib-dynamodb', () => {
  return {
    DynamoDBDocumentClient: {
      from: vi.fn(() => ({
        send: mockSend
      }))
    },
    PutCommand: vi.fn(function(params) { return { name: 'PutCommand', input: params }; }),
    GetCommand: vi.fn(function(params) { return { name: 'GetCommand', input: params }; }),
    UpdateCommand: vi.fn(function(params) { return { name: 'UpdateCommand', input: params }; }),
    DeleteCommand: vi.fn(function(params) { return { name: 'DeleteCommand', input: params }; }),
    ScanCommand: vi.fn(function(params) { return { name: 'ScanCommand', input: params }; }),
    QueryCommand: vi.fn(function(params) { return { name: 'QueryCommand', input: params }; })
  };
});

import { WorkingBackwardsService } from '../../../../src/domains/cvp/services/working-backwards.service';
import { 
  CreateWorkingBackwardsAnalysisRequest,
  UpdateWorkingBackwardsAnalysisRequest,
  CreateWorkingBackwardsPostItRequest,
  UpdateWorkingBackwardsPostItRequest,
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt,
  WorkingBackwardsQuestion
} from '../../../../src/domains/cvp/types';

describe('WorkingBackwardsService', () => {
  let workingBackwardsService: WorkingBackwardsService;

  const mockAnalysis: WorkingBackwardsAnalysis = {
    id: 'test-uuid-123',
    cvpId: 'cvp-123',
    title: 'Test Analysis',
    description: 'Test description',
    postIts: [],
    currentStep: 'customer',
    isCompleted: false,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-123',
    updatedBy: 'user-123'
  };

  const mockPostIt: WorkingBackwardsPostIt = {
    id: 'postit-uuid-123',
    content: 'Test post-it content',
    question: 'customer',
    votes: 0,
    position: { x: 100, y: 200 },
    connections: [],
    stackParentId: undefined,
    stackChildren: [],
    stackOrder: 0,
    connectionsRight: [],
    connectionsLeft: [],
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-123',
    updatedBy: 'user-123'
  };

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    mockSend.mockReset();
    
    // Mock environment
    process.env.WORKING_BACKWARDS_ANALYSIS_TABLE_NAME = 'test-analysis-table';
    process.env.WORKING_BACKWARDS_POSTIT_TABLE_NAME = 'test-postit-table';
    
    workingBackwardsService = new WorkingBackwardsService();
    
    // Replace the send method with our mock (comme dans les tests CVP)
    (workingBackwardsService as any).docClient.send = mockSend;
    
    // Mock console methods
    vi.spyOn(console, 'log').mockImplementation();
    vi.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createAnalysis', () => {
    const validCreateRequest: CreateWorkingBackwardsAnalysisRequest = {
      cvpId: 'cvp-123',
      title: 'Test Analysis',
      description: 'Test description'
    };

    it('should create an analysis successfully', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await workingBackwardsService.createAnalysis(validCreateRequest, 'user-123');

      expect(result).toEqual(expect.objectContaining({
        id: 'test-uuid-123',
        cvpId: 'cvp-123',
        title: 'Test Analysis',
        description: 'Test description',
        postIts: [],
        currentStep: 'customer',
        isCompleted: false,
        createdBy: 'user-123',
        updatedBy: 'user-123'
      }));

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-analysis-table',
            Item: expect.objectContaining({
              id: 'test-uuid-123',
              cvpId: 'cvp-123',
              title: 'Test Analysis'
            })
          })
        })
      );
    });

    it('should create analysis without userId', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await workingBackwardsService.createAnalysis(validCreateRequest);

      expect(result.createdBy).toBeUndefined();
      expect(result.updatedBy).toBeUndefined();
    });

    it('should create analysis without description', async () => {
      mockSend.mockResolvedValueOnce({});

      const requestWithoutDescription = {
        cvpId: 'cvp-123',
        title: 'Test Analysis'
      };

      const result = await workingBackwardsService.createAnalysis(requestWithoutDescription);

      expect(result.description).toBeUndefined();
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.createAnalysis(validCreateRequest))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('getAnalysisById', () => {
    it('should get analysis successfully', async () => {
      mockSend.mockResolvedValueOnce({
        Item: mockAnalysis
      });

      const result = await workingBackwardsService.getAnalysisById('test-id');

      expect(result).toEqual(mockAnalysis);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-analysis-table',
            Key: { id: 'test-id' }
          })
        })
      );
    });

    it('should return null when analysis not found', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await workingBackwardsService.getAnalysisById('non-existent-id');

      expect(result).toBeNull();
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.getAnalysisById('test-id'))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('getAnalysisByCvpId', () => {
    it('should get analysis by CVP ID successfully', async () => {
      mockSend.mockResolvedValueOnce({
        Items: [mockAnalysis]
      });

      const result = await workingBackwardsService.getAnalysisByCvpId('cvp-123');

      expect(result).toEqual(mockAnalysis);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-analysis-table',
            FilterExpression: 'cvpId = :cvpId',
            ExpressionAttributeValues: {
              ':cvpId': 'cvp-123'
            }
          })
        })
      );
    });

    it('should return null when no analysis found for CVP', async () => {
      mockSend.mockResolvedValueOnce({
        Items: []
      });

      const result = await workingBackwardsService.getAnalysisByCvpId('non-existent-cvp');

      expect(result).toBeNull();
    });

    it('should return first analysis when multiple found', async () => {
      const secondAnalysis = { ...mockAnalysis, id: 'analysis-2' };
      mockSend.mockResolvedValueOnce({
        Items: [mockAnalysis, secondAnalysis]
      });

      const result = await workingBackwardsService.getAnalysisByCvpId('cvp-123');

      expect(result).toEqual(mockAnalysis);
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.getAnalysisByCvpId('cvp-123'))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('updateAnalysis', () => {
    const validUpdateRequest: UpdateWorkingBackwardsAnalysisRequest = {
      id: 'test-id',
      title: 'Updated Analysis',
      currentStep: 'problem',
      isCompleted: true
    };

    beforeEach(() => {
      // Mock successful update
      mockSend.mockResolvedValueOnce({ Attributes: { ...mockAnalysis, ...validUpdateRequest } });
    });

    it('should update analysis successfully', async () => {
      const result = await workingBackwardsService.updateAnalysis(validUpdateRequest, 'user-456');

      expect(result).toEqual(expect.objectContaining({
        id: 'test-id',
        title: 'Updated Analysis',
        currentStep: 'problem',
        isCompleted: true
      }));

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-analysis-table',
            Key: { id: 'test-id' },
            ReturnValues: 'ALL_NEW'
          })
        })
      );
    });

    it('should update analysis without userId', async () => {
      await workingBackwardsService.updateAnalysis(validUpdateRequest);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            UpdateExpression: expect.not.stringContaining('updatedBy')
          })
        })
      );
    });

    it('should handle partial updates', async () => {
      const partialUpdate = { id: 'test-id', title: 'Only Title Updated' };

      await workingBackwardsService.updateAnalysis(partialUpdate);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            UpdateExpression: expect.stringContaining('#title = :title')
          })
        })
      );
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockReset().mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.updateAnalysis(validUpdateRequest))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('deleteAnalysis', () => {
    it('should delete analysis and associated post-its successfully', async () => {
      // Mock getPostItsByAnalysisId to return some post-its
      mockSend
        .mockResolvedValueOnce({ Items: [mockPostIt] }) // getPostItsByAnalysisId
        .mockResolvedValueOnce({}) // deletePostIt
        .mockResolvedValueOnce({}); // deleteAnalysis

      await workingBackwardsService.deleteAnalysis('test-id');

      expect(mockSend).toHaveBeenCalledTimes(3);
      
      // Should delete post-its first
      expect(mockSend).toHaveBeenNthCalledWith(2, 
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table'
          })
        })
      );
      
      // Then delete analysis
      expect(mockSend).toHaveBeenNthCalledWith(3,
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-analysis-table',
            Key: { id: 'test-id' }
          })
        })
      );
    });

    it('should delete analysis when no post-its exist', async () => {
      mockSend
        .mockResolvedValueOnce({ Items: [] }) // getPostItsByAnalysisId returns empty
        .mockResolvedValueOnce({}); // deleteAnalysis

      await workingBackwardsService.deleteAnalysis('test-id');

      expect(mockSend).toHaveBeenCalledTimes(2);
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.deleteAnalysis('test-id'))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('createPostIt', () => {
    const validCreatePostItRequest: CreateWorkingBackwardsPostItRequest = {
      analysisId: 'analysis-123',
      content: 'Test post-it content',
      question: 'customer',
      position: { x: 100, y: 200 }
    };

    it('should create post-it successfully', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await workingBackwardsService.createPostIt(validCreatePostItRequest, 'user-123');

      expect(result).toEqual(expect.objectContaining({
        id: 'test-uuid-123',
        content: 'Test post-it content',
        question: 'customer',
        position: { x: 100, y: 200 },
        votes: 0,
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdBy: 'user-123',
        updatedBy: 'user-123'
      }));

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table',
            Item: expect.objectContaining({
              id: 'test-uuid-123',
              content: 'Test post-it content',
              question: 'customer'
            })
          })
        })
      );
    });

    it('should create post-it without userId', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await workingBackwardsService.createPostIt(validCreatePostItRequest);

      expect(result.createdBy).toBeUndefined();
      expect(result.updatedBy).toBeUndefined();
    });

    it('should create post-it with optional fields', async () => {
      mockSend.mockResolvedValueOnce({});

      const requestWithOptionals = {
        ...validCreatePostItRequest,
        stackParentId: 'parent-123',
        stackChildren: ['child-1', 'child-2'],
        stackOrder: 2,
        connectionsRight: ['right-1'],
        connectionsLeft: ['left-1']
      };

      const result = await workingBackwardsService.createPostIt(requestWithOptionals);

      expect(result).toEqual(expect.objectContaining({
        stackParentId: 'parent-123',
        stackChildren: ['child-1', 'child-2'],
        stackOrder: 2,
        connectionsRight: ['right-1'],
        connectionsLeft: ['left-1']
      }));
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.createPostIt(validCreatePostItRequest))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('getPostItById', () => {
    it('should get post-it successfully', async () => {
      mockSend.mockResolvedValueOnce({
        Item: mockPostIt
      });

      const result = await workingBackwardsService.getPostItById('postit-id');

      expect(result).toEqual(mockPostIt);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table',
            Key: { id: 'postit-id' }
          })
        })
      );
    });

    it('should return null when post-it not found', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await workingBackwardsService.getPostItById('non-existent-id');

      expect(result).toBeNull();
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.getPostItById('postit-id'))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('getPostItsByAnalysisId', () => {
    it('should get post-its by analysis ID successfully', async () => {
      const postIts = [mockPostIt, { ...mockPostIt, id: 'postit-2' }];
      mockSend.mockResolvedValueOnce({
        Items: postIts
      });

      const result = await workingBackwardsService.getPostItsByAnalysisId('analysis-123');

      expect(result).toEqual(postIts);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table',
            FilterExpression: 'analysisId = :analysisId',
            ExpressionAttributeValues: {
              ':analysisId': 'analysis-123'
            }
          })
        })
      );
    });

    it('should return empty array when no post-its found', async () => {
      mockSend.mockResolvedValueOnce({
        Items: []
      });

      const result = await workingBackwardsService.getPostItsByAnalysisId('analysis-123');

      expect(result).toEqual([]);
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.getPostItsByAnalysisId('analysis-123'))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('updatePostIt', () => {
    const validUpdatePostItRequest: UpdateWorkingBackwardsPostItRequest = {
      id: 'postit-id',
      content: 'Updated content',
      position: { x: 150, y: 250 },
      votes: 5
    };

    beforeEach(() => {
      mockSend.mockResolvedValueOnce({ Attributes: { ...mockPostIt, ...validUpdatePostItRequest } });
    });

    it('should update post-it successfully', async () => {
      const result = await workingBackwardsService.updatePostIt(validUpdatePostItRequest, 'user-456');

      expect(result).toEqual(expect.objectContaining({
        id: 'postit-id',
        content: 'Updated content',
        position: { x: 150, y: 250 },
        votes: 5
      }));

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table',
            Key: { id: 'postit-id' },
            ReturnValues: 'ALL_NEW'
          })
        })
      );
    });

    it('should update post-it without userId', async () => {
      await workingBackwardsService.updatePostIt(validUpdatePostItRequest);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            UpdateExpression: expect.not.stringContaining('updatedBy')
          })
        })
      );
    });

    it('should handle partial updates', async () => {
      const partialUpdate = { id: 'postit-id', content: 'Only content updated' };

      await workingBackwardsService.updatePostIt(partialUpdate);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            UpdateExpression: expect.stringContaining('content = :content')
          })
        })
      );
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockReset().mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.updatePostIt(validUpdatePostItRequest))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('deletePostIt', () => {
    it('should delete post-it successfully', async () => {
      mockSend.mockResolvedValueOnce({});

      await workingBackwardsService.deletePostIt('postit-id');

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table',
            Key: { id: 'postit-id' }
          })
        })
      );
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.deletePostIt('postit-id'))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('voteForPostIt', () => {
    it('should increment post-it votes successfully', async () => {
      const updatedPostIt = { ...mockPostIt, votes: 1 };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.voteForPostIt('postit-id');

      expect(result).toEqual(updatedPostIt);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table',
            Key: { id: 'postit-id' },
            UpdateExpression: expect.stringContaining('ADD votes :increment'),
            ExpressionAttributeValues: expect.objectContaining({
              ':increment': 1
            }),
            ReturnValues: 'ALL_NEW'
          })
        })
      );
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.voteForPostIt('postit-id'))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('unvoteForPostIt', () => {
    it('should decrement post-it votes successfully', async () => {
      const updatedPostIt = { ...mockPostIt, votes: -1 };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.unvoteForPostIt('postit-id');

      expect(result).toEqual(updatedPostIt);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table',
            Key: { id: 'postit-id' },
            UpdateExpression: expect.stringContaining('ADD votes :decrement'),
            ExpressionAttributeValues: expect.objectContaining({
              ':decrement': -1
            }),
            ReturnValues: 'ALL_NEW'
          })
        })
      );
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(workingBackwardsService.unvoteForPostIt('postit-id'))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('updateAnalysis', () => {
    it('should update analysis with all fields', async () => {
      const updateRequest: UpdateWorkingBackwardsAnalysisRequest = {
        id: 'analysis-123',
        title: 'Updated Title',
        description: 'Updated Description',
        postIts: ['postit-1', 'postit-2'],
        currentStep: 'solution',
        isCompleted: true
      };

      const updatedAnalysis = { ...mockAnalysis, ...updateRequest };
      mockSend.mockResolvedValueOnce({ Attributes: updatedAnalysis });

      const result = await workingBackwardsService.updateAnalysis(updateRequest, 'user-456');

      expect(result).toEqual(updatedAnalysis);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-analysis-table',
            Key: { id: 'analysis-123' },
            UpdateExpression: expect.stringContaining('SET'),
            ReturnValues: 'ALL_NEW'
          })
        })
      );
    });

    it('should update analysis with only title', async () => {
      const updateRequest: UpdateWorkingBackwardsAnalysisRequest = {
        id: 'analysis-123',
        title: 'New Title Only'
      };

      const updatedAnalysis = { ...mockAnalysis, title: 'New Title Only' };
      mockSend.mockResolvedValueOnce({ Attributes: updatedAnalysis });

      const result = await workingBackwardsService.updateAnalysis(updateRequest);

      expect(result).toEqual(updatedAnalysis);
      expect(mockSend).toHaveBeenCalled();
    });

    it('should update analysis with only description', async () => {
      const updateRequest: UpdateWorkingBackwardsAnalysisRequest = {
        id: 'analysis-123',
        description: 'New Description Only'
      };

      const updatedAnalysis = { ...mockAnalysis, description: 'New Description Only' };
      mockSend.mockResolvedValueOnce({ Attributes: updatedAnalysis });

      const result = await workingBackwardsService.updateAnalysis(updateRequest);

      expect(result).toEqual(updatedAnalysis);
    });

    it('should update analysis with only postIts', async () => {
      const updateRequest: UpdateWorkingBackwardsAnalysisRequest = {
        id: 'analysis-123',
        postIts: ['new-postit-1']
      };

      const updatedAnalysis = { ...mockAnalysis, postIts: ['new-postit-1'] };
      mockSend.mockResolvedValueOnce({ Attributes: updatedAnalysis });

      const result = await workingBackwardsService.updateAnalysis(updateRequest);

      expect(result).toEqual(updatedAnalysis);
    });

    it('should update analysis with only currentStep', async () => {
      const updateRequest: UpdateWorkingBackwardsAnalysisRequest = {
        id: 'analysis-123',
        currentStep: 'value'
      };

      const updatedAnalysis = { ...mockAnalysis, currentStep: 'value' };
      mockSend.mockResolvedValueOnce({ Attributes: updatedAnalysis });

      const result = await workingBackwardsService.updateAnalysis(updateRequest);

      expect(result).toEqual(updatedAnalysis);
    });

    it('should update analysis with only isCompleted', async () => {
      const updateRequest: UpdateWorkingBackwardsAnalysisRequest = {
        id: 'analysis-123',
        isCompleted: true
      };

      const updatedAnalysis = { ...mockAnalysis, isCompleted: true };
      mockSend.mockResolvedValueOnce({ Attributes: updatedAnalysis });

      const result = await workingBackwardsService.updateAnalysis(updateRequest);

      expect(result).toEqual(updatedAnalysis);
    });

    it('should update analysis without userId', async () => {
      const updateRequest: UpdateWorkingBackwardsAnalysisRequest = {
        id: 'analysis-123',
        title: 'Updated without user'
      };

      const updatedAnalysis = { ...mockAnalysis, title: 'Updated without user' };
      mockSend.mockResolvedValueOnce({ Attributes: updatedAnalysis });

      const result = await workingBackwardsService.updateAnalysis(updateRequest);

      expect(result).toEqual(updatedAnalysis);
    });
  });

  describe('updatePostIt', () => {
    it('should update post-it with all fields', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        content: 'Updated content',
        question: 'solution',
        votes: 5,
        position: { x: 200, y: 300 },
        connections: ['conn-1'],
        stackParentId: 'parent-123',
        stackChildren: ['child-1'],
        stackOrder: 2,
        connectionsRight: ['right-1'],
        connectionsLeft: ['left-1']
      };

      const updatedPostIt = { ...mockPostIt, ...updateRequest };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest, 'user-456');

      expect(result).toEqual(updatedPostIt);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-postit-table',
            Key: { id: 'postit-123' },
            ReturnValues: 'ALL_NEW'
          })
        })
      );
    });

    it('should update post-it with only content', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        content: 'New content only'
      };

      const updatedPostIt = { ...mockPostIt, content: 'New content only' };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should update post-it with only question', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        question: 'value'
      };

      const updatedPostIt = { ...mockPostIt, question: 'value' };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should update post-it with only votes', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        votes: 10
      };

      const updatedPostIt = { ...mockPostIt, votes: 10 };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should update post-it with only position', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        position: { x: 500, y: 600 }
      };

      const updatedPostIt = { ...mockPostIt, position: { x: 500, y: 600 } };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should update post-it with only connections', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        connections: ['new-conn-1', 'new-conn-2']
      };

      const updatedPostIt = { ...mockPostIt, connections: ['new-conn-1', 'new-conn-2'] };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should remove stackParentId when set to null', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        stackParentId: null
      };

      const updatedPostIt = { ...mockPostIt, stackParentId: undefined };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            UpdateExpression: expect.stringContaining('REMOVE stackParentId')
          })
        })
      );
    });

    it('should update post-it with stackParentId', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        stackParentId: 'new-parent-id'
      };

      const updatedPostIt = { ...mockPostIt, stackParentId: 'new-parent-id' };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should update post-it with stackChildren', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        stackChildren: ['child-1', 'child-2']
      };

      const updatedPostIt = { ...mockPostIt, stackChildren: ['child-1', 'child-2'] };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should update post-it with stackOrder', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        stackOrder: 5
      };

      const updatedPostIt = { ...mockPostIt, stackOrder: 5 };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should update post-it with connectionsRight', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        connectionsRight: ['right-1', 'right-2']
      };

      const updatedPostIt = { ...mockPostIt, connectionsRight: ['right-1', 'right-2'] };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });

    it('should update post-it with connectionsLeft', async () => {
      const updateRequest: UpdateWorkingBackwardsPostItRequest = {
        id: 'postit-123',
        connectionsLeft: ['left-1', 'left-2']
      };

      const updatedPostIt = { ...mockPostIt, connectionsLeft: ['left-1', 'left-2'] };
      mockSend.mockResolvedValueOnce({ Attributes: updatedPostIt });

      const result = await workingBackwardsService.updatePostIt(updateRequest);

      expect(result).toEqual(updatedPostIt);
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});