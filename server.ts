import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Lazy-initialized Gemini AI client
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required but missing.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API: Check status / health
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", hasApiKey: !!process.env.GEMINI_API_KEY });
});

// API: Analyze Decoded AndroidManifest.xml
app.post("/api/analyze-manifest", async (req, res) => {
  try {
    const { manifestText } = req.body;
    if (!manifestText) {
      res.status(400).json({ error: "manifestText is required." });
      return;
    }

    const ai = getAiClient();
    const prompt = `Aşağıdaki AndroidManifest.xml içeriğini analiz et ve Türkçe olarak şık ve detaylı bir açıklama raporu hazırla:
1. **Genel Bilgiler**: Paket adı (package name), uygulama adı, sürüm bilgileri (e.g., versionCode, versionName) varsa belirt.
2. **Kullanılan İzinler (Permissions)**: Uygulamanın talep ettiği Android izinlerini (CAMERA, INTERNET vb.) listele ve her birinin ne amaçla kullanıldığını kısaca açıkla. Güvenlik/gizlilik risklerini değerlendir.
3. **Ana Bileşenler (Components)**: Uygulamanın ana Activity (ekran), Service (arka plan servisi), Receiver ve Provider bileşenlerini ve giriş noktasını (Launcher Activity) belirle.
4. **Teknik Değerlendirme**: Uygulamanın yapısı hakkında genel bir AI güvenlik ve mimari yorumu yap.

Manifest Metni:
\`\`\`xml
${manifestText}
\`\`\``;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ analysis: response.text });
  } catch (error: any) {
    console.error("Manifest analysis failed:", error);
    res.status(500).json({ error: error.message || "Manifest analizi sırasında hata oluştu." });
  }
});

// API: Explain a specific file/resource inside the APK
app.post("/api/explain-file", async (req, res) => {
  try {
    const { fileName, fileContentSummary } = req.body;
    if (!fileName) {
      res.status(400).json({ error: "fileName is required." });
      return;
    }

    const ai = getAiClient();
    const prompt = `Bir Android APK dosyası içinden ayıklanan "${fileName}" isimli dosyanın ne işe yaradığını, Android ekosistemindeki rolünü ve önemini Türkçe olarak kısaca açıkla.
${fileContentSummary ? `Dosyanın içeriği veya yapısı hakkında özet bilgi:\n${fileContentSummary}` : ""}
Kullanıcıya dosyayı teknik açıdan sade ama profesyonel bir dille açıkla. Maksimum 2-3 paragraf olsun.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ explanation: response.text });
  } catch (error: any) {
    console.error("File explanation failed:", error);
    res.status(500).json({ error: error.message || "Dosya açıklaması oluşturulurken hata oluştu." });
  }
});

// API: Analyze the general extracted folder structure and package paths
app.post("/api/analyze-structure", async (req, res) => {
  try {
    const { filePaths } = req.body; // Array of file path strings
    if (!filePaths || !Array.isArray(filePaths)) {
      res.status(400).json({ error: "filePaths array is required." });
      return;
    }

    // Limit list for prompt length safety
    const samplePaths = filePaths.slice(0, 100);
    const totalFiles = filePaths.length;

    const ai = getAiClient();
    const prompt = `Bir Android APK dosyasından çıkarılan dosyaların listesi aşağıdadır. Toplamda ${totalFiles} adet dosya çıkarıldı.
Bu klasör yapısını analiz et ve uygulamanın ne tür teknolojiler kullandığını (örn. Kotlin/Java, React Native, Flutter, Unity, Xamarin vb.) tahmin et.
Ayrıca, klasörlerin (res/, assets/, lib/, META-INF/ vb.) genel olarak ne amaçla orada bulunduğunu ve ne işe yaradıklarını Türkçe olarak özetle.

Örnek Dosya Yolları (İlk 100):
${samplePaths.join("\n")}

Lütfen bu yapı temelinde uygulamanın geliştirme platformu, mimari düzeni ve kaynak dağılımı hakkında detaylı, anlaşılır ve eğitici bir Türkçe analiz raporu sun.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ analysis: response.text });
  } catch (error: any) {
    console.error("Structure analysis failed:", error);
    res.status(500).json({ error: error.message || "Yapı analizi sırasında hata oluştu." });
  }
});

// Helper: Read raw request stream as Buffer
function getRawBody(req: express.Request): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => {
      chunks.push(chunk);
    });
    req.on("end", () => {
      resolve(Buffer.concat(chunks));
    });
    req.on("error", (err) => {
      reject(err);
    });
  });
}

// API: Unzip and copy the decoded APK files into a physical folder in the workspace
app.post("/api/unzip-to-workspace", async (req, res) => {
  try {
    const fs = await import("fs");
    const JSZip = (await import("jszip")).default;
    
    const apkName = (req.headers["x-apk-name"] as string) || "unnamed_apk";
    // Sanitize folder name
    const cleanApkName = apkName.replace(/[^a-zA-Z0-9_.-]/g, "_");
    const folderName = cleanApkName.endsWith(".apk")
      ? cleanApkName.slice(0, -4)
      : cleanApkName.endsWith(".zip")
        ? cleanApkName.slice(0, -4)
        : cleanApkName;

    const buffer = await getRawBody(req);
    if (!buffer || buffer.length === 0) {
      res.status(400).json({ error: "Boş istek gövdesi. Dosya verisi alınamadı." });
      return;
    }

    const zip = new JSZip();
    const loadedZip = await zip.loadAsync(buffer);

    // Create the destination directory in the workspace root
    const destDir = path.join(process.cwd(), folderName);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const filePaths: string[] = [];
    const entries = Object.keys(loadedZip.files);

    for (const relativePath of entries) {
      const entry = loadedZip.files[relativePath];
      if (entry.dir) continue;

      const fileDestPath = path.join(destDir, relativePath);
      // Ensure target directory exists
      const fileDestDir = path.dirname(fileDestPath);
      if (!fs.existsSync(fileDestDir)) {
        fs.mkdirSync(fileDestDir, { recursive: true });
      }

      const contentBuffer = await entry.async("nodebuffer");
      fs.writeFileSync(fileDestPath, contentBuffer);
      filePaths.push(relativePath);
    }

    res.json({
      success: true,
      message: `APK çözümlendi ve '${folderName}' klasörü oluşturularak içine kopyalandı!`,
      folderPath: destDir,
      filesCopiedCount: filePaths.length,
      folderName: folderName,
    });
  } catch (err: any) {
    console.error("Workspace unzipping failed:", err);
    res.status(500).json({ error: err.message || "Dosyalar klasöre kopyalanırken bir hata oluştu." });
  }
});

// Vite Middleware & Static Fallback Setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
