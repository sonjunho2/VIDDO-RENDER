import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json({ limit: "50mb" }));

app.get("/", (req, res) => {
  res.send("VIDDO Render Server Running");
});

app.post("/render-video", async (req, res) => {
  try {
    const { image, audio, subtitles } = req.body;

    console.log("Render request received");

    return res.json({
      success: true,
      videoUrl:
        "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      received: {
        image: !!image,
        audio: !!audio,
        subtitles: !!subtitles,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      error: "Render failed",
    });
  }
});

const PORT = process.env.PORT || 10000;

app.listen(PORT, () => {
  console.log(`VIDDO Render Server running on ${PORT}`);
});
