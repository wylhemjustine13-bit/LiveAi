import { randomUUID } from "node:crypto";
import { S3Client, CreateMultipartUploadCommand, UploadPartCommand, CompleteMultipartUploadCommand, AbortMultipartUploadCommand, PutBucketCorsCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const allowedOrigins = new Set([
  "https://liveai-wylhemjustine13-bit.vercel.app",
  "https://liveai-git-main-wylhemjustine13-bit.vercel.app",
  "https://liveai-umber.vercel.app",
  "https://liveai-ch9e5zria-wylhemjustine13-bit.vercel.app"
]);
const MAX_SIZE = 4 * 1024 * 1024 * 1024;
const PREFIX = "liveai/";

function client() {
  const clean = (value) => typeof value === "string" ? value.trim() : "";
  const B2_ENDPOINT = clean(process.env.B2_ENDPOINT);
  const B2_REGION = clean(process.env.B2_REGION);
  const B2_KEY_ID = clean(process.env.B2_KEY_ID);
  const B2_APPLICATION_KEY = clean(process.env.B2_APPLICATION_KEY);
  const B2_BUCKET_NAME = clean(process.env.B2_BUCKET_NAME);
  if (!B2_ENDPOINT || !B2_REGION || !B2_KEY_ID || !B2_APPLICATION_KEY || !B2_BUCKET_NAME) {
    throw new Error("Configuration Backblaze incomplète : une ou plusieurs variables B2_* sont absentes ou vides dans Vercel.");
  }
  return { s3: new S3Client({ region: B2_REGION, endpoint: B2_ENDPOINT, forcePathStyle: true, credentials: { accessKeyId: B2_KEY_ID, secretAccessKey: B2_APPLICATION_KEY } }), bucket: B2_BUCKET_NAME };
}
function validKey(key) { return typeof key === "string" && key.startsWith(PREFIX) && !key.includes(".."); }

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "Méthode non autorisée." }); }
  if (!req.headers.origin || !allowedOrigins.has(req.headers.origin)) return res.status(403).json({ error: "Origine non autorisée." });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const { s3, bucket } = client();
    if (body.action === "create") {
      await s3.send(new PutBucketCorsCommand({
        Bucket: bucket,
        CORSConfiguration: { CORSRules: [{
          AllowedOrigins: ["https://liveai-wylhemjustine13-bit.vercel.app", "https://liveai-git-main-wylhemjustine13-bit.vercel.app", "https://liveai-umber.vercel.app", "https://liveai-ch9e5zria-wylhemjustine13-bit.vercel.app"],
          AllowedMethods: ["PUT"],
          AllowedHeaders: ["*"],
          ExposeHeaders: ["ETag"],
          MaxAgeSeconds: 3600
        }] }
      }));
      if (typeof body.name !== "string" || !/\.gguf$/i.test(body.name)) return res.status(400).json({ error: "Seuls les fichiers .gguf sont autorisés." });
      if (!Number.isSafeInteger(body.size) || body.size <= 0 || body.size > MAX_SIZE) return res.status(400).json({ error: "La taille maximale est de 4 Go." });
      const name = body.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-180);
      const key = PREFIX + Date.now() + "-" + randomUUID() + "-" + name;
      const result = await s3.send(new CreateMultipartUploadCommand({ Bucket: bucket, Key: key, ContentType: "application/octet-stream" }));
      return res.status(200).json({ key, uploadId: result.UploadId, partSize: 64 * 1024 * 1024 });
    }
    if (body.action === "sign") {
      if (!validKey(body.key) || typeof body.uploadId !== "string" || !Number.isInteger(body.partNumber) || body.partNumber < 1 || body.partNumber > 10000) return res.status(400).json({ error: "Paramètres de transfert invalides." });
      const url = await getSignedUrl(s3, new UploadPartCommand({ Bucket: bucket, Key: body.key, UploadId: body.uploadId, PartNumber: body.partNumber }), { expiresIn: 3600 });
      return res.status(200).json({ url });
    }
    if (body.action === "complete") {
      if (!validKey(body.key) || typeof body.uploadId !== "string" || !Array.isArray(body.parts) || !body.parts.length || body.parts.length > 10000) return res.status(400).json({ error: "Liste des parties invalide." });
      const parts = body.parts.map(p => ({ PartNumber: Number(p.PartNumber), ETag: String(p.ETag || "") })).sort((a,b) => a.PartNumber-b.PartNumber);
      if (parts.some((p,i) => !Number.isInteger(p.PartNumber) || p.PartNumber !== i+1 || !p.ETag)) return res.status(400).json({ error: "Certaines parties sont manquantes." });
      const result = await s3.send(new CompleteMultipartUploadCommand({ Bucket: bucket, Key: body.key, UploadId: body.uploadId, MultipartUpload: { Parts: parts } }));
      return res.status(200).json({ ok: true, key: body.key, etag: result.ETag || null });
    }
    if (body.action === "abort") {
      if (!validKey(body.key) || typeof body.uploadId !== "string") return res.status(400).json({ error: "Paramètres d'annulation invalides." });
      await s3.send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: body.key, UploadId: body.uploadId }));
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: "Action inconnue." });
  } catch (error) {
    console.error("LiveAI Backblaze upload error:", error);
    return res.status(500).json({ error: error?.message || "Erreur du stockage Backblaze." });
  }
}
