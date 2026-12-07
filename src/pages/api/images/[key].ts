// 奉天F4Club — Image Serve API (Aliyun OSS)
import type { APIRoute } from 'astro';
import { getOssConfig, ossGet } from '../../../lib/oss';

export const GET: APIRoute = async ({ params, locals }) => {
  const runtime = (locals as any).runtime;
  const oss = getOssConfig(runtime?.env ?? {});
  if (!oss) {
    return new Response('Image storage is not configured', { status: 500 });
  }

  const key = params.key;
  if (!key) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const res = await ossGet(oss, key);
    if (!res) {
      return new Response('Not found', { status: 404 });
    }

    const headers = new Headers();
    headers.set('Content-Type', res.headers.get('Content-Type') || 'image/jpeg');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    const etag = res.headers.get('ETag');
    if (etag) {
      headers.set('ETag', etag);
    }

    return new Response(res.body as ReadableStream, { headers });
  } catch (e) {
    return new Response('Error', { status: 500 });
  }
};
