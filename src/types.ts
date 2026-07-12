export type ApkFileType = "image" | "xml" | "code" | "asset" | "metadata" | "other";

export interface ApkFileItem {
  id: string;
  path: string;
  name: string;
  dir: string;
  size: number;
  type: ApkFileType;
  extension: string;
  isBinary: boolean;
}

export interface ManifestInfo {
  packageName?: string;
  versionCode?: string;
  versionName?: string;
  minSdkVersion?: string;
  targetSdkVersion?: string;
  permissions: string[];
  activities: string[];
  services: string[];
  receivers: string[];
}

export interface AnalysisCache {
  manifest?: string;
  structure?: string;
  files: Record<string, string>; // filePath -> AI explanation
}
