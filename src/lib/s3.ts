import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

export async function uploadToS3({
  Bucket = process.env.AWS_S3_BUCKET || '',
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
    Bucket,
    Key,
    Body,
    ContentType,
  });
  return s3.send(command);
} 