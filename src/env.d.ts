/// <reference types="astro/client" />

type Runtime = import('@astrojs/cloudflare').Runtime<{
  DB: D1Database;
  SESSIONS: KVNamespace;
  IMAGES: R2Bucket;
  OSS_ACCESS_KEY_ID: string;
  OSS_ACCESS_KEY_SECRET: string;
  OSS_BUCKET: string;
  OSS_ENDPOINT: string;
}>;

declare namespace App {
  interface Locals extends Runtime {
    user?: {
      id: number;
      nickname: string;
      role: string;
      avatar_emoji: string;
    };
  }
}
