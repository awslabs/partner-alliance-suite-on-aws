import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock S3 client
const mockSend = vi.fn();

vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: vi.fn(function () {
    return { send: mockSend };
  }),
  ListObjectsV2Command: vi.fn(function (params: any) {
    return { name: 'ListObjectsV2Command', params };
  }),
  DeleteObjectsCommand: vi.fn(function (params: any) {
    return { name: 'DeleteObjectsCommand', params };
  }),
}));

describe('cleanup-handler', () => {
  let handler: () => Promise<any>;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockSend.mockReset();

    // Set env vars before importing handler
    process.env.BUCKET_NAME = 'test-bucket';
    process.env.KEEP_VERSIONS = '1';

    // Re-import to pick up env vars (handler is module-level)
    vi.resetModules();

    // Re-apply mocks after resetModules
    vi.doMock('@aws-sdk/client-s3', () => ({
      S3Client: vi.fn(function () {
        return { send: mockSend };
      }),
      ListObjectsV2Command: vi.fn(function (params: any) {
        return { name: 'ListObjectsV2Command', params };
      }),
      DeleteObjectsCommand: vi.fn(function (params: any) {
        return { name: 'DeleteObjectsCommand', params };
      }),
    }));

    const mod = await import('../../../../src/shared/cleanup/cleanup-handler');
    handler = mod.handler;
  });

  it('should return empty result when bucket has no files', async () => {
    mockSend.mockResolvedValueOnce({ Contents: [] });

    const result = await handler();

    expect(result).toEqual({
      totalVersions: 0,
      keptVersions: [],
      deletedVersions: [],
      deletedFiles: 0,
    });
    expect(mockSend).toHaveBeenCalledTimes(1);
  });

  it('should return empty result when Contents is undefined', async () => {
    mockSend.mockResolvedValueOnce({ Contents: undefined });

    const result = await handler();

    expect(result).toEqual({
      totalVersions: 0,
      keptVersions: [],
      deletedVersions: [],
      deletedFiles: 0,
    });
  });

  it('should keep the latest version and delete older ones', async () => {
    mockSend
      // ListObjectsV2
      .mockResolvedValueOnce({
        Contents: [
          { Key: 'abc123/index.js' },
          { Key: 'abc123/style.css' },
          { Key: 'def456/index.js' },
          { Key: 'def456/style.css' },
          { Key: 'index.html' },
          { Key: 'aws-config.json' },
        ],
      })
      // DeleteObjects
      .mockResolvedValueOnce({});

    const result = await handler();

    expect(result.totalVersions).toBe(2);
    expect(result.keptVersions).toHaveLength(1);
    expect(result.deletedVersions).toHaveLength(1);
    expect(result.deletedFiles).toBe(2);
    expect(mockSend).toHaveBeenCalledTimes(2);
  });

  it('should skip root files like index.html and aws-config.json', async () => {
    mockSend.mockResolvedValueOnce({
      Contents: [
        { Key: 'index.html' },
        { Key: 'aws-config.json' },
        { Key: 'version1/app.js' },
      ],
    });

    const result = await handler();

    // Only 1 version folder, kept, nothing to delete
    expect(result.totalVersions).toBe(1);
    expect(result.keptVersions).toHaveLength(1);
    expect(result.deletedVersions).toHaveLength(0);
    expect(result.deletedFiles).toBe(0);
  });

  it('should handle files without a folder prefix as otherFiles', async () => {
    mockSend.mockResolvedValueOnce({
      Contents: [
        { Key: 'standalone-file.txt' },
        { Key: 'version1/app.js' },
      ],
    });

    const result = await handler();

    expect(result.totalVersions).toBe(1);
    expect(result.deletedVersions).toHaveLength(0);
  });

  it('should return no deletions when versions <= KEEP_VERSIONS', async () => {
    mockSend.mockResolvedValueOnce({
      Contents: [
        { Key: 'abc123/index.js' },
      ],
    });

    const result = await handler();

    expect(result.totalVersions).toBe(1);
    expect(result.keptVersions).toEqual(['abc123']);
    expect(result.deletedVersions).toEqual([]);
    expect(result.deletedFiles).toBe(0);
  });

  it('should delete files in batches of 1000', async () => {
    // Create 2500 files across 3 versions to trigger multiple batches
    const contents: { Key: string }[] = [];
    // Version "aaa" - kept
    for (let i = 0; i < 10; i++) {
      contents.push({ Key: `zzz/file${i}.js` });
    }
    // Version "bbb" - deleted (1200 files to trigger 2 batches)
    for (let i = 0; i < 1200; i++) {
      contents.push({ Key: `aaa/file${i}.js` });
    }

    mockSend
      .mockResolvedValueOnce({ Contents: contents }) // list
      .mockResolvedValueOnce({}) // delete batch 1
      .mockResolvedValueOnce({}); // delete batch 2

    const result = await handler();

    expect(result.deletedFiles).toBe(1200);
    // 1 list + 2 delete batches
    expect(mockSend).toHaveBeenCalledTimes(3);
  });

  it('should throw and propagate errors from S3', async () => {
    mockSend.mockRejectedValueOnce(new Error('S3 access denied'));

    await expect(handler()).rejects.toThrow('S3 access denied');
  });

  it('should handle multiple versions and keep only KEEP_VERSIONS', async () => {
    mockSend.mockResolvedValueOnce({
      Contents: [
        { Key: 'v1/a.js' },
        { Key: 'v2/a.js' },
        { Key: 'v3/a.js' },
      ],
    });
    // Delete for v1 and v2 (sorted reverse: v3 kept, v2 and v1 deleted)
    mockSend.mockResolvedValueOnce({});

    const result = await handler();

    expect(result.totalVersions).toBe(3);
    expect(result.keptVersions).toHaveLength(1);
    expect(result.deletedVersions).toHaveLength(2);
    expect(result.deletedFiles).toBe(2);
  });
});
