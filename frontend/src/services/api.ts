import { safeStorageGet, safeStorageRemove, safeStorageSet } from "../lib/utils";

const API_BASE_URL = "http://127.0.0.1:8000/api/v1";
const TOKEN_KEY = "skinai_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let unauthorizedHandler: ((message: string) => void) | null = null;

export function setUnauthorizedHandler(handler: ((message: string) => void) | null) {
  unauthorizedHandler = handler;
}

async function parseApiError(
  response: Response,
  fallbackMessage: string,
  allowAuthReset = true
): Promise<ApiError> {
  const err = await response.json().catch(() => ({}));
  const detail =
    typeof err?.detail === "string" && err.detail.trim() ? err.detail.trim() : fallbackMessage;
  if (response.status === 401 && allowAuthReset) {
    clearAuthToken();
    safeStorageRemove("skinai_user");
    unauthorizedHandler?.(detail);
  }
  return new ApiError(detail, response.status);
}

export function getAuthToken(): string | null {
  return safeStorageGet(TOKEN_KEY);
}

export function setAuthToken(token: string) {
  safeStorageSet(TOKEN_KEY, token);
}

export function clearAuthToken() {
  safeStorageRemove(TOKEN_KEY);
}

export function hasValidSessionToken(): boolean {
  const token = getAuthToken();
  if (!token) return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
    if (typeof payload.sub !== "string" && typeof payload.sub !== "number") return false;
    if (typeof payload.exp === "number" && Date.now() >= payload.exp * 1000) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

export interface UserProfile {
  id: number;
  user_code: string;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
}

export interface QualityEvaluation {
  is_authentic: boolean;
  score: number;
  status_label: string;
  quality_checks?: {
    resolution: string;
    sharpness_laplacian: number;
    brightness_mean: number;
    contrast_std: number;
    noise_ratio?: number;
    issues: string[];
  };
}

export interface AnalysisResultData {
  success: boolean;
  record_id?: number;
  filename: string;
  patient_tag?: string;
  body_site?: string;
  timestamp?: string;
  analysis: {
    authenticity: QualityEvaluation;
    classification: {
      prediction: "Benign" | "Malignant" | string;
      risk_level?: string;
      confidence_percent: number;
      malignant_probability: number;
      benign_probability?: number;
      is_uncertain?: boolean;
      calibrated_threshold?: number;
      temperature?: number;
      positive_label?: string;
      clinical_note?: string;
    };
    original_image_base64?: string | null;
    gradcam_overlay_base64: string | null;
  };
}

export interface PharmacyMedication {
  trade_name: string;
  active: string;
  usage: string;
}

export interface SkinCareReportData {
  success: boolean;
  record_id?: number;
  timestamp?: string;
  filename: string;
  skincare_report: {
    detected_condition: string;
    arabic_title: string;
    severity: string;
    confidence_percent: number;
    skin_type_analyzed: string;
    pregnant_or_nursing?: boolean;
    predicted_class?: string;
    abstained?: boolean;
    out_of_scope?: boolean;
    abstain_threshold_percent?: number;
    class_probabilities?: Record<string, number>;
    model_file?: string;
    quality_checks?: QualityEvaluation;
    biomarkers: {
      erythema_redness_index: number;
      pigmentation_pih_index: number;
      sebum_oiliness_index: number;
      texture_roughness_index: number;
    };
    clinical_explanation: string;
    active_ingredients: string[];
    pharmacy_medications?: PharmacyMedication[];
    targeted_spot_treatment: string;
    am_routine: string[];
    pm_routine: string[];
    avoid_list: string[];
    original_image_base64: string;
    annotated_map_base64: string;
  };
}

export interface SkinCareHistoryRecord {
  id: number;
  user_id: number;
  timestamp: string;
  filename: string;
  skin_type: string;
  detected_condition: string;
  arabic_title: string;
  severity: string;
  confidence_percent: number;
  redness_index: number;
  pigmentation_index: number;
  sebum_index: number;
  original_image_base64: string;
  annotated_map_base64: string;
  skincare_report: SkinCareReportData["skincare_report"];
}

export interface HistoryRecord {
  id: number;
  user_id?: number;
  timestamp: string;
  filename: string;
  patient_tag: string;
  body_site: string;
  is_authentic: number;
  auth_score: number;
  prediction: string;
  confidence_percent: number;
  malignant_probability: number;
  original_image_base64: string | null;
  gradcam_overlay_base64: string | null;
}

export interface DashboardStats {
  total_scans: number;
  malignant_detected: number;
  benign_detected: number;
  synthetic_filtered: number;
  timeline_trend: {
    id: number;
    timestamp: string;
    malignant_probability: number;
    confidence_percent: number;
    prediction: string;
    body_site: string;
  }[];
}

export interface ModelsInfoResponse {
  success: boolean;
  oncology: {
    loaded: boolean;
    model_file: string | null;
    config: Record<string, any>;
    metrics: Record<string, any>;
  };
  skincare: {
    loaded: boolean;
    model_file: string | null;
    config: Record<string, any>;
    metrics: Record<string, any>;
  };
}

export async function fetchModelsInfo(): Promise<ModelsInfoResponse> {
  const response = await fetch(`${API_BASE_URL}/models/info`);
  if (!response.ok) throw await parseApiError(response, "Failed to fetch live model metrics", false);
  return response.json();
}

export async function registerUserApi(
  fullName: string,
  email: string,
  password: string,
  role = "Patient / Client"
): Promise<{ success: boolean; access_token?: string; user: UserProfile }> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ full_name: fullName, email, password, role }),
  });
  if (!response.ok) {
    throw await parseApiError(response, "Registration failed", false);
  }
  const data = await response.json();
  if (data.access_token) setAuthToken(data.access_token);
  return data;
}

export async function loginUserApi(
  email: string,
  password: string
): Promise<{ success: boolean; access_token?: string; user: UserProfile }> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw await parseApiError(response, "Invalid email or password", false);
  }
  const data = await response.json();
  if (data.access_token) setAuthToken(data.access_token);
  return data;
}

export async function updateProfileApi(
  fullName: string,
  email: string,
  currentPassword: string,
  newPassword?: string
): Promise<{ success: boolean; user: UserProfile; access_token?: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/profile`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      full_name: fullName,
      email,
      current_password: currentPassword,
      new_password: newPassword || null,
    }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const detail =
      typeof err?.detail === "string" && err.detail.trim()
        ? err.detail.trim()
        : "Failed to update profile";
    const isWrongPassword = /incorrect current password|identity verification failed/i.test(detail);
    const isSessionAuthError = response.status === 401 && !isWrongPassword;
    if (isSessionAuthError) {
      clearAuthToken();
      safeStorageRemove("skinai_user");
      unauthorizedHandler?.(detail);
    }
    throw new ApiError(detail, response.status);
  }
  const data = await response.json();
  if (data.access_token) setAuthToken(data.access_token);
  return data;
}

export async function analyzeSkinImage(
  file: File,
  patientTag = "General Scan",
  bodySite = "Unspecified",
  signal?: AbortSignal
): Promise<AnalysisResultData> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("patient_tag", patientTag);
  formData.append("body_site", bodySite);

  const response = await fetch(`${API_BASE_URL}/analyze`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
    signal,
  });

  if (!response.ok) {
    throw await parseApiError(response, "Failed to analyze image");
  }
  return response.json();
}

export async function analyzeSkinCareApi(
  file: File,
  skinType = "Oily",
  mainConcern = "Auto-Detect",
  pregnantOrNursing = false,
  signal?: AbortSignal
): Promise<SkinCareReportData> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("skin_type", skinType);
  formData.append("main_concern", mainConcern);
  formData.append("pregnant_or_nursing", String(pregnantOrNursing));

  const response = await fetch(`${API_BASE_URL}/skincare/analyze`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
    signal,
  });

  if (!response.ok) {
    throw await parseApiError(response, "Failed to analyze skin care image");
  }
  return response.json();
}

export async function fetchSkinCareHistory(): Promise<{ success: boolean; history: SkinCareHistoryRecord[] }> {
  const response = await fetch(`${API_BASE_URL}/skincare/history`, { headers: authHeaders() });
  if (!response.ok) throw await parseApiError(response, "Failed to fetch skincare history");
  return response.json();
}

export async function deleteSkinCareHistoryItem(recordId: number) {
  const response = await fetch(`${API_BASE_URL}/skincare/history/${recordId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!response.ok) throw await parseApiError(response, "Failed to delete skincare record");
  return response.json();
}

export async function fetchAnalysisHistory(): Promise<{ success: boolean; history: HistoryRecord[] }> {
  const response = await fetch(`${API_BASE_URL}/history`, { headers: authHeaders() });
  if (!response.ok) throw await parseApiError(response, "Failed to fetch history");
  return response.json();
}

export async function fetchDashboardStats(): Promise<{ success: boolean; stats: DashboardStats }> {
  const response = await fetch(`${API_BASE_URL}/stats`, { headers: authHeaders() });
  if (!response.ok) throw await parseApiError(response, "Failed to fetch stats");
  return response.json();
}

export async function deleteHistoryItem(recordId: number) {
  const response = await fetch(`${API_BASE_URL}/history/${recordId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!response.ok) throw await parseApiError(response, "Failed to delete record");
  return response.json();
}

export function convertRecordToResultData(record: HistoryRecord): AnalysisResultData {
  return {
    success: true,
    record_id: record.id,
    filename: record.filename,
    patient_tag: record.patient_tag,
    body_site: record.body_site,
    timestamp: record.timestamp,
    analysis: {
      authenticity: {
        is_authentic: record.is_authentic === 1,
        score: record.auth_score,
        status_label: record.is_authentic === 1 ? "QUALITY VERIFIED" : "LOW IMAGE QUALITY",
      },
      classification: {
        prediction: record.prediction,
        confidence_percent: record.confidence_percent,
        malignant_probability: record.malignant_probability,
        benign_probability: Number((100 - record.malignant_probability).toFixed(2)),
      },
      original_image_base64: record.original_image_base64,
      gradcam_overlay_base64: record.gradcam_overlay_base64,
    },
  };
}
