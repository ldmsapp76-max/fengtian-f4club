// 奉天F4Club — Aliyun OSS access via S3-compatible SigV4 (Workers runtime)
// OSS 只接受虚拟主机风格地址：https://<bucket>.oss-cn-beijing.aliyuncs.com/<key>
// 签名用 aws4fetch（Workers 友好，基于 fetch + WebCrypto，无 Node 专属 API）。
import { AwsClient } from 'aws4fetch';

export interface OssConfig {
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  endpoint: string; // e.g. https://oss-cn-beijing.aliyuncs.com
  region: string; // e.g. cn-beijing
}

export function getOssConfig(
  env: Record<string, string | undefined>,
): OssConfig | null {
  const accessKeyId = env.OSS_ACCESS_KEY_ID;
  const secretAccessKey = env.OSS_ACCESS_KEY_SECRET;
  const bucket = env.OSS_BUCKET;
  const endpoint = env.OSS_ENDPOINT;
  if (!accessKeyId || !secretAccessKey || !bucket || !endpoint) {
    return null;
  }
  // 从 endpoint 主机名推导地域：oss-cn-beijing.aliyuncs.com -> cn-beijing
  const m = endpoint.match(/oss-([a-z0-9-]+)\.aliyuncs\.com/);
  const region = m ? m[1] : 'cn-beijing';
  return { accessKeyId, secretAccessKey, bucket, endpoint, region };
}

function ossObjectUrl(cfg: OssConfig, key: string): string {
  const base = cfg.endpoint.replace(/\/$/, '');
  const scheme = base.startsWith('http://') ? 'http' : 'https';
  const host = base.replace(/^https?:\/\//, '');
  return `${scheme}://${cfg.bucket}.${host}/${encodeURIComponent(key)}`;
}

function ossClient(cfg: OssConfig): AwsClient {
  return new AwsClient({
    accessKeyId: cfg.accessKeyId,
    secretAccessKey: cfg.secretAccessKey,
    region: cfg.region,
    service: 's3',
  });
}

/** 上传对象到 OSS，返回 OSS 的 ETag（单段上传时即 MD5 hex）。 */
export async function ossPut(
  cfg: OssConfig,
  key: string,
  body: ArrayBuffer,
  contentType: string,
): Promise<{ etag: string | null }> {
  const client = ossClient(cfg);
  const res = await client.fetch(ossObjectUrl(cfg, key), {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body,
  });
  if (!res.ok) {
    throw new Error(`OSS PUT failed: ${res.status} ${await res.text()}`);
  }
  return { etag: res.headers.get('ETag') };
}

/** 从 OSS 取对象。404 返回 null（调用方转 404），其他错误抛异常。 */
export async function ossGet(
  cfg: OssConfig,
  key: string,
): Promise<Response | null> {
  const client = ossClient(cfg);
  const res = await client.fetch(ossObjectUrl(cfg, key), { method: 'GET' });
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`OSS GET failed: ${res.status}`);
  }
  return res;
}
