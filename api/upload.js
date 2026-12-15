import { handleUpload } from "@vercel/blob/client";

const allowedOrigins = new Set([
  "https://liveai-wylhemjustine13-bit.vercel.app",
  "https://liveai-git-main-wylhemjustine13-bit.vercel.app",
  "https://liveai-umber.vercel.app"
]);
const MAX_SIZE = 4 * 1024 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Méthode non autorisée." });
  }

  const origin = req.headers.origin;
  if (!origin || !allowedOrigins.has(origin)) {
    return res.status(403).json({ error: "Origine non autorisée." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let payload = {};
        try { payload = JSON.parse(clientPayload || "{}"); } catch {}
        if (!process.env.LIVEAI_UPLOAD_KEY || payload.key !== process.env.LIVEAI_UPLOAD_KEY) {
          throw new Error("Clé privée d’envoi invalide.");
        }
        if (!/\.gguf$/i.test(pathname)) {
          throw new Error("Seuls les fichiers .gguf sont autorisés.");
        }
        return {
          allowedContentTypes: ["application/octet-stream"],
          maximumSizeInBytes: MAX_SIZE,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ purpose: "LiveAI GGUF model upload" })
        };
      },
      onUploadCompleted: async ({ blob }) => {
        console.log("LiveAI GGUF upload completed", {
          pathname: blob.pathname,
          size: blob.size,
          contentType: blob.contentType
        });
      }
    });
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ error: error?.message || "Échec de l’autorisation d’envoi." });
  }
}
