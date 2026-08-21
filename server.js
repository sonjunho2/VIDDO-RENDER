import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 10000;
const FPS = 30;

const FORMAT_SIZES = {
  shorts: { width: 1080, height: 1920 },
  longform: { width: 1920, height: 1080 },
  square: { width: 1080, height: 1080 },
};

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);
app.options("*", cors());
app.use(express.json({ limit: "50mb" }));

const rendersDir = path.join(process.cwd(), "renders");
if (!fs.existsSync(rendersDir)) {
  fs.mkdirSync(rendersDir, { recursive: true });
}
app.use("/renders", express.static(rendersDir));

app.get("/", (req, res) => {
  res.send("VIDDO Render Server Running");
});

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

// The Remotion webpack bundle only needs to be built once. We cache the
// promise so concurrent requests reuse the same bundle instead of racing
// to rebuild it.
let bundleLocationPromise = null;
function getBundleLocation() {
  if (!bundleLocationPromise) {
    bundleLocationPromise = bundle({
      entryPoint: path.join(__dirname, "remotion", "index.jsx"),
    }).catch((error) => {
      // allow retry on next request if bundling failed
      bundleLocationPromise = null;
      throw error;
    });
  }
  return bundleLocationPromise;
}

function normalizeSubtitles(raw) {
  let subtitles = raw;

  if (typeof subtitles === "string") {
    try {
      subtitles = JSON.parse(subtitles);
    } catch {
      subtitles = [];
    }
  }

  if (!Array.isArray(subtitles)) return [];

  return subtitles
    .filter((cue) => cue && typeof cue.text === "string" && cue.text.trim())
    .map((cue, index) => {
      const start = Number(cue.start) || 0;
      const end = Number(cue.end) > start ? Number(cue.end) : start + 2;
      return { id: cue.id ?? index + 1, start, end, text: String(cue.text).trim() };
    });
}

app.post("/render-video", async (req, res) => {
  try {
    const { image, imageUrl, audio, audioUrl, subtitles, videoFormat } = req.body || {};

    const finalImage = imageUrl || image;
    const finalAudio = audioUrl || audio || null;

    if (!finalImage) {
      return res.status(400).json({ success: false, error: "imageUrl is required" });
    }

    if (typeof finalImage === "string" && finalImage.startsWith("data:")) {
      return res.status(400).json({
        success: false,
        error:
          "Render server requires a public image URL (not a base64 data URL). Upload the image to storage first.",
      });
    }

    const cues = normalizeSubtitles(subtitles);
    const size = FORMAT_SIZES[videoFormat] || FORMAT_SIZES.shorts;

    const lastCueEnd = cues.length ? Math.max(...cues.map((c) => c.end)) : 8;
    const durationInFrames = Math.max(FPS * 3, Math.round((lastCueEnd + 1) * FPS));

    const serveUrl = await getBundleLocation();

    const inputProps = {
      imageUrl: finalImage,
      audioUrl: finalAudio,
      subtitles: cues,
      width: size.width,
      height: size.height,
    };

    const composition = await selectComposition({
      serveUrl,
      id: "KenBurnsSubtitleVideo",
      inputProps,
    });

    const fileName = `viddo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp4`;
    const outputLocation = path.join(rendersDir, fileName);

    await renderMedia({
      composition: {
        ...composition,
        width: size.width,
        height: size.height,
        durationInFrames,
        fps: FPS,
      },
      serveUrl,
      codec: "h264",
      outputLocation,
      inputProps,
    });

    const publicBase = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get("host")}`;

    return res.json({
      success: true,
      videoUrl: `${publicBase}/renders/${fileName}`,
      aspectRatio: `${size.width}:${size.height}`,
      durationInFrames,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      error: error?.message || "Render failed",
    });
  }
});

app.listen(PORT, () => {
  console.log(`VIDDO Render Server running on ${PORT}`);
  // Warm up the bundle at boot so the first real request isn't slow.
  getBundleLocation().catch((error) => {
    console.error("Bundle warmup failed:", error?.message || error);
  });
});
