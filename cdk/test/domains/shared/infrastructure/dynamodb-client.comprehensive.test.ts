import { DynamoDBRepository, createRepository, dynamoDbClient } from '../../../../src/shared/infrastructure/dynamodb-client';

// Mock AWS SDK
const mockSend = jest.fn();

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(() => ({}))
}));

jest.mock('@aws-sdk/lib-dynamodb', () => {
  return {
    DynamoDBDocumentClient: {
      from: jest.fn(() => ({
        send: jest.fn()
      }))
    },
    GetCommand: jest.fn((params) => ({ name: 'GetCommand', params })),
    PutCommand: jest.fn((params) => ({ name: 'PutCommand', params })),
    UpdateCommand: jest.fn((params) => ({ name: 'UpdateCommand', params })),
    DeleteCommand: jest.fn((params) => ({ name: 'DeleteCommand', params })),
    ScanCommand: jest.fn((params) => ({ name: 'ScanCommand', params })),
    QueryCommand: jest.fn((params) => ({ name: 'QueryCommand', params }))
  };
});

describe('DynamoDB Client - Comprehensive Tests', () => {
  let repository: DynamoDBRepository<any>;
  let mockItem: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    mockSend.mockReset();
    
    // Replace the send method with our mock
    (dynamoDbClient as any).send = mockSend;
    
    // Create repository instance
    repository = new DynamoDBRepository('TestTable');

    // Mock item data
    mockItem = {
      id: 'test-id',
      name: 'Test Item',
      description: 'Test description',
      createdAt: '2024-01-01T00:00:00.000Z'
    };
  });

  describe('DynamoDBRepository Constructor', () => {
    it('should create repository with table name', () => {
      const repo = new DynamoDBRepository('MyTable');
      expect(repo).toBeInstanceOf(DynamoDBRepository);
    });

    it('should store table name internally', () => {
      const repo = new DynamoDBRepository('MyTable');
      expect((repo as any).tableName).toBe('MyTable');
    });
  });

  describe('get method', () => {
    it('should get item by partition key only', async () => {
      mockSend.mockResolvedValue({ Item: mockItem });

      const result = await repository.get('test-id');

      expect(result).toEqual(mockItem);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'GetCommand',
          params: {
            TableName: 'TestTable',
            Key: { id: 'test-id' }
          }
        })
      );
    });

    it('should get item by partition key and sort key for CustomerReferences', async () => {
      const customerRepo = new DynamoDBRepository('CustomerReferences');
      (customerRepo as any).dynamoDbClient = { send: mockSend };
      mockSend.mockResolvedValue({ Item: mockItem });

      const result = await customerRepo.get('test-id', '2024-01-01');

      expect(result).toEqual(mockItem);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'GetCommand',
          params: {
            TableName: 'CustomerReferences',
            Key: { 
              id: 'test-id',
              createdAt: '2024-01-01'
            }
          }
        })
      );
    });

    it('should get item by partition key and sort key for PackagedOfferings', async () => {
      const packagedRepo = new DynamoDBRepository('PackagedOfferings');
      (packagedRepo as any).dynamoDbClient = { send: mockSend };
      mockSend.mockResolvedValue({ Item: mockItem });

      const result = await packagedRepo.get('test-id', '1');

      expect(result).toEqual(mockItem);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'GetCommand',
          params: {
            TableName: 'PackagedOfferings',
            Key: { 
              id: 'test-id',
              version: '1'
            }
          }
        })
      );
    });

    it('should return null when item not found', async () => {
      mockSend.mockResolvedValue({ Item: undefined });

      const result = await repository.get('non-existent');

      expect(result).toBeNull();
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(repository.get('test-id')).rejects.toThrow('DynamoDB error');
    });
  });

  describe('put method', () => {
    it('should put item successfully', async () => {
      mockSend.mockResolvedValue({});

      await repository.put(mockItem);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'PutCommand',
          params: {
            TableName: 'TestTable',
            Item: mockItem
          }
        })
      );
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(repository.put(mockItem)).rejects.toThrow('DynamoDB error');
    });

    it('should handle empty item', async () => {
      mockSend.mockResolvedValue({});

      await repository.put({});

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'PutCommand',
          params: {
            TableName: 'TestTable',
            Item: {}
          }
        })
      );
    });

    it('should handle complex nested objects', async () => {
      const complexItem = {
        id: 'complex-id',
        nested: {
          level1: {
            level2: 'deep value'
          }
        },
        array: [1, 2, 3],
        nullValue: null,
        undefinedValue: undefined
      };
      mockSend.mockResolvedValue({});

      await repository.put(complexItem);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'PutCommand',
          params: {
            TableName: 'TestTable',
            Item: complexItem
          }
        })
      );
    });
  });

  describe('update method', () => {
    it('should update item successfully', async () => {
      const updatedItem = { ...mockItem, name: 'Updated Name' };
      mockSend.mockResolvedValue({ Attributes: updatedItem });

      const key = { id: 'test-id' };
      const updateExpression = 'SET #name = :name';
      const expressionAttributeValues = { ':name': 'Updated Name' };
      const expressionAttributeNames = { '#name': 'name' };

      const result = await repository.update(
        key,
        updateExpression,
        expressionAttributeValues,
        expressionAttributeNames
      );

      expect(result).toEqual(updatedItem);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'UpdateCommand',
          params: {
            TableName: 'TestTable',
            Key: key,
            UpdateExpression: updateExpression,
            ExpressionAttributeValues: expressionAttributeValues,
            ExpressionAttributeNames: expressionAttributeNames,
            ReturnValues: 'ALL_NEW'
          }
        })
      );
    });

    it('should update item without expression attribute names', async () => {
      const updatedItem = { ...mockItem, description: 'Updated Description' };
      mockSend.mockResolvedValue({ Attributes: updatedItem });

      const key = { id: 'test-id' };
      const updateExpression = 'SET description = :desc';
      const expressionAttributeValues = { ':desc': 'Updated Description' };

      const result = await repository.update(
        key,
        updateExpression,
        expressionAttributeValues
      );

      expect(result).toEqual(updatedItem);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'UpdateCommand',
          params: {
            TableName: 'TestTable',
            Key: key,
            UpdateExpression: updateExpression,
            ExpressionAttributeValues: expressionAttributeValues,
            ExpressionAttributeNames: undefined,
            ReturnValues: 'ALL_NEW'
          }
        })
      );
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(repository.update(
        { id: 'test-id' },
        'SET #name = :name',
        { ':name': 'New Name' }
      )).rejects.toThrow('DynamoDB error');
    });
  });

  describe('delete method', () => {
    it('should delete item by partition key only', async () => {
      mockSend.mockResolvedValue({});

      await repository.delete('test-id');

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'DeleteCommand',
          params: {
            TableName: 'TestTable',
            Key: { id: 'test-id' }
          }
        })
      );
    });

    it('should delete item by partition key and sort key for CustomerReferences', async () => {
      const customerRepo = new DynamoDBRepository('CustomerReferences');
      (customerRepo as any).dynamoDbClient = { send: mockSend };
      mockSend.mockResolvedValue({});

      await customerRepo.delete('test-id', '2024-01-01');

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'DeleteCommand',
          params: {
            TableName: 'CustomerReferences',
            Key: { 
              id: 'test-id',
              createdAt: '2024-01-01'
            }
          }
        })
      );
    });

    it('should delete item by partition key and sort key for PackagedOfferings', async () => {
      const packagedRepo = new DynamoDBRepository('PackagedOfferings');
      (packagedRepo as any).dynamoDbClient = { send: mockSend };
      mockSend.mockResolvedValue({});

      await packagedRepo.delete('test-id', '1');

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'DeleteCommand',
          params: {
            TableName: 'PackagedOfferings',
            Key: { 
              id: 'test-id',
              version: '1'
            }
          }
        })
      );
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(repository.delete('test-id')).rejects.toThrow('DynamoDB error');
    });
  });

  describe('scan method', () => {
    it('should scan all items without limit', async () => {
      const items = [mockItem, { ...mockItem, id: 'test-id-2' }];
      mockSend.mockResolvedValue({ Items: items });

      const result = await repository.scan();

      expect(result.items).toEqual(items);
      expect(result.lastEvaluatedKey).toBeUndefined();
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'ScanCommand',
          params: {
            TableName: 'TestTable',
            Limit: undefined,
            ExclusiveStartKey: undefined
          }
        })
      );
    });

    it('should scan items with limit', async () => {
      const items = [mockItem];
      const lastKey = { id: 'last-key' };
      mockSend.mockResolvedValue({ 
        Items: items,
        LastEvaluatedKey: lastKey
      });

      const result = await repository.scan(10);

      expect(result.items).toEqual(items);
      expect(result.lastEvaluatedKey).toEqual(lastKey);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'ScanCommand',
          params: {
            TableName: 'TestTable',
            Limit: 10,
            ExclusiveStartKey: undefined
          }
        })
      );
    });

    it('should scan items with pagination', async () => {
      const items = [mockItem];
      const startKey = { id: 'start-key' };
      const lastKey = { id: 'last-key' };
      mockSend.mockResolvedValue({ 
        Items: items,
        LastEvaluatedKey: lastKey
      });

      const result = await repository.scan(10, startKey);

      expect(result.items).toEqual(items);
      expect(result.lastEvaluatedKey).toEqual(lastKey);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'ScanCommand',
          params: {
            TableName: 'TestTable',
            Limit: 10,
            ExclusiveStartKey: startKey
          }
        })
      );
    });

    it('should return empty array when no items found', async () => {
      mockSend.mockResolvedValue({ Items: undefined });

      const result = await repository.scan();

      expect(result.items).toEqual([]);
      expect(result.lastEvaluatedKey).toBeUndefined();
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(repository.scan()).rejects.toThrow('DynamoDB error');
    });
  });

  describe('query method', () => {
    it('should query items successfully', async () => {
      const items = [mockItem, { ...mockItem, id: 'test-id-2' }];
      mockSend.mockResolvedValue({ Items: items });

      const keyConditionExpression = 'id = :id';
      const expressionAttributeValues = { ':id': 'test-id' };

      const result = await repository.query(
        keyConditionExpression,
        expressionAttributeValues
      );

      expect(result.items).toEqual(items);
      expect(result.lastEvaluatedKey).toBeUndefined();
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'QueryCommand',
          params: {
            TableName: 'TestTable',
            KeyConditionExpression: keyConditionExpression,
            ExpressionAttributeValues: expressionAttributeValues,
            IndexName: undefined,
            Limit: undefined,
            ExclusiveStartKey: undefined
          }
        })
      );
    });

    it('should query items with index', async () => {
      const items = [mockItem];
      mockSend.mockResolvedValue({ Items: items });

      const keyConditionExpression = 'gsi1pk = :pk';
      const expressionAttributeValues = { ':pk': 'test-pk' };
      const indexName = 'GSI1';

      const result = await repository.query(
        keyConditionExpression,
        expressionAttributeValues,
        indexName
      );

      expect(result.items).toEqual(items);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'QueryCommand',
          params: {
            TableName: 'TestTable',
            KeyConditionExpression: keyConditionExpression,
            ExpressionAttributeValues: expressionAttributeValues,
            IndexName: indexName,
            Limit: undefined,
            ExclusiveStartKey: undefined
          }
        })
      );
    });

    it('should query items with limit and pagination', async () => {
      const items = [mockItem];
      const startKey = { id: 'start-key' };
      const lastKey = { id: 'last-key' };
      mockSend.mockResolvedValue({ 
        Items: items,
        LastEvaluatedKey: lastKey
      });

      const result = await repository.query(
        'id = :id',
        { ':id': 'test-id' },
        'GSI1',
        10,
        startKey
      );

      expect(result.items).toEqual(items);
      expect(result.lastEvaluatedKey).toEqual(lastKey);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'QueryCommand',
          params: {
            TableName: 'TestTable',
            KeyConditionExpression: 'id = :id',
            ExpressionAttributeValues: { ':id': 'test-id' },
            IndexName: 'GSI1',
            Limit: 10,
            ExclusiveStartKey: startKey
          }
        })
      );
    });

    it('should return empty array when no items found', async () => {
      mockSend.mockResolvedValue({ Items: undefined });

      const result = await repository.query('id = :id', { ':id': 'non-existent' });

      expect(result.items).toEqual([]);
      expect(result.lastEvaluatedKey).toBeUndefined();
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(repository.query('id = :id', { ':id': 'test-id' }))
        .rejects.toThrow('DynamoDB error');
    });
  });

  describe('queryByIndex method', () => {
    it('should query by index successfully', async () => {
      const items = [mockItem, { ...mockItem, id: 'test-id-2' }];
      mockSend.mockResolvedValue({ Items: items });

      const indexName = 'StatusIndex';
      const keyConditionExpression = 'status = :status';
      const expressionAttributeValues = { ':status': 'active' };

      const result = await repository.queryByIndex(
        indexName,
        keyConditionExpression,
        expressionAttributeValues
      );

      expect(result).toEqual(items);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'QueryCommand',
          params: {
            TableName: 'TestTable',
            KeyConditionExpression: keyConditionExpression,
            ExpressionAttributeValues: expressionAttributeValues,
            ExpressionAttributeNames: undefined,
            IndexName: indexName,
            Limit: undefined
          }
        })
      );
    });

    it('should query by index with limit', async () => {
      const items = [mockItem];
      mockSend.mockResolvedValue({ Items: items });

      const result = await repository.queryByIndex(
        'StatusIndex',
        'status = :status',
        { ':status': 'active' },
        5
      );

      expect(result).toEqual(items);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'QueryCommand',
          params: {
            TableName: 'TestTable',
            KeyConditionExpression: 'status = :status',
            ExpressionAttributeValues: { ':status': 'active' },
            ExpressionAttributeNames: undefined,
            IndexName: 'StatusIndex',
            Limit: 5
          }
        })
      );
    });

    it('should query by index with expression attribute names', async () => {
      const items = [mockItem];
      mockSend.mockResolvedValue({ Items: items });

      const expressionAttributeNames = { '#status': 'status' };

      const result = await repository.queryByIndex(
        'StatusIndex',
        '#status = :status',
        { ':status': 'active' },
        10,
        expressionAttributeNames
      );

      expect(result).toEqual(items);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'QueryCommand',
          params: {
            TableName: 'TestTable',
            KeyConditionExpression: '#status = :status',
            ExpressionAttributeValues: { ':status': 'active' },
            ExpressionAttributeNames: expressionAttributeNames,
            IndexName: 'StatusIndex',
            Limit: 10
          }
        })
      );
    });

    it('should return empty array when no items found', async () => {
      mockSend.mockResolvedValue({ Items: undefined });

      const result = await repository.queryByIndex(
        'StatusIndex',
        'status = :status',
        { ':status': 'non-existent' }
      );

      expect(result).toEqual([]);
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(repository.queryByIndex(
        'StatusIndex',
        'status = :status',
        { ':status': 'active' }
      )).rejects.toThrow('DynamoDB error');
    });
  });

  describe('createRepository factory function', () => {
    it('should create repository instance', () => {
      const repo = createRepository<any>('MyTable');
      
      expect(repo).toBeInstanceOf(DynamoDBRepository);
      expect((repo as any).tableName).toBe('MyTable');
    });

    it('should create typed repository', () => {
      interface MyItem {
        id: string;
        name: string;
      }
      
      const repo = createRepository<MyItem>('MyTable');
      
      expect(repo).toBeInstanceOf(DynamoDBRepository);
    });

    it('should create multiple repositories with different table names', () => {
      const repo1 = createRepository('Table1');
      const repo2 = createRepository('Table2');
      
      expect((repo1 as any).tableName).toBe('Table1');
      expect((repo2 as any).tableName).toBe('Table2');
      expect(repo1).not.toBe(repo2);
    });
  });

  describe('Table-specific key handling', () => {
    it('should handle APNDesignations table without sort key', async () => {
      const apnRepo = new DynamoDBRepository('APNDesignations');
      (apnRepo as any).dynamoDbClient = { send: mockSend };
      mockSend.mockResolvedValue({ Item: mockItem });

      await apnRepo.get('test-id', 'ignored-sort-key');

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'GetCommand',
          params: {
            TableName: 'APNDesignations',
            Key: { id: 'test-id' }
          }
        })
      );
    });

    it('should handle unknown table type without sort key', async () => {
      const unknownRepo = new DynamoDBRepository('UnknownTable');
      (unknownRepo as any).dynamoDbClient = { send: mockSend };
      mockSend.mockResolvedValue({ Item: mockItem });

      await unknownRepo.get('test-id', 'ignored-sort-key');

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'GetCommand',
          params: {
            TableName: 'UnknownTable',
            Key: { id: 'test-id' }
          }
        })
      );
    });
  });

  describe('Error handling edge cases', () => {
    it('should handle null responses from DynamoDB', async () => {
      mockSend.mockResolvedValue(null);

      await expect(repository.get('test-id')).rejects.toThrow();
    });

    it('should handle empty responses from DynamoDB', async () => {
      mockSend.mockResolvedValue({});

      const result = await repository.get('test-id');

      expect(result).toBeNull();
    });

    it('should handle network timeouts', async () => {
      mockSend.mockRejectedValue(new Error('Network timeout'));

      await expect(repository.get('test-id')).rejects.toThrow('Network timeout');
    });

    it('should handle access denied errors', async () => {
      mockSend.mockRejectedValue(new Error('Access denied'));

      await expect(repository.put(mockItem)).rejects.toThrow('Access denied');
    });

    it('should handle conditional check failures', async () => {
      mockSend.mockRejectedValue(new Error('ConditionalCheckFailedException'));

      await expect(repository.update(
        { id: 'test-id' },
        'SET #name = :name',
        { ':name': 'New Name' }
      )).rejects.toThrow('ConditionalCheckFailedException');
    });
  });

  describe('Integration scenarios', () => {
    it('should handle complete CRUD lifecycle', async () => {
      // Create
      mockSend.mockResolvedValueOnce({});
      await repository.put(mockItem);

      // Read
      mockSend.mockResolvedValueOnce({ Item: mockItem });
      const retrieved = await repository.get('test-id');
      expect(retrieved).toEqual(mockItem);

      // Update
      const updatedItem = { ...mockItem, name: 'Updated Name' };
      mockSend.mockResolvedValueOnce({ Attributes: updatedItem });
      const updated = await repository.update(
        { id: 'test-id' },
        'SET #name = :name',
        { ':name': 'Updated Name' },
        { '#name': 'name' }
      );
      expect(updated).toEqual(updatedItem);

      // Delete
      mockSend.mockResolvedValueOnce({});
      await repository.delete('test-id');

      expect(mockSend).toHaveBeenCalledTimes(4);
    });

    it('should handle batch operations simulation', async () => {
      const items = [
        { id: 'item-1', name: 'Item 1' },
        { id: 'item-2', name: 'Item 2' },
        { id: 'item-3', name: 'Item 3' }
      ];

      // Simulate batch put
      mockSend.mockResolvedValue({});
      for (const item of items) {
        await repository.put(item);
      }

      // Simulate scan to get all items
      mockSend.mockResolvedValue({ Items: items });
      const result = await repository.scan();

      expect(result.items).toEqual(items);
      expect(mockSend).toHaveBeenCalledTimes(4); // 3 puts + 1 scan
    });

    it('should handle pagination correctly', async () => {
      const page1Items = [{ id: 'item-1' }, { id: 'item-2' }];
      const page2Items = [{ id: 'item-3' }, { id: 'item-4' }];
      const lastKey1 = { id: 'item-2' };

      // First page
      mockSend.mockResolvedValueOnce({ 
        Items: page1Items,
        LastEvaluatedKey: lastKey1
      });
      const page1 = await repository.scan(2);

      expect(page1.items).toEqual(page1Items);
      expect(page1.lastEvaluatedKey).toEqual(lastKey1);

      // Second page
      mockSend.mockResolvedValueOnce({ 
        Items: page2Items
      });
      const page2 = await repository.scan(2, lastKey1);

      expect(page2.items).toEqual(page2Items);
      expect(page2.lastEvaluatedKey).toBeUndefined();
    });
  });

  describe('Performance and edge cases', () => {
    it('should handle large items efficiently', async () => {
      const largeItem = {
        id: 'large-item',
        data: 'x'.repeat(10000) // Large string
      };
      mockSend.mockResolvedValue({});

      const startTime = Date.now();
      await repository.put(largeItem);
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(1000);
    });

    it('should handle special characters in keys', async () => {
      const specialId = 'test-id-with-special-chars-@#$%^&*()';
      mockSend.mockResolvedValue({ Item: { id: specialId } });

      const result = await repository.get(specialId);

      expect(result?.id).toBe(specialId);
    });

    it('should handle unicode characters', async () => {
      const unicodeItem = {
        id: 'unicode-test',
        name: '测试项目',
        emoji: '🚀🎉',
        accents: 'café résumé naïve'
      };
      mockSend.mockResolvedValue({});

      await expect(repository.put(unicodeItem)).resolves.not.toThrow();
    });

    it('should handle very long table names', async () => {
      const longTableName = 'VeryLongTableName'.repeat(10);
      const longRepo = new DynamoDBRepository(longTableName);
      (longRepo as any).dynamoDbClient = { send: mockSend };
      mockSend.mockResolvedValue({});

      await expect(longRepo.put({ id: 'test' })).resolves.not.toThrow();
    });
  });

  describe('DynamoDB client configuration', () => {
    it('should have dynamoDbClient exported', () => {
      expect(dynamoDbClient).toBeDefined();
      expect(typeof dynamoDbClient.send).toBe('function');
    });

    it('should handle client configuration', () => {
      // Test that the client is properly configured
      expect(dynamoDbClient).toBeTruthy();
    });
  });
});