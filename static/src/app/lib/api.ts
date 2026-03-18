// Determine API base URL:
// - If on standard ports (443, 80, or empty) → same origin, no port (for reverse proxy setups)
// - If on dev port (e.g., 5173) → use separate API port (3001)
const isStandardPort = !window.location.port || window.location.port === "443" || window.location.port === "80";
const API_PORT = import.meta.env.VITE_API_PORT || "3001";
const API_HOST = import.meta.env.VITE_API_HOST || window.location.hostname;
const API_PROTOCOL = import.meta.env.VITE_API_PROTOCOL || window.location.protocol;
const API_BASE = isStandardPort 
  ? `${API_PROTOCOL}//${API_HOST}/api`
  : `${API_PROTOCOL}//${API_HOST}:${API_PORT}/api`;

export async function checkEmailExists(email: string): Promise<{ exists: boolean }> {
  const res = await fetch(`${API_BASE}/auth/check-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return res.json();
}

export interface User {
  id: string;
  email: string;
  name: string;
  age?: string;
  location?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  latitude?: number;
  longitude?: number;
  insurance?: string;
  insurancePlans?: string[];
  cancerType?: string;
  stage?: string;
  previousTreatments?: string;
  doctorStyles?: string[];
  ratings?: {
    waitTime: number;
    communication: number;
    emotionalSupport: number;
    knowledgeable: number;
    insuranceNetwork: number;
    personalConnection: number;
    experience: number;
    location: number;
  };
  hasCompletedOnboarding: boolean;
  selectedDoctorId?: string;
  customDoctorContacts?: Record<string, {
    phone?: string;
    email?: string;
    address?: string;
  }>;
  financialAidProfile?: FinancialAidProfile;
  supportGroupProfile?: SupportGroupProfile;
  selectedSupportGroupId?: string;
  selectedFinancialAidOption?: FinancialAidOption;
}

export interface FinancialAidProfile {
  annualIncome?: string;
  householdSize?: number;
  employmentStatus?: string;
  hasOtherInsurance?: boolean;
  needsTravelAssistance?: boolean;
  needsMedicationAssistance?: boolean;
  needsHousingAssistance?: boolean;
}

export interface SupportGroupProfile {
  emotionalSupport: number;
  practicalAdvice: number;
  peerConnection: number;
  professionalModeration: number;
  prefersOnline: boolean;
  needsCaregiverSupport: boolean;
  zipCode?: string;
  cancerType?: string;
  age?: string;
}

export interface FinancialAidOption {
  type: string;
  name: string;
  description: string;
  doctorId: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode: string;
  location: string;
  contactPhone: string;
  contactEmail: string;
  yearsExperience: number;
  rating: number;
  patientCount: number;
  education: string;
  clinicalTrials: number;
  hospitalType: "teaching" | "community";
  cancerSpecialties: string[];
  doctorStyles: string[];
  awards: string[];
  scores: {
    waitTime: number;
    communication: number;
    emotionalSupport: number;
    knowledgeable: number;
    personalConnection: number;
    experience: number;
  };
  insurance: {
    acceptsMedicaid: boolean;
    plans: Record<string, string[]>;
  };
  financialAid: {
    acceptsPaymentPlans: boolean;
    slidingScaleFees: boolean;
    charityCareProgramAvailable: boolean;
    financialCounselorAvailable: boolean;
    estimatedCopay: string;
    patientAssistancePrograms: string[];
  };
}

export interface DoctorMatch extends Doctor {
  matchScore: number;
  matchReasons: string[];
  matchInsurance: boolean;
  distanceMiles: number | null;
  geocodeError?: string | null;
  inNetwork: boolean;
}

export interface SupportGroup {
  id: string;
  name: string;
  description: string;
  cancerTypes: string[];
  meetingType: string;
  meetingFrequency: string;
  website: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode: string;
  location: string;
  memberCount: number;
  scores: {
    emotionalSupport: number;
    practicalAdvice: number;
    peerConnection: number;
    professionalModeration: number;
    accessibility: number;
  };
  rating: number;
  reviewCount: number;
  ageGroup: string;
  focusAreas: string[];
  hasOnlineOption: boolean;
  hasCaregiverSupport: boolean;
}

export interface SupportGroupMatch extends SupportGroup {
  matchScore: number;
  matchReasons: string[];
  distanceMiles: number | null;
  geocodeError?: string | null;
}

export interface SymptomLog {
  id: string;
  userId: string;
  dateISO: string;
  exerciseMin: number;
  sleepHrs: number;
  dietQuality: number;
  waterGlasses: number;
  energy: number;
  pain: number;
  mood: "Happy" | "Okay" | "Stressed" | "Sad";
  temperatureF: number;
  weightLbs: number;
  notes: string;
}

export interface VoiceJournalResponse {
  promptId: number;
  question: string;
  category: string;
  response: string;
}

export interface VoiceJournalExtractedData {
  detectedMood?: string;
  painLevel?: number;
  energyLevel?: number;
  sleepQuality?: string;
  symptoms: string[];
  concerns: string[];
}

export interface VoiceJournal {
  id: string;
  userId: string;
  dateISO: string;
  responses: VoiceJournalResponse[];
  fullTranscript: string;
  extractedData: VoiceJournalExtractedData;
  mood?: string;
  painLevel?: number;
  energyLevel?: number;
  sleepQuality?: string;
}

export interface Appointment {
  id: string;
  userId: string;
  doctorId: string;
  doctorName: string;
  title: string;
  dateTime: string;
  status: string;
  notes: string;
}

export async function register(email: string, password: string, name?: string): Promise<{ success: boolean; user?: User; error?: string }> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name }),
  });
  return res.json();
}

export async function login(email: string, password: string): Promise<{ success: boolean; user?: User; error?: string }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return res.json();
}

export async function verifyCode(code: string): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`${API_BASE}/auth/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  return res.json();
}

export async function getUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${userId}`);
  return res.json();
}

export async function updateUser(userId: string, updates: Partial<User>): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  return res.json();
}

export async function completeOnboarding(userId: string, patientData: any): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}/complete-onboarding`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ patientData }),
  });
  return res.json();
}

export async function deleteUser(userId: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}`, {
    method: "DELETE",
  });
  return res.json();
}

export async function getDoctorMatches(patientData: any): Promise<DoctorMatch[]> {
  const res = await fetch(`${API_BASE}/doctors/matches`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patientData),
  });
  return res.json();
}

export async function getDoctors(): Promise<Doctor[]> {
  const res = await fetch(`${API_BASE}/doctors`);
  return res.json();
}

export async function getDoctor(doctorId: string): Promise<Doctor> {
  const res = await fetch(`${API_BASE}/doctors/${doctorId}`);
  return res.json();
}

export async function selectDoctor(userId: string, doctorId: string, customContact?: { phone?: string; email?: string; address?: string }): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}/select-doctor`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ doctorId, customContact }),
  });
  return res.json();
}

export async function saveCustomDoctorContact(
  userId: string, 
  doctorId: string, 
  customContact: { phone?: string; email?: string; address?: string }
): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}/doctors/${doctorId}/custom-contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(customContact),
  });
  return res.json();
}

export async function getCustomDoctorContact(
  userId: string, 
  doctorId: string
): Promise<{ phone?: string; email?: string; address?: string } | null> {
  const res = await fetch(`${API_BASE}/users/${userId}/doctors/${doctorId}/custom-contact`);
  if (!res.ok) return null;
  return res.json();
}

export async function deleteCustomDoctorContact(
  userId: string, 
  doctorId: string
): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}/doctors/${doctorId}/custom-contact`, {
    method: "DELETE",
  });
  return res.json();
}

export async function getSupportGroupMatches(userProfile: any): Promise<SupportGroupMatch[]> {
  const res = await fetch(`${API_BASE}/support-groups/matches`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userProfile),
  });
  return res.json();
}

export async function getSupportGroups(): Promise<SupportGroup[]> {
  const res = await fetch(`${API_BASE}/support-groups`);
  return res.json();
}

export async function saveSupportGroupProfile(userId: string, profile: SupportGroupProfile): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}/support-group-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  return res.json();
}

export async function selectSupportGroup(userId: string, supportGroupId: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}/select-support-group`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ supportGroupId }),
  });
  return res.json();
}

export async function getDoctorFinancialAid(doctorId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/doctors/${doctorId}/financial-aid`);
  return res.json();
}

export async function saveFinancialAidProfile(userId: string, profile: FinancialAidProfile): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}/financial-aid-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  return res.json();
}

export async function selectFinancialAidOption(userId: string, option: FinancialAidOption): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/users/${userId}/select-financial-aid`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(option),
  });
  return res.json();
}

export async function getSymptomLogs(userId: string): Promise<SymptomLog[]> {
  const res = await fetch(`${API_BASE}/users/${userId}/symptom-logs`);
  return res.json();
}

export async function saveSymptomLog(userId: string, log: Omit<SymptomLog, "id" | "userId">): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE}/users/${userId}/symptom-logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(log),
  });
  return res.json();
}

export async function getAppointments(userId: string): Promise<Appointment[]> {
  const res = await fetch(`${API_BASE}/users/${userId}/appointments`);
  return res.json();
}

export async function createAppointment(userId: string, appointment: Omit<Appointment, "id" | "userId">): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE}/users/${userId}/appointments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(appointment),
  });
  return res.json();
}

export async function getVoiceJournals(userId: string): Promise<VoiceJournal[]> {
  const res = await fetch(`${API_BASE}/users/${userId}/voice-journals`);
  return res.json();
}

export async function saveVoiceJournal(userId: string, journal: Omit<VoiceJournal, "id" | "userId">): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE}/users/${userId}/voice-journals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(journal),
  });
  return res.json();
}

export interface HealthSummaryData {
  symptomLogs: SymptomLog[];
  voiceJournals: VoiceJournal[];
  patientInfo: {
    name: string;
    cancerType: string;
    stage: string;
  };
}

export interface HealthSummary {
  success: boolean;
  summary: string;
  generatedAt: string;
  dataRange: {
    symptomLogs: number;
    voiceJournals: number;
  };
  rawData?: HealthSummaryData;
  error?: string;
  message?: string;
}

export async function generateHealthSummary(userId: string): Promise<HealthSummary> {
  const res = await fetch(`${API_BASE}/users/${userId}/generate-health-summary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  return res.json();
}

const USER_STORAGE_KEY = "cancercare_user";
const SESSION_EXPIRY_KEY = "cancercare_session_expiry";
const REMEMBER_ME_KEY = "cancercare_remember_me";

const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const REMEMBER_ME_TIMEOUT_MS = 30 * 24 * 60 * 60 * 1000;

export function saveUserToStorage(user: User, rememberMe: boolean = false): void {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  localStorage.setItem(REMEMBER_ME_KEY, String(rememberMe));
  
  const timeout = rememberMe ? REMEMBER_ME_TIMEOUT_MS : SESSION_TIMEOUT_MS;
  const expiryTime = Date.now() + timeout;
  localStorage.setItem(SESSION_EXPIRY_KEY, String(expiryTime));
}

export function refreshSessionExpiry(): void {
  const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === "true";
  const timeout = rememberMe ? REMEMBER_ME_TIMEOUT_MS : SESSION_TIMEOUT_MS;
  const expiryTime = Date.now() + timeout;
  localStorage.setItem(SESSION_EXPIRY_KEY, String(expiryTime));
}

export function isSessionExpired(): boolean {
  const expiryStr = localStorage.getItem(SESSION_EXPIRY_KEY);
  if (!expiryStr) return true;
  
  const expiry = parseInt(expiryStr, 10);
  return Date.now() > expiry;
}

export function getUserFromStorage(): User | null {
  if (isSessionExpired()) {
    clearUserFromStorage();
    return null;
  }
  
  const stored = localStorage.getItem(USER_STORAGE_KEY);
  if (!stored) return null;
  try {
    refreshSessionExpiry();
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function clearUserFromStorage(): void {
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(SESSION_EXPIRY_KEY);
  localStorage.removeItem(REMEMBER_ME_KEY);
}

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface LocationValidationResult extends GeocodeResult {
  valid: boolean;
  error?: string;
}

export async function geocodeLocation(query: string): Promise<GeocodeResult | null> {
  const response = await fetch(`${API_BASE}/geocode`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  
  if (!response.ok) {
    return null;
  }
  
  return response.json();
}

export async function validateLocation(data: {
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}): Promise<LocationValidationResult> {
  const response = await fetch(`${API_BASE}/validate-location`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  
  const result = await response.json();
  
  if (!response.ok) {
    return { 
      valid: false, 
      error: result.error || "Location validation failed",
      latitude: 0,
      longitude: 0,
      formattedAddress: "",
      city: "",
      state: "",
      zipCode: ""
    };
  }
  
  return result;
}
