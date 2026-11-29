import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPresignedUploadUrl } from './s3';

const mockEnv = vi.hoisted(() => ({
  AWS_REGION: 'us-east-1',
  AWS_S3_BUCKET: 'duck-bucket' as string | undefined,
  AWS_ACCESS_KEY_ID: 'AKIATEST' as string | undefined,
  AWS_SECRET_ACCESS_KEY: 'secret' as string | undefined,
}));

vi.mock('@/env', () => ({ env: mockEnv }));
vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn().mockResolvedValue('https://signed.example/upload'),
}));

function lastSignCall() {
  const call = vi.mocked(getSignedUrl).mock.calls.at(-1);
  if (!call) throw new Error('getSignedUrl was not called');
  const [, command, options] = call;
  return { command: command as PutObjectCommand, options };
}

beforeEach(() => {
  vi.mocked(getSignedUrl).mockClear();
  mockEnv.AWS_S3_BUCKET = 'duck-bucket';
});

describe('createPresignedUploadUrl', () => {
  it.each(['image/gif', 'text/html'])('rejects content type %s', async (contentType) => {
    await expect(createPresignedUploadUrl({ prefix: 'uploads', contentType })).rejects.toThrow(
      `Unsupported content type: ${contentType}`,
    );
    expect(getSignedUrl).not.toHaveBeenCalled();
  });

  it.each([
    ['image/png', 'png'],
    ['image/jpeg', 'jpg'],
    ['image/webp', 'webp'],
  ])('builds a server-generated key for %s', async (contentType, ext) => {
    const { key, url } = await createPresignedUploadUrl({ prefix: 'uploads', contentType });
    expect(key).toMatch(new RegExp(`^uploads/[0-9a-f-]{36}\\.${ext}$`));
    expect(url).toBe('https://signed.example/upload');
  });

  it('signs a command carrying bucket, key and content type', async () => {
    const { key } = await createPresignedUploadUrl({
      prefix: 'uploads',
      contentType: 'image/png',
    });
    const { command } = lastSignCall();
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toMatchObject({
      Bucket: 'duck-bucket',
      Key: key,
      ContentType: 'image/png',
    });
  });

  it.each([
    [undefined, 300],
    [10, 60],
    [5000, 900],
  ])('expiresInSeconds %s signs with expiresIn %s', async (expiresInSeconds, expiresIn) => {
    await createPresignedUploadUrl({
      prefix: 'uploads',
      contentType: 'image/png',
      expiresInSeconds,
    });
    expect(lastSignCall().options).toEqual({ expiresIn });
  });

  it('throws when the bucket is not configured', async () => {
    mockEnv.AWS_S3_BUCKET = undefined;
    await expect(
      createPresignedUploadUrl({ prefix: 'uploads', contentType: 'image/png' }),
    ).rejects.toThrow('AWS_S3_BUCKET is not configured');
  });
});
