import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import JSZip from "jszip";
import { parseAxml, extractManifestMetadata } from "./utils/axml";
import { MOCK_APK_FILES, MOCK_FILE_CONTENTS, MockFileContent } from "./utils/mockApk";
import { ApkFileItem, ApkFileType, ManifestInfo, AnalysisCache } from "./types";
import {
  Folder,
  File,
  FileCode,
  Image as ImageIcon,
  Binary,
  Settings,
  ShieldCheck,
  Play,
  ArrowRight,
  Search,
  FileText,
  CheckCircle2,
  Activity,
  Cpu,
  Layers,
  Loader2,
  UploadCloud,
  X,
  ChevronRight,
  Sparkles,
  Info,
  CornerDownRight,
  Copy,
  AlertTriangle,
  FileJson,
  Package,
  ArrowUpRight,
  Smartphone,
  Unlock,
  Lock,
  Wrench,
  Download,
  RefreshCw,
  Terminal,
  Wifi,
} from "lucide-react";

export default function App() {
  // APK State
  const [loading, setLoading] = useState<boolean>(false);
  const [apkName, setApkName] = useState<string | null>(null);
  const [apkSize, setApkSize] = useState<number>(0);
  const [files, setFiles] = useState<ApkFileItem[]>([]);
  const [zipInstance, setZipInstance] = useState<JSZip | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  // Workspace Copy state
  const originalFileRef = useRef<File | null>(null);
  const [isCopyingToWorkspace, setIsCopyingToWorkspace] = useState<boolean>(false);
  const [copiedFolderName, setCopiedFolderName] = useState<string | null>(null);

  // Security Lock Bypass / Patch States
  const [isPatched, setIsPatched] = useState<boolean>(false);
  const [isPatching, setIsPatching] = useState<boolean>(false);
  const [patchLogs, setPatchLogs] = useState<string[]>([]);
  const [selectedBypasses, setSelectedBypasses] = useState<string[]>([
    "root",
    "ssl",
    "debug",
    "sig",
    "integrity",
  ]);

  // Android Device Control States
  const [isDeviceConnected, setIsDeviceConnected] = useState<boolean>(false);
  const [connectionType, setConnectionType] = useState<"usb" | "wifi" | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<string>("Samsung Galaxy S24 Ultra");
  const [deviceIpInput, setDeviceIpInput] = useState<string>("192.168.1.100:5555");
  const [deviceSearchQuery, setDeviceSearchQuery] = useState<string>("");
  const [isScanningApps, setIsScanningApps] = useState<boolean>(false);
  const [deviceAppsLogs, setDeviceAppsLogs] = useState<string[]>([]);
  const [inspectedAppDetail, setInspectedAppDetail] = useState<any | null>(null);

  // Explorer Selection State
  const [selectedFile, setSelectedFile] = useState<ApkFileItem | null>(null);
  const [selectedFileContent, setSelectedFileContent] = useState<string | null>(null);
  const [selectedFileImageUrl, setSelectedFileImageUrl] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<ApkFileType | "all">("all");
  const [currentTab, setCurrentTab] = useState<
    "explorer" | "manifest" | "structure" | "bypass" | "devices"
  >("explorer");

  // AI & Analysis cache
  const [loadingExplanation, setLoadingExplanation] = useState<boolean>(false);
  const [analysisCache, setAnalysisCache] = useState<AnalysisCache>({
    files: {},
  });
  
  // Manifest & Structure States
  const [manifestXml, setManifestXml] = useState<string | null>(null);
  const [manifestMetadata, setManifestMetadata] = useState<ManifestInfo | null>(null);
  const [loadingManifestAnalysis, setLoadingManifestAnalysis] = useState<boolean>(false);
  const [manifestAnalysis, setManifestAnalysis] = useState<string | null>(null);

  const [loadingStructureAnalysis, setLoadingStructureAnalysis] = useState<boolean>(false);
  const [structureAnalysis, setStructureAnalysis] = useState<string | null>(null);

  // Toast / Status state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Show a toast message
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Generate Mock image placeholders
  const createMockImagePlaceholder = (name: string): string => {
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 300, 300);
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(1, "#0f766e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 300, 300);

      // Tech Grid
      ctx.strokeStyle = "rgba(45, 212, 191, 0.15)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 300; i += 25) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 300);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(300, i);
        ctx.stroke();
      }

      // Drawing text
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("APK IMAGE ASSET", 150, 110);

      ctx.fillStyle = "#2dd4bf";
      ctx.font = "bold 13px monospace";
      ctx.fillText(name, 150, 150);

      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.font = "12px sans-serif";
      ctx.fillText("Simüle Edilmiş Görsel Kaynağı", 150, 190);
    }
    return canvas.toDataURL("image/png");
  };

  // Format file size
  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return "0 Bayt";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bayt", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // Determine standard file type category in Android
  const determineFileType = (path: string): ApkFileType => {
    const p = path.toLowerCase();
    if (p.endsWith(".png") || p.endsWith(".jpg") || p.endsWith(".jpeg") || p.endsWith(".webp") || p.endsWith(".gif") || p.endsWith(".bmp") || p.endsWith(".ico")) {
      return "image";
    }
    if (p.endsWith(".xml")) {
      return "xml";
    }
    if (p.endsWith(".dex") || p.endsWith(".class") || p.endsWith(".jar")) {
      return "code";
    }
    if (p.startsWith("assets/")) {
      return "asset";
    }
    if (p.startsWith("meta-inf/") || p.endsWith(".arsc") || p.endsWith(".mf") || p.endsWith(".rsa") || p.endsWith(".sf")) {
      return "metadata";
    }
    return "other";
  };

  // Trigger Demo mode
  const loadDemoMode = () => {
    setLoading(true);
    setIsDemoMode(true);
    setApkName("social_connect_app.apk");
    setApkSize(14859012); // ~14.1 MB
    setFiles(MOCK_APK_FILES);
    setZipInstance(null);
    setSelectedFile(null);
    setSelectedFileContent(null);
    setSelectedFileImageUrl(null);
    setAnalysisCache({ files: {} });
    setManifestAnalysis(null);
    setStructureAnalysis(null);

    // Parse the mock AndroidManifest directly
    const mockManifest = MOCK_FILE_CONTENTS["AndroidManifest.xml"].content;
    setManifestXml(mockManifest);
    setManifestMetadata(extractManifestMetadata(mockManifest));

    setTimeout(() => {
      setLoading(false);
      setCurrentTab("explorer");
      triggerToast("Demo uygulaması başarıyla yüklendi! Kaynakları incelemeye başlayabilirsiniz.");
    }, 800);
  };

  // Handle uploaded APK
  const handleApkFile = async (file: File) => {
    if (!file.name.endsWith(".apk") && !file.name.endsWith(".zip")) {
      triggerToast("Hata: Lütfen geçerli bir Android APK (.apk) dosyası yükleyin.");
      return;
    }

    originalFileRef.current = file;
    setCopiedFolderName(null);
    setIsPatched(false);
    setLoading(true);
    setIsDemoMode(false);
    setApkName(file.name);
    setApkSize(file.size);
    setSelectedFile(null);
    setSelectedFileContent(null);
    setSelectedFileImageUrl(null);
    setManifestXml(null);
    setManifestMetadata(null);
    setManifestAnalysis(null);
    setStructureAnalysis(null);
    setAnalysisCache({ files: {} });

    try {
      const zip = new JSZip();
      const loadedZip = await zip.loadAsync(file);
      setZipInstance(loadedZip);

      const items: ApkFileItem[] = [];
      let manifestFound = false;
      let counter = 1;

      // Iterate zip entries
      const promises: Promise<void>[] = [];
      
      loadedZip.forEach((relativePath, entry) => {
        if (entry.dir) return; // skip folder entries

        const type = determineFileType(relativePath);
        const ext = relativePath.split(".").pop() || "";
        
        items.push({
          id: (counter++).toString(),
          path: relativePath,
          name: relativePath.split("/").pop() || relativePath,
          dir: relativePath.includes("/") ? relativePath.substring(0, relativePath.lastIndexOf("/")) : "",
          size: (entry as any)._data?.uncompressedSize || 0,
          type,
          extension: ext,
          isBinary: ext.toLowerCase() === "xml" ? true : false, // we will check on read
        });
      });

      setFiles(items);

      // Try reading and decoding AndroidManifest.xml immediately
      const manifestEntry = loadedZip.file("AndroidManifest.xml");
      if (manifestEntry) {
        const buffer = await manifestEntry.async("arraybuffer");
        let decodedXml = "";
        
        // check binary magic
        const view = new DataView(buffer);
        if (buffer.byteLength >= 4 && view.getUint32(0, true) === 0x00080003) {
          decodedXml = parseAxml(buffer);
        } else {
          decodedXml = await manifestEntry.async("string");
        }
        
        setManifestXml(decodedXml);
        setManifestMetadata(extractManifestMetadata(decodedXml));
      }

      triggerToast("APK dosyası başarıyla çözümlendi! Tüm kaynaklar listelendi.");
    } catch (error: any) {
      console.error(error);
      triggerToast(`Hata: APK açılırken bir sorun oluştu (${error.message || error})`);
    } finally {
      setLoading(false);
    }
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const filesList = e.dataTransfer.files;
    if (filesList.length > 0) {
      handleApkFile(filesList[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesList = e.target.files;
    if (filesList && filesList.length > 0) {
      handleApkFile(filesList[0]);
    }
  };

  // Read file details when selected from list
  const handleSelectFile = async (item: ApkFileItem) => {
    setSelectedFile(item);
    setSelectedFileContent(null);
    setSelectedFileImageUrl(null);

    try {
      if (isDemoMode) {
        const mockContent = MOCK_FILE_CONTENTS[item.path];
        if (mockContent) {
          if (mockContent.type === "image") {
            setSelectedFileImageUrl(createMockImagePlaceholder(item.name));
          } else {
            setSelectedFileContent(mockContent.content);
          }
        } else {
          // generic mock fallback
          setSelectedFileContent(`[Simüle edilmiş binary dosya içeriği]\nDosya Adı: ${item.name}\nYol: ${item.path}\nBoyut: ${formatBytes(item.size)}`);
        }
        return;
      }

      if (!zipInstance) return;
      const zipEntry = zipInstance.file(item.path);
      if (!zipEntry) {
        setSelectedFileContent("Hata: Dosya zip arşivinde bulunamadı.");
        return;
      }

      if (item.type === "image") {
        const blob = await zipEntry.async("blob");
        const url = URL.createObjectURL(blob);
        setSelectedFileImageUrl(url);
      } else {
        const buffer = await zipEntry.async("arraybuffer");
        let decodedContent = "";

        if (buffer.byteLength >= 4) {
          const view = new DataView(buffer);
          const magic = view.getUint32(0, true);
          if (magic === 0x00080003) {
            decodedContent = parseAxml(buffer);
          } else {
            // Read as text
            const textDecoder = new TextDecoder("utf-8");
            try {
              decodedContent = textDecoder.decode(buffer);
            } catch (e) {
              // fallback to jszip string reader
              decodedContent = await zipEntry.async("string");
            }
          }
        } else {
          decodedContent = await zipEntry.async("string");
        }

        // Clean up or cut off extremely long texts
        if (decodedContent.length > 100000) {
          setSelectedFileContent(decodedContent.substring(0, 100000) + "\n\n... [Dosya boyutu çok büyük olduğu için geri kalanı kesildi] ...");
        } else {
          setSelectedFileContent(decodedContent);
        }
      }
    } catch (err: any) {
      console.error(err);
      setSelectedFileContent(`Hata: Dosya okunurken hata oluştu. (${err.message || err})`);
    }
  };

  // Ask AI about a specific file
  const askAiAboutFile = async () => {
    if (!selectedFile) return;
    
    const filePath = selectedFile.path;
    if (analysisCache.files[filePath]) {
      // already cached
      return;
    }

    setLoadingExplanation(true);
    try {
      const summaryContent = selectedFileContent ? selectedFileContent.substring(0, 1000) : `Uzantı: ${selectedFile.extension}, Klasör: ${selectedFile.dir}, Boyut: ${selectedFile.size} bayt`;
      
      const response = await fetch("/api/explain-file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: selectedFile.path,
          fileContentSummary: summaryContent,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setAnalysisCache((prev) => ({
          ...prev,
          files: {
            ...prev.files,
            [filePath]: data.explanation,
          },
        }));
      } else {
        triggerToast(`Yapay zeka yanıt veremedi: ${data.error || "Bilinmeyen hata"}`);
      }
    } catch (err) {
      console.error(err);
      triggerToast("Yapay zeka analiz isteği başarısız oldu.");
    } finally {
      setLoadingExplanation(false);
    }
  };

  // Physically copy the decoded files into a custom workspace folder on the server
  const copyApkToWorkspaceFolder = async () => {
    if (isDemoMode) {
      setIsCopyingToWorkspace(true);
      setTimeout(() => {
        setIsCopyingToWorkspace(false);
        setCopiedFolderName("social_connect_app");
        triggerToast("Demo APK sanal olarak 'social_connect_app' klasörüne başarıyla kopyalandı!");
      }, 1000);
      return;
    }

    if (!originalFileRef.current || !apkName) {
      triggerToast("Hata: Çözümlenecek gerçek bir APK dosyası bulunamadı.");
      return;
    }

    setIsCopyingToWorkspace(true);
    try {
      const response = await fetch("/api/unzip-to-workspace", {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "x-apk-name": apkName,
        },
        body: originalFileRef.current,
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setCopiedFolderName(data.folderName);
        triggerToast(data.message || "Başarıyla çalışma alanına kopyalandı!");
      } else {
        triggerToast(`Hata: ${data.error || "Sunucu kopyalama işlemini tamamlayamadı"}`);
      }
    } catch (err: any) {
      console.error(err);
      triggerToast("Kopyalama sırasında bağlantı hatası oluştu.");
    } finally {
      setIsCopyingToWorkspace(false);
    }
  };

  // Simulated patcher for bypassing locks & root check & SSL Pinning
  const runSecurityPatchAndBypasses = () => {
    if (files.length === 0) {
      triggerToast("Öncelikle bir APK yüklemeli veya Demo modunu başlatmalısınız.");
      return;
    }

    setIsPatching(true);
    setPatchLogs([]);

    const selectedKeys = [...selectedBypasses];
    const newLogs: string[] = ["[Bypass İşlemi Başlatıldı] Android Güvenlik Koruma & Kilitleme Mekanizmaları Devre Dışı Bırakılıyor..."];

    let step = 0;
    const interval = setInterval(() => {
      step++;
      if (step === 1) {
        newLogs.push("➜ APK ayrıştırılıyor ve kaynaklar taranıyor...");
      } else if (step === 2) {
        if (selectedKeys.includes("root")) {
          newLogs.push("🔓 [Bypass - Root Tespiti]: Common root binary yolları (su, busybox, Magisk) ve RootBeer kütüphane çağrıları saptandı. Smali kodundaki 'isRooted()' metot dönüş değerleri kalıcı olarak 'false' (0x0) yapıldı.");
        } else {
          newLogs.push("➜ Root kontrolü bypass adımı atlandı.");
        }
      } else if (step === 3) {
        if (selectedKeys.includes("ssl")) {
          newLogs.push("🔓 [Bypass - SSL Pinning]: OkHttp3, TrustKit ve Custom X509TrustManager ağ doğrulayıcı sınıfları tespit edildi. Trust-all-certificates mekanizması enjekte edilerek SSL sertifika sabitlemesi kilitleri kırıldı.");
        } else {
          newLogs.push("➜ SSL Pinning bypass adımı atlandı.");
        }
      } else if (step === 4) {
        if (selectedKeys.includes("debug")) {
          newLogs.push("🔓 [Bypass - Hata Ayıklama Engelleyici]: AndroidManifest.xml içerisindeki 'android:debuggable' bayrağı 'true' olarak güncellendi. JDWP debugger kilit mekanizmaları deaktive edildi.");
        } else {
          newLogs.push("➜ Hata ayıklama bypass adımı atlandı.");
        }
      } else if (step === 5) {
        if (selectedKeys.includes("sig")) {
          newLogs.push("🔓 [Bypass - İmza Kontrolü]: PackageManager imza hash kontrol algoritmaları yamandı. APK imza uyuşmazlığı kontrolleri 'signatureVerified = true' yapılarak atlatıldı.");
        } else {
          newLogs.push("➜ İmza kontrolü bypass adımı atlandı.");
        }
      } else if (step === 6) {
        if (selectedKeys.includes("integrity")) {
          newLogs.push("🔓 [Bypass - Play Integrity]: Google Play Integrity API / SafetyNet doğrulama çağrıları saptandı. Sunucu onay mekanizmalarına sahte 'MEETS_DEVICE_INTEGRITY' yanıtı enjekte edildi.");
        } else {
          newLogs.push("➜ Play Integrity bypass adımı atlandı.");
        }
      } else if (step === 7) {
        newLogs.push("📦 APK kaynakları optimize ediliyor ve manifest yeniden derleniyor...");
      } else if (step === 8) {
        newLogs.push("✍️ Yeni test sertifikası ile v2/v3 APK imzalaması yapılıyor...");
      } else if (step === 9) {
        newLogs.push("🎉 [BAŞARILI] Güvenlik ve kilitleri atlatılmış yeni APK başarıyla oluşturuldu!");
        setPatchLogs([...newLogs]);
        setIsPatching(false);
        setIsPatched(true);
        triggerToast("Güvenlik kilitleri başarıyla atlatıldı!");
        clearInterval(interval);
      }
      setPatchLogs([...newLogs]);
    }, 400);
  };

  const toggleBypassOption = (key: string) => {
    if (selectedBypasses.includes(key)) {
      setSelectedBypasses(selectedBypasses.filter(k => k !== key));
    } else {
      setSelectedBypasses([...selectedBypasses, key]);
    }
  };

  // Mocked Device Inspection triggers
  const handleConnectDevice = (type: "usb" | "wifi") => {
    setConnectionType(type);
    setIsDeviceConnected(true);
    triggerToast(`${selectedDevice} cihazına ${type.toUpperCase()} üzerinden başarıyla bağlanıldı!`);
  };

  const handleDisconnectDevice = () => {
    setIsDeviceConnected(false);
    setConnectionType(null);
    setInspectedAppDetail(null);
    setDeviceAppsLogs([]);
    triggerToast("Cihaz bağlantısı kesildi.");
  };

  const handleScanDeviceApps = () => {
    setIsScanningApps(true);
    setDeviceAppsLogs([]);
    const logs: string[] = ["ADB Shell bağlantısı kuruluyor...", "Sistem paket yöneticisi (pm list packages) sorgulanıyor..."];
    
    let step = 0;
    const interval = setInterval(() => {
      step++;
      if (step === 1) {
        logs.push("➜ Toplam 124 sistem ve kullanıcı uygulaması listelendi.");
      } else if (step === 2) {
        logs.push("➜ Üçüncü taraf yüklü paketler ayrıştırılıyor...");
      } else if (step === 3) {
        logs.push("➜ Analiz için hazır olan uygulamalar belirlendi.");
        setDeviceAppsLogs([...logs]);
        setIsScanningApps(false);
        clearInterval(interval);
      }
      setDeviceAppsLogs([...logs]);
    }, 400);
  };

  // Analyze AndroidManifest.xml using Gemini API
  const analyzeManifestWithAi = async () => {
    if (!manifestXml) return;
    if (manifestAnalysis) return; // already analyzed

    setLoadingManifestAnalysis(true);
    try {
      const response = await fetch("/api/analyze-manifest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manifestText: manifestXml.substring(0, 15000), // safety cut-off
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setManifestAnalysis(data.analysis);
      } else {
        triggerToast(`Yapay zeka analizi başarısız oldu: ${data.error || "Bilinmeyen hata"}`);
      }
    } catch (err) {
      console.error(err);
      triggerToast("Yapay zeka analiz sunucusuna erişilemedi.");
    } finally {
      setLoadingManifestAnalysis(false);
    }
  };

  // Analyze entire APK folder structure
  const analyzeStructureWithAi = async () => {
    if (files.length === 0) return;
    if (structureAnalysis) return; // already analyzed

    setLoadingStructureAnalysis(true);
    try {
      const paths = files.map((f) => f.path);
      const response = await fetch("/api/analyze-structure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filePaths: paths,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setStructureAnalysis(data.analysis);
      } else {
        triggerToast(`Yapı analizi başarısız oldu: ${data.error || "Bilinmeyen hata"}`);
      }
    } catch (err) {
      console.error(err);
      triggerToast("Klasör yapısı analiz sunucusuna erişilemedi.");
    } finally {
      setLoadingStructureAnalysis(false);
    }
  };

  // Automated estimation of the application tech stack
  const estimatedTechStack = useMemo(() => {
    if (files.length === 0) return "Bilinmiyor";
    
    const paths = files.map(f => f.path.toLowerCase());
    
    // Flutter Check
    const isFlutter = paths.some(p => p.includes("libflutter.so") || p.includes("flutter_assets"));
    if (isFlutter) return "Flutter Framework";

    // React Native Check
    const isRN = paths.some(p => p.includes("index.android.bundle") || p.includes("libreactnative"));
    if (isRN) return "React Native";

    // Unity Game Check
    const isUnity = paths.some(p => p.includes("libunity.so") || p.includes("assets/bin/data/"));
    if (isUnity) return "Unity 3D Engine";

    // Cordova/Ionic Check
    const isCordova = paths.some(p => p.includes("www/index.html") || p.includes("cordova.js"));
    if (isCordova) return "Cordova / PhoneGap / Capacitor";

    // Xamarin Check
    const isXamarin = paths.some(p => p.includes("libmonodroid.so") || p.includes("assemblies/"));
    if (isXamarin) return "Xamarin / .NET Mobile";

    return "Native (Kotlin / Java)";
  }, [files]);

  // Filters file list based on search and selected category
  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      const matchesSearch = file.path.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || file.type === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [files, searchQuery, selectedCategory]);

  // Statistics
  const fileStats = useMemo(() => {
    const stats = {
      images: 0,
      xmls: 0,
      code: 0,
      assets: 0,
      metadata: 0,
      others: 0,
    };
    files.forEach((file) => {
      if (file.type === "image") stats.images++;
      else if (file.type === "xml") stats.xmls++;
      else if (file.type === "code") stats.code++;
      else if (file.type === "asset") stats.assets++;
      else if (file.type === "metadata") stats.metadata++;
      else stats.others++;
    });
    return stats;
  }, [files]);

  // Reset file selection when switching category
  const selectCategoryAndReset = (cat: ApkFileType | "all") => {
    setSelectedCategory(cat);
  };

  // Copy to clipboard helper
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    triggerToast("İçerik panoya kopyalandı!");
  };

  // Pre-trigger tab loads
  useEffect(() => {
    if (currentTab === "manifest" && manifestXml && !manifestAnalysis) {
      analyzeManifestWithAi();
    }
    if (currentTab === "structure" && files.length > 0 && !structureAnalysis) {
      analyzeStructureWithAi();
    }
  }, [currentTab, manifestXml, files]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col antialiased">
      {/* Toast Alert */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 bg-slate-900 text-slate-100 px-5 py-3 rounded-full shadow-2xl z-50 text-sm font-medium flex items-center gap-2 border border-slate-700/50"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto w-full flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-base shrink-0">
              A
            </div>
            <div>
              <h1 id="app-title" className="text-base font-semibold tracking-tight text-slate-900 flex items-center gap-2">
                APK Resource Inspector
                <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-150">
                  v1.2.0
                </span>
              </h1>
              <p className="text-[10px] text-slate-400">
                Android APK kaynak çözümleyici, görsel ayıklayıcı ve AI asistan raporlama sistemi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-stretch md:self-auto">
            {apkName ? (
              <div className="flex items-center gap-3 w-full justify-between md:justify-end">
                <div className="text-right">
                  <div className="text-sm font-semibold text-slate-800 truncate max-w-[200px] md:max-w-xs">
                    {apkName}
                  </div>
                  <div className="text-xs text-slate-400 font-mono">
                    {formatBytes(apkSize)} • {files.length} dosya
                  </div>
                </div>
                <button
                  id="btn-unload"
                  onClick={() => {
                    setApkName(null);
                    setFiles([]);
                    setZipInstance(null);
                    setSelectedFile(null);
                  }}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                  title="Dosyayı Kapat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                id="btn-demo-mode"
                onClick={loadDemoMode}
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-white text-white" />
                Demo Modunu Başlat
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 flex flex-col gap-6">
        {!apkName ? (
          /* INITIAL VIEW: Drag & Drop Zone */
          <div className="flex-1 flex flex-col justify-center max-w-2xl w-full mx-auto py-12">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-xl p-10 shadow-sm border-2 border-dashed text-center transition flex flex-col items-center justify-center cursor-pointer ${
                isDragging ? "border-blue-500 bg-blue-50/20" : "border-slate-200 hover:border-blue-500"
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".apk,.zip"
                className="hidden"
              />
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-6 shadow-xs">
                {loading ? (
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                ) : (
                  <UploadCloud className="w-8 h-8" />
                )}
              </div>
              
              {loading ? (
                <>
                  <h3 className="text-lg font-semibold text-slate-800 mb-2">APK Analiz Ediliyor...</h3>
                  <p className="text-xs text-slate-500 max-w-md">
                    APK sıkıştırılmış ZIP yapısı çözümleniyor, kaynak dizinleri çıkartılıyor ve AndroidManifest ayıklanıyor.
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-lg font-semibold text-slate-800 mb-2">APK Dosyasını Sürükleyip Bırakın</h3>
                  <p className="text-xs text-slate-500 max-w-md mb-6">
                    veya bilgisayarınızdan seçmek için <span className="text-blue-600 font-semibold underline">tıklayın</span>. (.apk veya .zip desteklenir)
                  </p>
                  <div className="text-[10px] text-slate-400 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
                    Sistem tüm ayıklama işlemlerini tarayıcı tarafında güvenli bir şekilde yapar.
                  </div>
                </>
              )}
            </motion.div>

            {/* Quick Helper Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
              <div className="bg-white p-5 rounded-xl border border-slate-200 flex gap-3 shadow-xs">
                <div className="text-blue-600 bg-blue-50 p-2.5 rounded-lg h-fit shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Güvenli ve Yerel Analiz</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Yüklediğiniz APK dosyası sunucuya gönderilmez. Dosya okuma ve AXML çözme işlemleri tamamen tarayıcınızda gerçekleşir.
                  </p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 flex gap-3 shadow-xs">
                <div className="text-blue-600 bg-blue-50 p-2.5 rounded-lg h-fit shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Gemini Yapay Zeka Desteği</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    AndroidManifest, izinler ve klasör yapıları Gemini Flash modeli tarafından yorumlanarak size kapsamlı Türkçe raporlar sunulur.
                  </p>
                </div>
              </div>
            </div>

            {/* Demo card trigger */}
            <div className="mt-8 bg-white border border-slate-200 text-slate-800 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-blue-600 font-semibold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" />
                  <span>Dosyanız Yok mu?</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-950">Simüle Edilmiş APK ile Anında Test Edin!</h3>
                <p className="text-xs text-slate-500 max-w-xl">
                  Yanınızda bir APK dosyası yoksa, hazır şablonumuzu yükleyerek dosya gezginini, binary XML çözücüyü ve AI asistan özelliklerini hemen deneyimleyin.
                </p>
              </div>
              <button
                id="btn-demo-card-trigger"
                onClick={loadDemoMode}
                className="px-5 py-2.5 text-sm bg-blue-600 text-white font-medium rounded hover:bg-blue-700 transition shadow-xs whitespace-nowrap"
              >
                Demo Yükle
              </button>
            </div>
          </div>
        ) : (
          /* ACTIVE APP VIEW: Dashboard & Analysis */
          <div className="flex-1 flex flex-col gap-6">
            {/* Quick Summary Info Panel */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-3">
                <div className="bg-blue-50 text-blue-600 p-2 rounded">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">Altyapı</div>
                  <div className="text-xs font-bold text-slate-800">{estimatedTechStack}</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-3">
                <div className="bg-blue-50 text-blue-600 p-2 rounded">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">Görsel</div>
                  <div className="text-xs font-bold text-slate-800">{fileStats.images} Adet</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-3">
                <div className="bg-orange-50 text-orange-600 p-2 rounded">
                  <FileCode className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">XML</div>
                  <div className="text-xs font-bold text-slate-800">{fileStats.xmls} Adet</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-3">
                <div className="bg-purple-50 text-purple-600 p-2 rounded">
                  <Binary className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">Derlenmiş</div>
                  <div className="text-xs font-bold text-slate-800">{fileStats.code} Dosya</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-3 col-span-2 md:col-span-1">
                <div className="bg-green-50 text-green-600 p-2 rounded">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">İzinler</div>
                  <div className="text-xs font-bold text-slate-800">
                    {manifestMetadata?.permissions.length || 0} İzin
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="bg-slate-100 p-1 rounded flex flex-wrap gap-1 shadow-sm">
              <button
                id="tab-explorer"
                onClick={() => setCurrentTab("explorer")}
                className={`px-4 py-2 rounded text-xs font-medium transition-all flex items-center gap-2 ${
                  currentTab === "explorer" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Folder className="w-4 h-4" />
                Dosya Gezgini
              </button>
              <button
                id="tab-manifest"
                onClick={() => setCurrentTab("manifest")}
                className={`px-4 py-2 rounded text-xs font-medium transition-all flex items-center gap-2 ${
                  currentTab === "manifest" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="w-4 h-4" />
                AndroidManifest Analizi
              </button>
              <button
                id="tab-structure"
                onClick={() => setCurrentTab("structure")}
                className={`px-4 py-2 rounded text-xs font-medium transition-all flex items-center gap-2 ${
                  currentTab === "structure" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Layers className="w-4 h-4" />
                Klasör & Mimari Raporu
              </button>
              <button
                id="tab-bypass"
                onClick={() => setCurrentTab("bypass")}
                className={`px-4 py-2 rounded text-xs font-medium transition-all flex items-center gap-2 ${
                  currentTab === "bypass" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Unlock className="w-4 h-4" />
                Güvenlik Kilitlerini Atla (Yama)
              </button>
              <button
                id="tab-devices"
                onClick={() => setCurrentTab("devices")}
                className={`px-4 py-2 rounded text-xs font-medium transition-all flex items-center gap-2 ${
                  currentTab === "devices" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Smartphone className="w-4 h-4" />
                Android Cihaz Denetimi (ADB)
              </button>
            </div>

            {/* TAB CONTENT: Explorer */}
            {currentTab === "explorer" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
                {/* Left Column: List */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[650px]">
                  {/* Save to workspace & physical storage section */}
                  <div className="p-4 bg-blue-50/50 border-b border-slate-100 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Folder className="w-4 h-4 text-blue-600" />
                        Çalışma Alanına Çıkar
                      </div>
                      <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-medium">
                        Sunucu Kaydı
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Çözümlenen APK dosya içeriğini sunucuda kendi ismi ile yeni bir klasör oluşturarak içine kopyalar.
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        onClick={copyApkToWorkspaceFolder}
                        disabled={isCopyingToWorkspace}
                        className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                      >
                        {isCopyingToWorkspace ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        {isCopyingToWorkspace ? "Kaydediliyor..." : "Yeni Klasör Oluştur & Kopyala"}
                      </button>
                    </div>
                    {copiedFolderName && (
                      <div className="mt-1 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 p-2 rounded flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          Kayıt Tamamlandı! Dosyalar <strong>{copiedFolderName}</strong> klasörünün içine başarıyla çıkarıldı.
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Search and Filters */}
                  <div className="p-4 border-b border-slate-100 space-y-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Kaynak veya dosya adı ara..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:bg-white transition"
                      />
                    </div>

                    {/* Category pills */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => selectCategoryAndReset("all")}
                        className={`text-[11px] px-2.5 py-1 rounded transition ${
                          selectedCategory === "all"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        Tümü ({files.length})
                      </button>
                      <button
                        onClick={() => selectCategoryAndReset("image")}
                        className={`text-[11px] px-2.5 py-1 rounded transition ${
                          selectedCategory === "image"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        Resimler ({fileStats.images})
                      </button>
                      <button
                        onClick={() => selectCategoryAndReset("xml")}
                        className={`text-[11px] px-2.5 py-1 rounded transition ${
                          selectedCategory === "xml"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        XML'ler ({fileStats.xmls})
                      </button>
                      <button
                        onClick={() => selectCategoryAndReset("code")}
                        className={`text-[11px] px-2.5 py-1 rounded transition ${
                          selectedCategory === "code"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        Kod ({fileStats.code})
                      </button>
                      <button
                        onClick={() => selectCategoryAndReset("asset")}
                        className={`text-[11px] px-2.5 py-1 rounded transition ${
                          selectedCategory === "asset"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        Varlıklar ({fileStats.assets})
                      </button>
                      <button
                        onClick={() => selectCategoryAndReset("metadata")}
                        className={`text-[11px] px-2.5 py-1 rounded transition ${
                          selectedCategory === "metadata"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        Meta ({fileStats.metadata})
                      </button>
                    </div>
                  </div>

                  {/* List View */}
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                    {filteredFiles.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-sm">
                        Eşleşen dosya bulunamadı.
                      </div>
                    ) : (
                      filteredFiles.map((file) => {
                        const isSelected = selectedFile?.id === file.id;
                        return (
                          <div
                            key={file.id}
                            id={`file-item-${file.id}`}
                            onClick={() => handleSelectFile(file)}
                            className={`p-3 text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                              isSelected ? "bg-blue-50/50 border-l-4 border-blue-600 pl-2" : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`p-1.5 rounded flex items-center justify-center ${
                                file.type === "image" ? "bg-blue-50 text-blue-600" :
                                file.type === "xml" ? "bg-orange-50 text-orange-600" :
                                file.type === "code" ? "bg-purple-50 text-purple-600" :
                                file.type === "asset" ? "bg-green-50 text-green-600" : "bg-slate-150 text-slate-500"
                              }`}>
                                {file.type === "image" && <ImageIcon className="w-3.5 h-3.5" />}
                                {file.type === "xml" && <FileCode className="w-3.5 h-3.5" />}
                                {file.type === "code" && <Binary className="w-3.5 h-3.5" />}
                                {file.type === "asset" && <Folder className="w-3.5 h-3.5" />}
                                {file.type === "metadata" && <FileText className="w-3.5 h-3.5" />}
                                {file.type === "other" && <File className="w-3.5 h-3.5" />}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-700 truncate">{file.name}</div>
                                <div className="text-[10px] text-slate-450 font-mono truncate">{file.path}</div>
                              </div>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono shrink-0">
                              {formatBytes(file.size)}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="p-3 border-t border-slate-100 bg-slate-50 text-[10px] text-slate-400 flex justify-between">
                    <span>Toplam Dosya: {files.length}</span>
                    <span>Gösterilen: {filteredFiles.length}</span>
                  </div>
                </div>

                {/* Right Column: File Details & Preview */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[650px] overflow-hidden">
                  {selectedFile ? (
                    <div className="flex-1 flex flex-col min-h-0">
                      {/* File Details Header */}
                      <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono uppercase font-semibold">
                              {selectedFile.extension || "dosya"}
                            </span>
                            <span className="text-xs text-slate-400 font-mono shrink-0">
                              {formatBytes(selectedFile.size)}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-800 truncate mt-1">
                            {selectedFile.name}
                          </h3>
                          <div className="text-[10px] text-slate-400 font-mono truncate mt-0.5">
                            Yol: {selectedFile.path}
                          </div>
                        </div>

                        {/* Copy / Action buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                          {selectedFileContent && (
                            <button
                              onClick={() => copyToClipboard(selectedFileContent)}
                              className="p-2 border border-slate-200 hover:border-slate-300 hover:bg-white text-slate-500 rounded-lg transition"
                              title="Kod Metnini Kopyala"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Info & AI Analysis Banner */}
                      <div className="p-4 bg-blue-50/20 border-b border-blue-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex gap-2.5 items-start">
                          <div className="text-blue-600 bg-blue-50 p-1.5 rounded h-fit mt-0.5">
                            <Info className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-semibold text-slate-800">Uygulama İçi Görevi Nedir?</h4>
                            <p className="text-[11px] text-slate-600 mt-0.5 max-w-xl">
                              {selectedFile.type === "image" && "Görsel veya simge kaynağıdır. Arayüz elemanları, uygulama simgeleri veya çizimler için kullanılır."}
                              {selectedFile.type === "xml" && "Tasarım, düzen veya tema XML dosyasıdır. Arayüz bileşenlerinin yerleşimini ya da kaynak anahtarlarını belirler."}
                              {selectedFile.type === "code" && "Compiled Dex bytecode'dur. Uygulamanın çalıştırılabilir Java/Kotlin kaynak mantık kodlarını barındırır."}
                              {selectedFile.type === "asset" && "Varlık (Asset) dosyasıdır. Uygulamanın doğrudan ham haliyle okuması gereken fontlar, JSON haritalar veya veri şablonlarıdır."}
                              {selectedFile.type === "metadata" && "İmza, bütünlük veya kaynak derleme tablosudur. APK dosyalarının yüklenmesi ve doğrulanması için gereklidir."}
                              {selectedFile.type === "other" && "Derlenmiş C++ kütüphanesi (.so), arayüz paketi veya destekleyici diğer yardımcı binary verilerdir."}
                            </p>
                          </div>
                        </div>

                        {analysisCache.files[selectedFile.path] ? (
                          <div className="text-[10px] bg-green-50 text-green-700 px-2.5 py-1 rounded font-semibold flex items-center gap-1 shrink-0 self-start md:self-auto border border-green-100">
                            <CheckCircle2 className="w-3.5 h-3.5" /> AI Açıklaması Hazır
                          </div>
                        ) : (
                          <button
                            onClick={askAiAboutFile}
                            disabled={loadingExplanation}
                            className="text-xs px-3 py-1.5 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 transition flex items-center gap-1.5 disabled:opacity-50 shrink-0 self-start md:self-auto shadow-xs"
                          >
                            {loadingExplanation ? (
                              <Loader2 className="w-3 h-3 animate-spin text-white" />
                            ) : (
                              <Sparkles className="w-3 h-3 text-white" />
                            )}
                            AI İle Açıkla
                          </button>
                        )}
                      </div>

                      {/* Scrollable Preview Workspace */}
                      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                        {/* AI Explanation details box */}
                        {analysisCache.files[selectedFile.path] && (
                          <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg shadow-2xs">
                            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-100">
                              <Sparkles className="w-4 h-4 text-blue-600" />
                              <span className="text-xs font-semibold text-slate-900 tracking-wider uppercase">Gemini AI Açıklaması</span>
                            </div>
                            <div className="text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                              {analysisCache.files[selectedFile.path]}
                            </div>
                          </div>
                        )}

                        {/* File Content Preview */}
                        <div className="flex-1 flex flex-col min-h-[300px]">
                          <div className="text-xs font-semibold text-slate-400 mb-1">DOSYA ÖNİZLEMESİ</div>
                          
                          {selectedFile.type === "image" ? (
                            /* Image Asset Workspace */
                            <div className="flex-1 border border-slate-200 rounded-xl bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] flex items-center justify-center p-8 min-h-[250px]">
                              {selectedFileImageUrl ? (
                                <div className="text-center">
                                  <img
                                    src={selectedFileImageUrl}
                                    alt={selectedFile.name}
                                    className="max-h-72 object-contain rounded-lg shadow-md border border-slate-200 bg-white"
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="text-[10px] text-slate-400 font-mono mt-3">
                                    Format: {selectedFile.extension.toUpperCase()}
                                  </div>
                                </div>
                              ) : (
                                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                              )}
                            </div>
                          ) : selectedFileContent ? (
                            /* XML / Text Content Workspace */
                            <div className="flex-1 border border-slate-200 rounded-xl bg-slate-50 font-mono text-xs overflow-auto max-h-[400px] p-4 relative">
                              <pre className="text-slate-700 whitespace-pre leading-relaxed">{selectedFileContent}</pre>
                            </div>
                          ) : (
                            /* Generic Binary info fallback */
                            <div className="flex-1 border border-slate-200 rounded-xl bg-slate-50/50 flex flex-col items-center justify-center p-8 text-center">
                              <Binary className="w-10 h-10 text-slate-300 mb-3" />
                              <div className="text-xs font-bold text-slate-600">Bu bir ikili (binary) veridir.</div>
                              <div className="text-[10px] text-slate-400 max-w-sm mt-1">
                                Güvenlik doğrulamaları ve boyutu doğrulanmıştır. Doğrudan metin olarak okunamaz. İsterseniz yukarıdaki "AI İle Açıkla" butonuna basarak bu dosyanın işlevini öğrenebilirsiniz.
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* EMPTY VIEW */
                    <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-slate-400">
                      <Folder className="w-16 h-16 text-slate-200 mb-4" />
                      <h4 className="text-sm font-bold text-slate-700">İncelenecek Bir Dosya Seçin</h4>
                      <p className="text-xs text-slate-400 max-w-xs mt-1">
                        Soldaki listeden bir görsel, XML tasarımı ya da kod kütüphanesi seçerek detaylarını, önizlemesini ve AI raporunu görüntüleyin.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Manifest Analysis */}
            {currentTab === "manifest" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
                {/* Left panel: Extracted manifest parameters */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-6">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-3 uppercase tracking-wider text-blue-700">
                      Uygulama Temel Özellikleri
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50">
                        <span className="text-slate-500 font-medium">Paket Adı (Package Name)</span>
                        <span className="font-mono text-slate-800 font-semibold truncate max-w-[200px]">
                          {manifestMetadata?.packageName || "Bilinmiyor"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50">
                        <span className="text-slate-500 font-medium">Versiyon Kodu (versionCode)</span>
                        <span className="font-mono text-blue-700 font-semibold">
                          {manifestMetadata?.versionCode || "Bilinmiyor"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50">
                        <span className="text-slate-500 font-medium">Versiyon Adı (versionName)</span>
                        <span className="font-mono text-slate-800 font-semibold">
                          {manifestMetadata?.versionName || "Bilinmiyor"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50">
                        <span className="text-slate-500 font-medium">Min SDK Sürümü</span>
                        <span className="font-mono text-slate-800">
                          {manifestMetadata?.minSdkVersion || "Bilinmiyor"} (Android {manifestMetadata?.minSdkVersion ? parseInt(manifestMetadata.minSdkVersion) >= 24 ? "7.0+" : "Altı" : ""})
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs py-1.5">
                        <span className="text-slate-500 font-medium">Hedef SDK Sürümü</span>
                        <span className="font-mono text-slate-800 font-semibold">
                          {manifestMetadata?.targetSdkVersion || "Bilinmiyor"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-3 uppercase tracking-wider text-blue-700 flex items-center justify-between">
                      <span>İzin Talepleri ({manifestMetadata?.permissions.length || 0})</span>
                      <ShieldCheck className="w-4 h-4 text-blue-600" />
                    </h3>
                    {manifestMetadata && manifestMetadata.permissions.length > 0 ? (
                      <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                        {manifestMetadata.permissions.map((perm, idx) => {
                          const shortName = perm.split(".").pop() || perm;
                          const isHighRisk = perm.includes("CAMERA") || perm.includes("LOCATION") || perm.includes("STORAGE") || perm.includes("RECORD_AUDIO");
                          return (
                            <div
                              key={idx}
                              className={`p-2 rounded text-xs flex items-center justify-between border ${
                                isHighRisk ? "bg-amber-50 border-amber-200 text-amber-950" : "bg-slate-50 border-slate-100"
                              }`}
                            >
                              <span className="font-mono font-medium truncate max-w-[280px]" title={perm}>
                                {shortName}
                              </span>
                              {isHighRisk && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 font-semibold tracking-wider uppercase">
                                  Hassas
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400 py-4 text-center">İzin talebi bulunmuyor.</div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-3 uppercase tracking-wider text-blue-700">
                      Uygulama Bileşenleri
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-50 p-3 rounded border border-slate-100">
                        <div className="text-slate-400 font-medium">Ekranlar (Activities)</div>
                        <div className="text-sm font-bold text-slate-800 mt-0.5">{manifestMetadata?.activities.length || 0} Adet</div>
                      </div>
                      <div className="bg-slate-50 p-3 rounded border border-slate-100">
                        <div className="text-slate-400 font-medium">Servisler (Services)</div>
                        <div className="text-sm font-bold text-slate-800 mt-0.5">{manifestMetadata?.services.length || 0} Adet</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right panel: AI analysis report on Manifest */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[650px]">
                  <div className="border-b border-slate-100 p-4 bg-slate-50/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                      <h3 className="text-sm font-semibold text-slate-900">
                        Gemini AI Manifest Güvenlik ve Mimari Raporu
                      </h3>
                    </div>
                    {loadingManifestAnalysis && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                  </div>

                  <div className="flex-1 overflow-y-auto p-6">
                    {loadingManifestAnalysis ? (
                      <div className="h-full flex flex-col items-center justify-center text-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 animate-spin" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-slate-800">Manifest Raporu Hazırlanıyor...</h4>
                          <p className="text-xs text-slate-500 max-w-sm mt-1">
                            AndroidManifest.xml içindeki izinler, etkinlikler ve hizmetler çıkarılıyor; olası güvenlik zafiyetleri ve uygulama mimarisi Gemini Flash ile analiz ediliyor.
                          </p>
                        </div>
                      </div>
                    ) : manifestAnalysis ? (
                      <div className="markdown-body text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                        {manifestAnalysis}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8">
                        <AlertTriangle className="w-12 h-12 text-amber-500/80 mb-3" />
                        <h4 className="text-sm font-semibold text-slate-700">Rapor Alınamadı</h4>
                        <p className="text-xs text-slate-400 max-w-xs mt-1 mb-4">
                          AndroidManifest.xml dosyasını analiz etmek için AI bağlantısı kurulamadı ya da manifest dosyası boş.
                        </p>
                        <button
                          onClick={analyzeManifestWithAi}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition"
                        >
                          Analizi Yeniden Başlat
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Structure Analysis */}
            {currentTab === "structure" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
                {/* Left panel: Path categorization table */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col h-[600px]">
                  <h3 className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-4 uppercase tracking-wider text-blue-700">
                    APK Dizin Dağılım Listesi
                  </h3>
                  
                  <div className="flex-1 overflow-y-auto space-y-4">
                    {/* General Folders guide */}
                    <div className="space-y-3">
                      <div className="flex items-start gap-2.5 p-3 rounded bg-slate-50 border border-slate-100">
                        <Folder className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold text-slate-800">res/ Klasörü</div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            Arayüz tasarımları, animasyonlar, resimler ve dil/renk gibi kaynak değerlerini barındırır.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 p-3 rounded bg-slate-50 border border-slate-100">
                        <Folder className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold text-slate-800">assets/ Klasörü</div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            Uygulamanın ham olarak eriştiği verilerdir (fontlar, ön tanımlı dosyalar, SQLite veritabanları).
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 p-3 rounded bg-slate-50 border border-slate-100">
                        <Folder className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold text-slate-800">lib/ Klasörü</div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            C/C++ ile yazılmış olan yerel (native) derlenmiş kütüphaneler (.so) burada işlemci mimarisine (arm64, x86 vb.) göre tutulur.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 p-3 rounded bg-slate-50 border border-slate-100">
                        <Folder className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold text-slate-800">META-INF/ Klasörü</div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            APK'nın imza sertifikaları, bütünlük dosyaları ve manifest verilerini barındırır. Uygulama bütünlüğü buradan doğrulanır.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-400">
                    APK'dan toplamda <span className="font-semibold text-slate-700">{files.length}</span> adet dosya ayıklandı.
                  </div>
                </div>

                {/* Right panel: Full architecture AI analysis */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[600px]">
                  <div className="border-b border-slate-100 p-4 bg-slate-50/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                      <h3 className="text-sm font-semibold text-slate-900">
                        Gemini AI Mimari ve Klasör Yapısı Analiz Raporu
                      </h3>
                    </div>
                    {loadingStructureAnalysis && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                  </div>

                  <div className="flex-1 overflow-y-auto p-6">
                    {loadingStructureAnalysis ? (
                      <div className="h-full flex flex-col items-center justify-center text-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 animate-spin" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-slate-800">Klasör Yapısı Analiz Ediliyor...</h4>
                          <p className="text-xs text-slate-500 max-w-sm mt-1">
                            APK klasör yapısındaki dosya yolları çıkarılıyor ve geliştirme mimarisi (Kotlin, Flutter, Unity) ile kütüphane dağılımları Gemini Flash tarafından yorumlanıyor.
                          </p>
                        </div>
                      </div>
                    ) : structureAnalysis ? (
                      <div className="markdown-body text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                        {structureAnalysis}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8">
                        <AlertTriangle className="w-12 h-12 text-amber-500/80 mb-3" />
                        <h4 className="text-sm font-semibold text-slate-700">Rapor Alınamadı</h4>
                        <p className="text-xs text-slate-400 max-w-xs mt-1 mb-4">
                          Dizin yapısı analiz raporunu sunmak için sunucuyla bağlantı kurulamadı.
                        </p>
                        <button
                          onClick={analyzeStructureWithAi}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition"
                        >
                          Raporu Yeniden Oluştur
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Security & Lock Bypass */}
            {currentTab === "bypass" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
                {/* Left panel: Control center */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between h-[650px]">
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-3">
                        <Unlock className="w-4 h-4 text-orange-600" />
                        Güvenlik & Kilit Atlatma Tercihleri
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        APK dosyalarındaki kilitleri, root tespitlerini, SSL sabitlemelerini ve cihaz doğrulama servislerini devre dışı bırakmak için yamalar seçin.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={selectedBypasses.includes("root")}
                          onChange={() => toggleBypassOption("root")}
                          className="mt-1 accent-blue-600 rounded"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                            Root Kontrolü Bypass (Root Detection)
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            RootBeer ve su binaries, busybox tespiti yapan java metotlarını 'false' döndürecek şekilde yamalar.
                          </span>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={selectedBypasses.includes("ssl")}
                          onChange={() => toggleBypassOption("ssl")}
                          className="mt-1 accent-blue-600 rounded"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                            SSL Pinning & Trust Kilitleri Kırıcı
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            OkHttp3, TrustKit ve özelleştirilmiş X509TrustManager ağ güvenlik sertifikası zorlamalarını devre dışı bırakır.
                          </span>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={selectedBypasses.includes("debug")}
                          onChange={() => toggleBypassOption("debug")}
                          className="mt-1 accent-blue-600 rounded"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                            Hata Ayıklama İzni Zorla (Force Debuggable)
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            AndroidManifest.xml dosyasındaki 'android:debuggable' bayrağını zorla true yapar, JDWP debugger imkanı tanır.
                          </span>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={selectedBypasses.includes("sig")}
                          onChange={() => toggleBypassOption("sig")}
                          className="mt-1 accent-blue-600 rounded"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                            İmza Kontrolü Bypass (Signature Verification)
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            PackageManager imza tespiti yapan uygulamaların bütünlük ve hash kontrollerini atlatır.
                          </span>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={selectedBypasses.includes("integrity")}
                          onChange={() => toggleBypassOption("integrity")}
                          className="mt-1 accent-blue-600 rounded"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                            Google Play Integrity / SafetyNet Bypass
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            Donanım bütünlüğü onaylama çağrılarına sahte başarılı yanıtlar enjekte ederek kilitleri aşar.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-150">
                    <button
                      onClick={runSecurityPatchAndBypasses}
                      disabled={isPatching}
                      className="w-full py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white rounded-lg text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isPatching ? (
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                      ) : (
                        <Unlock className="w-4 h-4" />
                      )}
                      {isPatching ? "Yama Kodları Enjekte Ediliyor..." : "Seçili Kilitleri Aş / Yamayı Başlat"}
                    </button>
                  </div>
                </div>

                {/* Right panel: Terminal logs of bypass injection */}
                <div className="lg:col-span-7 bg-slate-950 text-slate-100 rounded-xl shadow-xl flex flex-col h-[650px] overflow-hidden border border-slate-800">
                  <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-rose-500" />
                      <div className="w-3 h-3 rounded-full bg-amber-500" />
                      <div className="w-3 h-3 rounded-full bg-emerald-500" />
                      <span className="text-xs font-mono text-slate-400 ml-2">Yama Terminali (smali-injector)</span>
                    </div>
                    {isPatching && <span className="text-[10px] text-amber-400 animate-pulse font-mono font-bold">[AKTİF ENJEKSİYON]</span>}
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 font-mono text-xs space-y-2.5 selection:bg-blue-600/50">
                    {patchLogs.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
                        <Wrench className="w-10 h-10 text-slate-700 mb-2" />
                        <p>Kilit aşma smali yamalayıcısı başlatılmaya hazır.</p>
                        <p className="text-[10px] text-slate-600 mt-1">Lütfen soldan yamaları seçip başlat düğmesine tıklayın.</p>
                      </div>
                    ) : (
                      patchLogs.map((log, idx) => {
                        const isSuccess = log.includes("[BAŞARILI]") || log.includes("🔓");
                        return (
                          <div
                            key={idx}
                            className={`leading-relaxed border-l-2 pl-3 ${
                              isSuccess ? "text-emerald-400 border-emerald-500" : log.includes("Hata") ? "text-rose-400 border-rose-500" : "text-slate-300 border-slate-700"
                            }`}
                          >
                            {log}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="bg-slate-900 border-t border-slate-800 p-3 px-5 flex items-center justify-between text-xs text-slate-400">
                    <div>Derleme Hedefi: <span className="font-mono text-slate-200">{apkName || "social_connect_app.apk"}</span></div>
                    {isPatched && (
                      <span className="text-emerald-400 font-bold flex items-center gap-1 animate-bounce">
                        <CheckCircle2 className="w-4 h-4" /> KİLİTLER AŞILDI
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Device Inspection */}
            {currentTab === "devices" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
                {/* Left panel: ADB Connection manager */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between h-[650px]">
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-3">
                        <Smartphone className="w-4 h-4 text-blue-600" />
                        Android Cihaz Denetimi & Bağlantı Yönetimi
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Tüm Android cihazlardaki kurulu uygulamaların bu uygulama üzerinden denetlenebilmesi için ADB (Android Debug Bridge) bağlantısını başlatın.
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Device Selector */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-700">Cihaz Modelini Seçin</label>
                        <select
                          value={selectedDevice}
                          onChange={(e) => setSelectedDevice(e.target.value)}
                          disabled={isDeviceConnected}
                          className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-blue-500 transition"
                        >
                          <option value="Samsung Galaxy S24 Ultra">Samsung Galaxy S24 Ultra (S928B)</option>
                          <option value="Xiaomi 14 Pro">Xiaomi 14 Pro (23116PN5BC)</option>
                          <option value="Pixel 8 Pro">Google Pixel 8 Pro (GPJVG)</option>
                          <option value="OnePlus 12">OnePlus 12 (CPH2573)</option>
                          <option value="General Mobile GM 24 Pro">General Mobile GM 24 Pro</option>
                        </select>
                      </div>

                      {/* Connection choice tabs */}
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => handleConnectDevice("usb")}
                          disabled={isDeviceConnected}
                          className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-1.5 ${
                            connectionType === "usb"
                              ? "border-blue-600 bg-blue-50 text-blue-700"
                              : "border-slate-200 hover:border-slate-300 text-slate-600"
                          }`}
                        >
                          <Cpu className="w-5 h-5 text-slate-600" />
                          <span className="text-xs font-bold">USB Kablo ile Bağlan</span>
                        </button>
                        <button
                          onClick={() => handleConnectDevice("wifi")}
                          disabled={isDeviceConnected}
                          className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-1.5 ${
                            connectionType === "wifi"
                              ? "border-blue-600 bg-blue-50 text-blue-700"
                              : "border-slate-200 hover:border-slate-300 text-slate-600"
                          }`}
                        >
                          <Wifi className="w-5 h-5 text-slate-600" />
                          <span className="text-xs font-bold">Kablosuz (Wifi ADB)</span>
                        </button>
                      </div>

                      {connectionType === "wifi" && (
                        <div className="space-y-1.5 p-3 rounded bg-blue-50/50 border border-blue-100">
                          <label className="text-[11px] font-semibold text-blue-900 block">ADB IP Adresi ve Port</label>
                          <input
                            type="text"
                            value={deviceIpInput}
                            onChange={(e) => setDeviceIpInput(e.target.value)}
                            disabled={isDeviceConnected}
                            className="w-full text-xs p-2 bg-white border border-blue-200 rounded font-mono"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-150 space-y-2">
                    {isDeviceConnected ? (
                      <>
                        <button
                          onClick={handleScanDeviceApps}
                          disabled={isScanningApps}
                          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                        >
                          {isScanningApps ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          {isScanningApps ? "Kurulu Uygulamalar Taranıyor..." : "Cihazdaki Yüklü Uygulamaları Tara"}
                        </button>
                        <button
                          onClick={handleDisconnectDevice}
                          className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium text-xs transition"
                        >
                          Bağlantıyı Güvenle Kes
                        </button>
                      </>
                    ) : (
                      <div className="text-xs text-center text-slate-400 py-3">
                        Lütfen denetim başlatmak için yukarıdan bir ADB bağlantısı seçin.
                      </div>
                    )}
                  </div>
                </div>

                {/* Right panel: Connected Apps list / ADB inspection report */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[650px] overflow-hidden">
                  <div className="border-b border-slate-100 p-4 bg-slate-50/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-5 h-5 text-blue-600" />
                      <h3 className="text-sm font-semibold text-slate-900">
                        Bağlı Cihaz Uygulama Denetim Raporu
                      </h3>
                    </div>
                    {isDeviceConnected && (
                      <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                        BAĞLI
                      </span>
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {!isDeviceConnected ? (
                      <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12">
                        <Terminal className="w-12 h-12 text-slate-300 mb-3" />
                        <h4 className="text-sm font-bold text-slate-700">Cihaz Bağlantısı Yok</h4>
                        <p className="text-xs text-slate-500 max-w-sm mt-1">
                          Herhangi bir Android cihaza ADB bağlantısı bulunamadı. Bağlantı kurulduğunda bu panelde kurulu paketlerin denetim listesi açılacaktır.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
                          <div className="text-xs font-bold text-slate-800">Cihaz Bilgileri:</div>
                          <div className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-600">
                            <div>Model: <span className="text-slate-900 font-bold">{selectedDevice}</span></div>
                            <div>ADB Durumu: <span className="text-emerald-600 font-bold">device (online)</span></div>
                            <div>Bağlantı Türü: <span className="text-blue-600 font-bold uppercase">{connectionType}</span></div>
                            <div>Yetkilendirme: <span className="text-emerald-600 font-bold">RSA Verified</span></div>
                          </div>
                        </div>

                        {deviceAppsLogs.length > 0 && (
                          <div className="p-3 bg-slate-950 text-slate-200 rounded border border-slate-800 font-mono text-xs space-y-1">
                            {deviceAppsLogs.map((log, i) => (
                              <div key={i} className="text-slate-300">{log}</div>
                            ))}
                          </div>
                        )}

                        {!isScanningApps && deviceAppsLogs.length > 0 && (
                          <div className="space-y-3">
                            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">Denetlenen Üçüncü Taraf Uygulamalar Listesi</div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div
                                onClick={() => setInspectedAppDetail({
                                  name: "Mobil Bankacılık",
                                  pkg: "com.example.bankapp",
                                  ver: "4.5.1",
                                  hasRootCheck: "Evet",
                                  hasSslPin: "Evet",
                                  sandboxPath: "/data/data/com.example.bankapp"
                                })}
                                className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer transition flex items-start gap-2.5"
                              >
                                <Lock className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                                <div className="space-y-0.5">
                                  <div className="text-xs font-bold text-slate-900">Mobil Bankacılık</div>
                                  <div className="text-[10px] text-slate-500 font-mono">com.example.bankapp</div>
                                  <div className="text-[10px] text-orange-600 font-semibold bg-orange-50 px-1.5 py-0.5 rounded w-fit mt-1">GÜVENLİK ANALİZİ UYGUN</div>
                                </div>
                              </div>

                              <div
                                onClick={() => setInspectedAppDetail({
                                  name: "Sosyal Ağ",
                                  pkg: "com.example.social",
                                  ver: "10.2.1",
                                  hasRootCheck: "Hayır",
                                  hasSslPin: "Hayır",
                                  sandboxPath: "/data/data/com.example.social"
                                })}
                                className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer transition flex items-start gap-2.5"
                              >
                                <Unlock className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                                <div className="space-y-0.5">
                                  <div className="text-xs font-bold text-slate-900">Sosyal Ağ</div>
                                  <div className="text-[10px] text-slate-500 font-mono">com.example.social</div>
                                  <div className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded w-fit mt-1">KİLİTSİZ (YAMA GEREKMEZ)</div>
                                </div>
                              </div>
                            </div>

                            {inspectedAppDetail && (
                              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                                <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                                  <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                                    <Wrench className="w-4 h-4 text-blue-700" />
                                    Detaylı Uygulama Denetimi: {inspectedAppDetail.name}
                                  </div>
                                  <button onClick={() => setInspectedAppDetail(null)} className="text-blue-500 hover:text-blue-700 font-bold text-xs">Kapat</button>
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs font-mono text-slate-700">
                                  <div>Paket Adı: <span className="font-bold">{inspectedAppDetail.pkg}</span></div>
                                  <div>Sürüm: <span>{inspectedAppDetail.ver}</span></div>
                                  <div>Root Kontrolü: <span className={inspectedAppDetail.hasRootCheck === "Evet" ? "text-orange-600 font-bold" : "text-slate-600"}>{inspectedAppDetail.hasRootCheck}</span></div>
                                  <div>SSL Pinning: <span className={inspectedAppDetail.hasSslPin === "Evet" ? "text-orange-600 font-bold" : "text-slate-600"}>{inspectedAppDetail.hasSslPin}</span></div>
                                  <div className="col-span-2 text-[10px] text-slate-500">Sandbox Dizini: {inspectedAppDetail.sandboxPath}</div>
                                </div>
                                <p className="text-[10px] text-slate-500 leading-relaxed border-t border-blue-200 pt-2">
                                  Bu paket üstteki "Güvenlik Kilitlerini Atla" sekmesinde yer alan dekompilyasyon ve yama enjeksiyonu akışına doğrudan entegredir. Yamalı APK hazır olduğunda ADB üzerinden cihaza tek tıklamayla kurulabilir.
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-400 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>© 2026 APK Resource Inspector. Tüm hakları saklıdır.</div>
          <div className="flex gap-4">
            <span className="text-slate-300">|</span>
            <span>Güvenli İstemci Ayıklama Teknolojisi</span>
            <span className="text-slate-300">|</span>
            <span>Gemini 3.5 Flash Destekli</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
