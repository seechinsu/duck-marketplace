import 'server-only';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '@/env';

let client: S3Client | undefined;

function getS3(): S3Client {
  if (!client) {
    const { AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION } = env;
    // Without explicit keys the SDK default credential chain applies (the task role on ECS).
    client = new S3Client({
      region: AWS_REGION,
      ...(AWS_ACCESS_KEY_ID && AWS_SECRET_ACCESS_KEY
        ? {
            credentials: { accessKeyId: AWS_ACCESS_KEY_ID, secretAccessKey: AWS_SECRET_ACCESS_KEY },
          }
        : {}),
    });
  }
  return client;
}

function requireBucket(bucket: string | undefined): string {
  if (!bucket) {
    throw new Error('AWS_S3_BUCKET is not configured');
  }
  return bucket;
}

export async function uploadToS3({
  Bucket = env.AWS_S3_BUCKET,
  Key,
  Body,
  ContentType,
}: {
  Bucket?: string;
  Key: string;
  Body: Buffer | Uint8Array | Blob | string;
  ContentType?: string;
}) {
  const command = new PutObjectCommand({
    Bucket: requireBucket(Bucket),
    Key,
    Body,
    ContentType,
  });
  return getS3().send(command);
}

const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Signs a short-lived PUT URL for a server-generated key. The browser must send the same
 * Content-Type header. A presigned PUT cannot cap the upload size; size limits come with the upload feature.
 */
export async function createPresignedUploadUrl({
  prefix,
  contentType,
  expiresInSeconds = 300,
}: {
  prefix: string;
  contentType: string;
  expiresInSeconds?: number;
}) {
  const ext = IMAGE_EXTENSIONS[contentType];
  if (!ext) {
    throw new Error(`Unsupported content type: ${contentType}`);
  }
  const key = `${prefix}/${crypto.randomUUID()}.${ext}`;
  const command = new PutObjectCommand({
    Bucket: requireBucket(env.AWS_S3_BUCKET),
    Key: key,
    ContentType: contentType,
  });
  const url = await getSignedUrl(getS3(), command, {
    expiresIn: Math.min(900, Math.max(60, expiresInSeconds)),
  });
  return { url, key };
}
