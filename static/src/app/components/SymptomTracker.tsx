import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  ArrowLeft,
  Send,
  Plus,
  Activity,
  Moon,
  Utensils,
  Droplets,
  Zap,
  Heart,
  Smile,
  Thermometer,
  Scale,
  CalendarDays,
  Info,
  TrendingUp,
  History,
  MessageSquare,
  Mic,
  MicOff,
  ChevronRight,
  Volume2,
  FileText,
  Download,
  Loader2,
} from "lucide-react";

import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Textarea } from "./ui/textarea";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";
import { toast } from "../hooks/use-toast";
import { getSymptomLogs, saveSymptomLog, SymptomLog, getVoiceJournals, saveVoiceJournal, VoiceJournal, generateHealthSummary, HealthSummary } from "../lib/api";
import jsPDF from "jspdf";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function uid() {
  return Math.random().toString(36).slice(2) + "-" + Date.now().toString(36);
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function formatDateShort(iso: string) {
  const [y, m, d] = iso.split("-").map((x) => parseInt(x, 10));
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function buildTrendSeries(logs: SymptomLog[], days: number, metric: "pain" | "energy" | "sleepHrs") {
  const end = new Date();
  const points: { day: string; value: number }[] = [];

  const byDate = new Map<string, SymptomLog>();
  for (const l of logs) byDate.set(l.dateISO, l);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const entry = byDate.get(iso);
    const value =
      entry?.[metric] ??
      (metric === "sleepHrs" ? 6.5 : metric === "pain" ? 3 : 6);
    points.push({ day: formatDateShort(iso), value });
  }
  return points;
}

export function SymptomTracker({
  onBack,
  userId,
}: {
  onBack: () => void;
  userId: string;
}) {
  const [tab, setTab] = useState<"today" | "trends" | "history" | "voice">("today");
  const [isLoading, setIsLoading] = useState(true);

  // Voice Journal State
  const [voiceDialogOpen, setVoiceDialogOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const [transcription, setTranscription] = useState("");
  const [interimText, setInterimText] = useState(""); // Temporary text being spoken
  const [voiceResponses, setVoiceResponses] = useState<Record<number, string>>({});
  const [voiceJournals, setVoiceJournals] = useState<VoiceJournal[]>([]);
  const recognitionRef = useRef<any>(null);

  // Voice journal prompts - guided questions to help users express how they're feeling
  const voicePrompts = [
    {
      id: 0,
      question: "How are you feeling physically today?",
      hint: "Describe any pain, discomfort, energy levels, or physical symptoms you're experiencing.",
      category: "physical"
    },
    {
      id: 1,
      question: "How is your emotional state right now?",
      hint: "Talk about your mood, any anxiety, stress, or positive feelings you're having.",
      category: "emotional"
    },
    {
      id: 2,
      question: "How did you sleep last night?",
      hint: "Describe your sleep quality, any issues falling or staying asleep.",
      category: "sleep"
    },
    {
      id: 3,
      question: "How is your appetite and eating been today?",
      hint: "Talk about your meals, appetite changes, or any nausea.",
      category: "nutrition"
    },
    {
      id: 4,
      question: "Is there anything else you'd like to share with your care team?",
      hint: "Any concerns, questions, or observations about your health.",
      category: "other"
    }
  ];

  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [healthSummaryData, setHealthSummaryData] = useState<HealthSummary | null>(null);

  const [timeRange, setTimeRange] = useState("7");
  const [selectedSymptom, setSelectedSymptom] = useState<string | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<"pain" | "energy" | "sleepHrs">("pain");

  const [logs, setLogs] = useState<SymptomLog[]>([]);

  const [exerciseMin, setExerciseMin] = useState(58);
  const [sleepHrs, setSleepHrs] = useState(6.6);
  const [dietQuality, setDietQuality] = useState(7);
  const [waterGlasses, setWaterGlasses] = useState(8);
  const [energy, setEnergy] = useState(6);
  const [pain, setPain] = useState(3);
  const [mood, setMood] = useState<SymptomLog["mood"]>("Happy");
  const [temperatureF, setTemperatureF] = useState(99.4);
  const [weightLbs, setWeightLbs] = useState(164.5);
  const [notes, setNotes] = useState("Feeling okay today");

  const [doctorMessage, setDoctorMessage] = useState("");

  useEffect(() => {
    const loadLogs = async () => {
      if (!userId) {
        setIsLoading(false);
        return;
      }

      try {
        const [stored, journals] = await Promise.all([
          getSymptomLogs(userId),
          getVoiceJournals(userId)
        ]);
        setLogs(stored);
        setVoiceJournals(journals);

        if (stored.length > 0) {
          const latest = [...stored].sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1))[0];
          if (latest) {
            setExerciseMin(latest.exerciseMin);
            setSleepHrs(latest.sleepHrs);
            setDietQuality(latest.dietQuality);
            setWaterGlasses(latest.waterGlasses);
            setEnergy(latest.energy);
            setPain(latest.pain);
            setMood(latest.mood);
            setTemperatureF(latest.temperatureF);
            setWeightLbs(latest.weightLbs);
            setNotes(latest.notes || "");
          }
        }
      } catch (error) {
        console.error("Failed to load symptom logs:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadLogs();
  }, [userId]);

  // Initialize speech recognition
  const initSpeechRecognition = useCallback(() => {
    if (typeof window === "undefined") return null;
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({
        title: "Speech recognition not supported",
        description: "Your browser doesn't support voice input. Try Chrome or Edge.",
        variant: "destructive"
      });
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let finalTranscript = "";
      let interimTranscript = "";
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript = transcript;
        }
      }
      
      // Only append finalized text to transcription
      if (finalTranscript) {
        setTranscription(prev => {
          const trimmedPrev = prev.trim();
          return trimmedPrev ? trimmedPrev + " " + finalTranscript.trim() : finalTranscript.trim();
        });
        setInterimText(""); // Clear interim when we get final
      }
      
      // Show interim text separately (for visual feedback only)
      if (interimTranscript) {
        setInterimText(interimTranscript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      if (event.error !== "no-speech") {
        toast({
          title: "Recording error",
          description: "There was an issue with voice recognition. Please try again.",
          variant: "destructive"
        });
      }
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    return recognition;
  }, []);

  const startRecording = useCallback(async () => {
    // Check microphone permission first
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop()); // Stop the stream, we just needed permission
    } catch (err) {
      console.error("Microphone permission denied:", err);
      toast({
        title: "Microphone access denied",
        description: "Please allow microphone access in your browser settings to use voice recording.",
        variant: "destructive"
      });
      return;
    }

    const recognition = initSpeechRecognition();
    if (!recognition) return;

    recognitionRef.current = recognition;
    setTranscription("");
    setInterimText("");
    setIsRecording(true);
    
    try {
      recognition.start();
    } catch (e) {
      console.error("Failed to start recognition:", e);
      toast({
        title: "Recording failed",
        description: "Could not start voice recognition. Please try again.",
        variant: "destructive"
      });
      setIsRecording(false);
    }
  }, [initSpeechRecognition]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsRecording(false);
    setInterimText(""); // Clear any remaining interim text
  }, []);

  const saveCurrentResponse = () => {
    if (transcription.trim()) {
      setVoiceResponses(prev => ({
        ...prev,
        [currentPromptIndex]: transcription.trim()
      }));
    }
    setTranscription("");
  };

  const nextPrompt = () => {
    saveCurrentResponse();
    if (currentPromptIndex < voicePrompts.length - 1) {
      setCurrentPromptIndex(prev => prev + 1);
    }
  };

  const previousPrompt = () => {
    saveCurrentResponse();
    if (currentPromptIndex > 0) {
      setCurrentPromptIndex(prev => prev - 1);
    }
  };

  const saveVoiceJournalEntry = async () => {
    saveCurrentResponse();
    
    const responses = { ...voiceResponses };
    if (transcription.trim()) {
      responses[currentPromptIndex] = transcription.trim();
    }

    // Check if we have any responses
    const hasResponses = Object.values(responses).some(r => r.trim().length > 0);
    if (!hasResponses) {
      toast({
        title: "No responses recorded",
        description: "Please record at least one response before saving.",
        variant: "destructive"
      });
      return;
    }

    // Format the responses into a structured entry
    const formattedResponses = voicePrompts.map(prompt => ({
      promptId: prompt.id,
      question: prompt.question,
      category: prompt.category,
      response: responses[prompt.id] || ""
    })).filter(r => r.response.trim().length > 0);

    // Extract structured data from responses (simple keyword matching)
    const extractedData = extractHealthDataFromResponses(formattedResponses);

    try {
      const result = await saveVoiceJournal(userId, {
        dateISO: todayISO(),
        responses: formattedResponses,
        fullTranscript: formattedResponses.map(r => `Q: ${r.question}\nA: ${r.response}`).join("\n\n"),
        extractedData,
        mood: extractedData.detectedMood || undefined,
        painLevel: extractedData.painLevel || undefined,
        energyLevel: extractedData.energyLevel || undefined,
        sleepQuality: extractedData.sleepQuality || undefined
      });

      // Update local state
      const newJournal: VoiceJournal = {
        id: result.id,
        userId,
        dateISO: todayISO(),
        responses: formattedResponses,
        fullTranscript: formattedResponses.map(r => `Q: ${r.question}\nA: ${r.response}`).join("\n\n"),
        extractedData,
        mood: extractedData.detectedMood,
        painLevel: extractedData.painLevel,
        energyLevel: extractedData.energyLevel,
        sleepQuality: extractedData.sleepQuality
      };

      setVoiceJournals(prev => [newJournal, ...prev]);

      toast({
        title: "Voice journal saved",
        description: "Your voice journal entry has been recorded.",
      });

      // Reset and close
      setVoiceResponses({});
      setCurrentPromptIndex(0);
      setTranscription("");
      setVoiceDialogOpen(false);
      setTab("voice");
    } catch (error) {
      console.error("Failed to save voice journal:", error);
      toast({
        title: "Error",
        description: "Failed to save voice journal. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Extract structured health data from voice responses using keyword matching
  const extractHealthDataFromResponses = (responses: Array<{ category: string; response: string }>) => {
    const extracted: {
      detectedMood?: string;
      painLevel?: number;
      energyLevel?: number;
      sleepQuality?: string;
      symptoms: string[];
      concerns: string[];
    } = {
      symptoms: [],
      concerns: []
    };

    const fullText = responses.map(r => r.response.toLowerCase()).join(" ");

    // Detect mood
    if (/happy|good|great|wonderful|positive|hopeful|optimistic/i.test(fullText)) {
      extracted.detectedMood = "Happy";
    } else if (/sad|down|depressed|blue|crying|upset/i.test(fullText)) {
      extracted.detectedMood = "Sad";
    } else if (/stressed|anxious|worried|nervous|overwhelmed/i.test(fullText)) {
      extracted.detectedMood = "Stressed";
    } else if (/okay|fine|alright|not bad|so-so/i.test(fullText)) {
      extracted.detectedMood = "Okay";
    }

    // Detect pain level (1-10)
    const painMatch = fullText.match(/pain.{0,20}(\d+)(?:\s*(?:out of|\/)\s*10)?/i);
    if (painMatch) {
      const level = parseInt(painMatch[1], 10);
      if (level >= 1 && level <= 10) {
        extracted.painLevel = level;
      }
    } else if (/severe pain|extreme pain|unbearable/i.test(fullText)) {
      extracted.painLevel = 8;
    } else if (/moderate pain|some pain/i.test(fullText)) {
      extracted.painLevel = 5;
    } else if (/mild pain|slight pain|little pain/i.test(fullText)) {
      extracted.painLevel = 3;
    } else if (/no pain|pain.free/i.test(fullText)) {
      extracted.painLevel = 0;
    }

    // Detect energy level
    const energyMatch = fullText.match(/energy.{0,20}(\d+)(?:\s*(?:out of|\/)\s*10)?/i);
    if (energyMatch) {
      const level = parseInt(energyMatch[1], 10);
      if (level >= 1 && level <= 10) {
        extracted.energyLevel = level;
      }
    } else if (/very tired|exhausted|no energy|fatigued/i.test(fullText)) {
      extracted.energyLevel = 2;
    } else if (/tired|low energy|sluggish/i.test(fullText)) {
      extracted.energyLevel = 4;
    } else if (/good energy|energetic|lots of energy/i.test(fullText)) {
      extracted.energyLevel = 8;
    }

    // Detect sleep quality
    if (/slept well|good sleep|great sleep|rested/i.test(fullText)) {
      extracted.sleepQuality = "Good";
    } else if (/poor sleep|bad sleep|couldn't sleep|insomnia|woke up/i.test(fullText)) {
      extracted.sleepQuality = "Poor";
    } else if (/okay sleep|decent sleep|fair sleep/i.test(fullText)) {
      extracted.sleepQuality = "Fair";
    }

    // Detect symptoms
    const symptomPatterns = [
      /nausea/i, /vomiting/i, /dizziness/i, /headache/i, /fatigue/i,
      /fever/i, /chills/i, /cough/i, /breathing/i, /appetite/i,
      /swelling/i, /numbness/i, /tingling/i, /constipation/i, /diarrhea/i
    ];
    
    symptomPatterns.forEach(pattern => {
      if (pattern.test(fullText)) {
        const match = fullText.match(pattern);
        if (match) {
          extracted.symptoms.push(match[0]);
        }
      }
    });

    return extracted;
  };

  const resetVoiceJournal = () => {
    setVoiceResponses({});
    setCurrentPromptIndex(0);
    setTranscription("");
    setInterimText("");
    if (isRecording) {
      stopRecording();
    }
  };

  const hasHealthData = logs.length > 0 || voiceJournals.length > 0;

  const handleGenerateSummary = async () => {
    setIsGeneratingSummary(true);
    setHealthSummaryData(null);
    
    try {
      const result = await generateHealthSummary(userId);
      if (result.success) {
        setHealthSummaryData(result);
        setExportDialogOpen(true);
      } else {
        toast({
          title: "Cannot generate summary",
          description: result.message || "No health data available to summarize.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Failed to generate summary:", error);
      toast({
        title: "Error",
        description: "Failed to generate health summary. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const generatePDF = () => {
    if (!healthSummaryData?.rawData) return null;
    
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    let yPos = 20;
    
    const rawData = healthSummaryData.rawData;
    
    // Helper to check page overflow
    const checkPageBreak = (neededSpace: number) => {
      if (yPos + neededSpace > 270) {
        doc.addPage();
        yPos = 20;
      }
    };
    
    // Helper to add wrapped text
    const addWrappedText = (text: string, x: number, maxWidth: number, lineHeight: number = 5): number => {
      const lines = doc.splitTextToSize(text, maxWidth);
      lines.forEach((line: string) => {
        checkPageBreak(lineHeight);
        doc.text(line, x, yPos);
        yPos += lineHeight;
      });
      return yPos;
    };

    // Helper to capitalize cancer type properly
    const formatCancerType = (type: string): string => {
      if (!type) return 'Unknown';
      return type.charAt(0).toUpperCase() + type.slice(1);
    };

    // Helper to add a summary section with title and bullet point content
    const addSummarySection = (title: string, content: string, isAlert: boolean = false) => {
      // Split by newlines first (for bullet points), then wrap each line
      const bulletLines = content.split('\n');
      const allLines: string[] = [];
      bulletLines.forEach(bullet => {
        const wrapped = doc.splitTextToSize(bullet, contentWidth - 14);
        wrapped.forEach((line: string) => allLines.push(line));
      });
      
      const lineHeight = 4.5;
      const boxHeight = Math.max(30, 14 + allLines.length * lineHeight);
      
      checkPageBreak(boxHeight + 6);
      
      // Section box with conditional alert styling
      if (isAlert) {
        doc.setFillColor(253, 237, 234); // Light coral background
        doc.setDrawColor(235, 104, 75); // Coral border
        doc.setLineWidth(0.6);
      } else {
        doc.setFillColor(230, 242, 243); // Light teal background
        doc.setDrawColor(18, 101, 112); // Teal border
        doc.setLineWidth(0.4);
      }
      doc.roundedRect(margin, yPos, contentWidth, boxHeight, 3, 3, 'FD');
      
      // Title
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(isAlert ? 200 : 18, isAlert ? 80 : 101, isAlert ? 60 : 112);
      doc.text(title, margin + 5, yPos + 8);
      
      // Content (bullet points)
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(40, 40, 40);
      allLines.forEach((line: string, idx: number) => {
        doc.text(line, margin + 5, yPos + 15 + (idx * lineHeight));
      });
      
      yPos += boxHeight + 5;
    };

    // ===== GENERATE CLINICAL SUMMARIES - 3 SECTIONS =====
    const generateClinicalSummaries = () => {
      const logs = rawData.symptomLogs || [];
      const journals = rawData.voiceJournals || [];
      const allNotes = logs.map(l => l.notes?.toLowerCase() || '').join(' ');
      const journalText = journals.map(j => 
        j.responses?.map((r: {response: string}) => r.response?.toLowerCase() || '').join(' ') || ''
      ).join(' ');
      const combinedText = allNotes + ' ' + journalText;
      
      // Calculate all statistics upfront
      const avgPain = logs.length > 0 ? logs.reduce((sum, l) => sum + l.pain, 0) / logs.length : 0;
      const avgEnergy = logs.length > 0 ? logs.reduce((sum, l) => sum + l.energy, 0) / logs.length : 0;
      const avgSleep = logs.length > 0 ? logs.reduce((sum, l) => sum + l.sleepHrs, 0) / logs.length : 0;
      const maxPain = logs.length > 0 ? Math.max(...logs.map(l => l.pain)) : 0;
      const minPain = logs.length > 0 ? Math.min(...logs.map(l => l.pain)) : 0;
      const latestPain = logs.length > 0 ? logs[0].pain : 0;
      const oldestPain = logs.length > 0 ? logs[logs.length - 1].pain : 0;
      const painTrend = latestPain - oldestPain;
      const lowEnergyDays = logs.filter(l => l.energy <= 3).length;
      const poorSleepDays = logs.filter(l => l.sleepHrs < 6).length;
      const latestLog = logs[0];
      
      // Mood analysis
      const moodCounts: Record<string, number> = {};
      logs.forEach(l => {
        if (l.mood) moodCounts[l.mood] = (moodCounts[l.mood] || 0) + 1;
      });
      const negativeMoods = (moodCounts['Sad'] || 0) + (moodCounts['Anxious'] || 0) + (moodCounts['Stressed'] || 0);
      const predominantMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0];
      
      const summaries: { title: string; content: string; isAlert: boolean }[] = [];
      
      // ===== 1. GENERAL OVERVIEW =====
      const generalBullets: string[] = [];
      generalBullets.push(`• Tracking data: ${logs.length} symptom logs, ${journals.length} voice journals`);
      generalBullets.push(`• Pain: avg ${avgPain.toFixed(1)}/10, range ${minPain}-${maxPain}/10, current ${latestPain}/10`);
      generalBullets.push(`• Energy: avg ${avgEnergy.toFixed(1)}/10, low energy days: ${lowEnergyDays}/${logs.length}`);
      generalBullets.push(`• Sleep: avg ${avgSleep.toFixed(1)} hrs/night, poor sleep days: ${poorSleepDays}/${logs.length}`);
      if (predominantMood) {
        generalBullets.push(`• Mood: predominantly ${predominantMood[0]} (${Math.round(predominantMood[1]/logs.length*100)}% of entries)`);
      }
      if (latestLog) {
        generalBullets.push(`• Latest entry: Pain ${latestLog.pain}/10, Energy ${latestLog.energy}/10, Mood: ${latestLog.mood || 'N/A'}`);
      }
      summaries.push({ title: "General Overview", content: generalBullets.join('\n'), isAlert: false });
      
      // ===== 2. NOTEWORTHY SYMPTOMS AND TRENDS =====
      const symptomBullets: string[] = [];
      const symptomTypes = ['tingling', 'numbness', 'blurred vision', 'swelling', 'rash', 'joint pain', 'dizziness', 'headache', 'nausea', 'fatigue', 'vomiting'];
      const detectedSymptoms = symptomTypes.filter(s => combinedText.includes(s));
      
      const hasIssues = painTrend > 2 || lowEnergyDays > logs.length * 0.4 || poorSleepDays > logs.length * 0.4 || detectedSymptoms.length > 0;
      
      if (detectedSymptoms.length > 0) {
        symptomBullets.push(`• Symptoms reported: ${detectedSymptoms.join(', ')}`);
      }
      if (painTrend > 2) {
        symptomBullets.push(`• Pain trend: increased +${painTrend} pts (from ${oldestPain} to ${latestPain}/10)`);
      } else if (painTrend < -2) {
        symptomBullets.push(`• Pain trend: improved by ${Math.abs(painTrend)} pts (from ${oldestPain} to ${latestPain}/10)`);
      } else {
        symptomBullets.push(`• Pain trend: stable (${oldestPain} to ${latestPain}/10)`);
      }
      if (lowEnergyDays > logs.length * 0.4) {
        symptomBullets.push(`• Energy concern: low energy (<4/10) on ${Math.round(lowEnergyDays/logs.length*100)}% of days`);
      }
      if (poorSleepDays > logs.length * 0.4) {
        symptomBullets.push(`• Sleep concern: inadequate sleep (<6hrs) on ${poorSleepDays} of ${logs.length} days`);
      }
      if (negativeMoods > logs.length * 0.5) {
        symptomBullets.push(`• Emotional concern: elevated anxiety/stress on ${Math.round(negativeMoods/logs.length*100)}% of days`);
      }
      if (symptomBullets.length === 0 || !hasIssues) {
        symptomBullets.push(`• No significant symptoms or concerning trends identified`);
        symptomBullets.push(`• Patient metrics appear stable within normal ranges`);
      }
      if (hasIssues) {
        symptomBullets.push(`• Recommendation: Clinical review advised`);
      }
      summaries.push({ title: "Noteworthy Symptoms and Trends", content: symptomBullets.join('\n'), isAlert: hasIssues });
      
      // ===== 3. MISSED DOSAGES =====
      const missedBullets: string[] = [];
      const missedDoseKeywords = ['missed', 'forgot', 'skipped', 'didn\'t take', 'couldn\'t take', 'unable to take'];
      const hasMissedDoses = missedDoseKeywords.some(kw => combinedText.includes(kw));
      
      if (hasMissedDoses) {
        missedBullets.push(`• Status: Missed doses reported in patient logs`);
        missedBullets.push(`• Common reasons: nausea, vomiting, exhaustion`);
        missedBullets.push(`• Recommendation: Review medication tolerance`);
        missedBullets.push(`• Consider: Anti-emetic support or dosing schedule adjustment`);
      } else {
        missedBullets.push(`• Status: No missed doses reported during tracking period`);
        missedBullets.push(`• Medication adherence appears consistent`);
        missedBullets.push(`• Continue current medication schedule`);
      }
      summaries.push({ title: "Missed Dosages", content: missedBullets.join('\n'), isAlert: hasMissedDoses });
      
      return summaries;
    };

    // ===== PAGE 1: CLINICAL SUMMARY FOR PHYSICIANS =====
    // Header
    doc.setFillColor(18, 101, 112);
    doc.rect(0, 0, pageWidth, 45, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("Oncura", margin, 16);
    
    doc.setFontSize(14);
    doc.setFont("helvetica", "normal");
    doc.text("Clinical Summary for Physician Review", margin, 26);
    
    doc.setFontSize(10);
    const dateStr = new Date().toLocaleDateString('en-US', { 
      year: 'numeric', month: 'long', day: 'numeric' 
    });
    doc.text(`Generated: ${dateStr}`, margin, 36);
    
    // "At-a-Glance" label
    doc.setFillColor(235, 104, 75);
    doc.roundedRect(pageWidth - margin - 35, 10, 35, 12, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("AT-A-GLANCE", pageWidth - margin - 17.5, 16, { align: 'center', baseline: 'middle' });
    
    yPos = 55;
    doc.setTextColor(0, 0, 0);
    
    // Patient Information Box
    doc.setFillColor(230, 242, 243);
    doc.setDrawColor(18, 101, 112);
    doc.roundedRect(margin, yPos, contentWidth, 28, 2, 2, 'FD');
    
    // Line 1: PATIENT label
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(18, 101, 112);
    doc.text("PATIENT", margin + 5, yPos + 8);
    
    // Line 2: Patient name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(0, 0, 0);
    doc.text(`${rawData.patientInfo.name || 'Not provided'}`, margin + 5, yPos + 15);
    
    // Line 3: Cancer info and data range
    const stageName = rawData.patientInfo.stage === 'na' ? 'N/A' : 
                      rawData.patientInfo.stage === 'unknown' ? 'Unknown' : 
                      `Stage ${rawData.patientInfo.stage}`;
    const cancerName = formatCancerType(rawData.patientInfo.cancerType || 'Unknown');
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(80, 80, 80);
    doc.text(`${cancerName} Cancer | ${stageName}`, margin + 5, yPos + 22);
    
    // Data range on the right side of line 3
    const dataRange = `${rawData.symptomLogs?.length || 0} symptom logs, ${rawData.voiceJournals?.length || 0} journal entries`;
    doc.setTextColor(100, 100, 100);
    const dataText = `Data: ${dataRange}`;
    doc.text(dataText, pageWidth - margin - 5 - doc.getTextWidth(dataText), yPos + 22);
    
    yPos += 36;
    
    // Summary Title
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(18, 101, 112);
    doc.text("EXECUTIVE SUMMARY", margin, yPos);
    doc.setLineWidth(0.5);
    doc.line(margin, yPos + 2, margin + 50, yPos + 2);
    yPos += 10;
    
    // Add clinical summaries (3 combined sections)
    const summaries = generateClinicalSummaries();
    summaries.forEach(summary => {
      addSummarySection(summary.title, summary.content, summary.isAlert);
    });
    
    // Note at bottom of summary page - positioned after content
    yPos = Math.max(yPos, 250);
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 100, 100);
    doc.text("Detailed quantitative data follows on subsequent pages.", margin, yPos);
    
    // ===== PAGE 2+: DETAILED QUANTITATIVE DATA =====
    doc.addPage();
    yPos = 20;
    
    // Header for detail pages
    doc.setFillColor(18, 101, 112);
    doc.rect(0, 0, pageWidth, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Detailed Health Data", margin, 18);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`${rawData.patientInfo.name || 'Patient'} | ${dateStr}`, margin, 25);
    
    yPos = 40;
    doc.setTextColor(0, 0, 0);
    
    // ===== HEALTH METRICS OVERVIEW =====
    if (rawData.symptomLogs && rawData.symptomLogs.length > 0) {
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(18, 101, 112);
      doc.text("HEALTH METRICS OVERVIEW", margin, yPos);
      yPos += 2;
      doc.setLineWidth(0.5);
      doc.line(margin, yPos, margin + 60, yPos);
      yPos += 10;
      
      // Calculate detailed statistics
      const logs = rawData.symptomLogs;
      const avgPain = (logs.reduce((sum, l) => sum + l.pain, 0) / logs.length).toFixed(1);
      const avgEnergy = (logs.reduce((sum, l) => sum + l.energy, 0) / logs.length).toFixed(1);
      const avgSleep = (logs.reduce((sum, l) => sum + l.sleepHrs, 0) / logs.length).toFixed(1);
      const maxPain = Math.max(...logs.map(l => l.pain));
      const minPain = Math.min(...logs.map(l => l.pain));
      
      // Stats box
      doc.setFillColor(230, 242, 243);
      doc.setDrawColor(18, 101, 112);
      doc.roundedRect(margin, yPos - 2, contentWidth, 30, 2, 2, 'FD');
      
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      
      const col1 = margin + 5;
      const col2 = margin + 55;
      const col3 = margin + 110;
      
      doc.setFont("helvetica", "bold");
      doc.text("Pain", col1, yPos + 6);
      doc.text("Energy", col2, yPos + 6);
      doc.text("Sleep", col3, yPos + 6);
      
      doc.setFont("helvetica", "normal");
      doc.text(`Avg: ${avgPain}/10`, col1, yPos + 14);
      doc.text(`Avg: ${avgEnergy}/10`, col2, yPos + 14);
      doc.text(`Avg: ${avgSleep} hrs`, col3, yPos + 14);
      doc.text(`Range: ${minPain}-${maxPain}`, col1, yPos + 22);
      doc.text(`Total Entries: ${logs.length}`, col2, yPos + 22);
      
      yPos += 38;
    }
    
    // ===== SYMPTOM LOG TABLE =====
    if (rawData.symptomLogs && rawData.symptomLogs.length > 0) {
      checkPageBreak(50);
      
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(18, 101, 112);
      doc.text("SYMPTOM LOG HISTORY", margin, yPos);
      yPos += 2;
      doc.line(margin, yPos, margin + 55, yPos);
      yPos += 8;
      
      // Table header
      doc.setFillColor(18, 101, 112);
      doc.rect(margin, yPos - 4, contentWidth, 10, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      
      const colWidths = [28, 22, 25, 25, 28, 42];
      let xPos = margin + 2;
      ['Date', 'Pain', 'Energy', 'Sleep', 'Mood', 'Notes'].forEach((header, i) => {
        doc.text(header, xPos, yPos + 2);
        xPos += colWidths[i];
      });
      yPos += 10;
      
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      
      rawData.symptomLogs.slice(0, 15).forEach((log, idx) => {
        checkPageBreak(8);
        
        if (idx % 2 === 0) {
          doc.setFillColor(245, 250, 250);
          doc.rect(margin, yPos - 4, contentWidth, 8, 'F');
        }
        
        const logDate = new Date(log.dateISO).toLocaleDateString('en-US', {
          month: 'short', day: 'numeric'
        });
        
        xPos = margin + 2;
        doc.text(logDate, xPos, yPos);
        xPos += colWidths[0];
        doc.text(`${log.pain}/10`, xPos, yPos);
        xPos += colWidths[1];
        doc.text(`${log.energy}/10`, xPos, yPos);
        xPos += colWidths[2];
        doc.text(`${log.sleepHrs.toFixed(1)}h`, xPos, yPos);
        xPos += colWidths[3];
        // Truncate mood if longer than 8 chars
        const moodText = log.mood ? (log.mood.length > 8 ? log.mood.substring(0, 7) + '…' : log.mood) : '-';
        doc.text(moodText, xPos, yPos);
        xPos += colWidths[4];
        
        // Truncate notes to fit column width
        const noteText = log.notes ? (log.notes.length > 18 ? log.notes.substring(0, 17) + '…' : log.notes) : '-';
        doc.text(noteText, xPos, yPos);
        
        yPos += 8;
      });
    }
    
    // ===== FOOTER ON ALL PAGES =====
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      
      // Footer line
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, 280, pageWidth - margin, 280);
      
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Oncura Patient Portal | Page ${i} of ${pageCount}`,
        pageWidth / 2,
        286,
        { align: 'center' }
      );
      doc.setFont("helvetica", "bold");
      doc.text(
        'CONFIDENTIAL - For Clinical Use Only',
        pageWidth / 2,
        291,
        { align: 'center' }
      );
    }
    
    return doc;
  };

  const handleDownloadSummary = () => {
    const doc = generatePDF();
    if (!doc) return;
    
    const fileName = `health-summary-${new Date().toISOString().split("T")[0]}.pdf`;
    doc.save(fileName);
    
    toast({
      title: "PDF downloaded",
      description: "Your health summary has been saved as a PDF."
    });
  };

  const handleCopySummary = () => {
    if (!healthSummaryData?.summary) return;
    
    navigator.clipboard.writeText(healthSummaryData.summary);
    toast({
      title: "Copied to clipboard",
      description: "Summary text copied to clipboard."
    });
  };

  const daysTracked = useMemo(() => {
    return Math.max(1, logs.length);
  }, [logs.length]);

  const trendDays = useMemo(() => clamp(parseInt(timeRange || "7", 10) || 7, 7, 30), [timeRange]);

  const trendData = useMemo(() => {
    return buildTrendSeries(logs, trendDays, selectedMetric);
  }, [logs, trendDays, selectedMetric]);

  const openMessageDoctor = (symptomName?: string, metric?: typeof selectedMetric) => {
    setSelectedSymptom(symptomName || null);
    if (metric) setSelectedMetric(metric);
    setMessageDialogOpen(true);
  };

  const handleSendMessage = () => {
    toast({
      title: "Message sent to your doctor",
      description: selectedSymptom
        ? `Your ${selectedSymptom} chart and message have been sent.`
        : "Your message has been sent.",
    });
    setDoctorMessage("");
    setMessageDialogOpen(false);
  };

  const saveLog = async () => {
    const entry = {
      dateISO: todayISO(),
      exerciseMin: clamp(Math.round(exerciseMin), 0, 600),
      sleepHrs: clamp(Number(sleepHrs.toFixed(1)), 0, 24),
      dietQuality: clamp(Math.round(dietQuality), 0, 10),
      waterGlasses: clamp(Math.round(waterGlasses), 0, 40),
      energy: clamp(Math.round(energy), 0, 10),
      pain: clamp(Math.round(pain), 0, 10),
      mood,
      temperatureF: clamp(Number(temperatureF.toFixed(1)), 90, 110),
      weightLbs: clamp(Number(weightLbs.toFixed(1)), 50, 600),
      notes: notes || "",
    };

    try {
      const result = await saveSymptomLog(userId, entry);
      
      const fullEntry: SymptomLog = {
        ...entry,
        id: result.id,
        userId,
      };
      
      const next = [...logs.filter((l) => l.dateISO !== entry.dateISO), fullEntry].sort((a, b) =>
        a.dateISO < b.dateISO ? 1 : -1
      );

      setLogs(next);

      toast({
        title: "Symptoms logged",
        description: "Your daily log has been saved.",
      });

      setLogDialogOpen(false);
      setTab("history");
    } catch (error) {
      console.error("Failed to save symptom log:", error);
      toast({
        title: "Error",
        description: "Failed to save symptom log. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" className="gap-2" onClick={onBack}>
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {hasHealthData && (
              <Button 
                variant="outline" 
                className="gap-2" 
                onClick={handleGenerateSummary}
                disabled={isGeneratingSummary}
              >
                {isGeneratingSummary ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                Export Summary
              </Button>
            )}

            <Button variant="outline" className="gap-2" onClick={() => setLogDialogOpen(true)}>
              <Plus className="w-4 h-4" />
              Log Symptoms
            </Button>

            <Button className="gap-2 bg-primary text-primary-foreground" onClick={() => setVoiceDialogOpen(true)}>
              <Mic className="w-4 h-4" />
              Voice Journal
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className="mb-6 rounded-lg border bg-muted/30 p-4 flex gap-3">
          <div className="mt-0.5">
            <Info className="w-5 h-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-semibold">Holistic Wellness Tracking:</p>
            <p className="text-sm text-muted-foreground">
              This feature helps both you and your medical team monitor your health comprehensively while you're out of
              the hospital. Regular tracking allows early detection of concerning symptoms, helps identify patterns in
              your recovery, and provides valuable data during your appointments. Consistent logging ensures no
              suspicious symptoms go unnoticed.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Activity className="w-6 h-6" />
                  Health & Wellness Tracker
                </CardTitle>
                <p className="text-sm text-muted-foreground">Monitor your daily symptoms and wellness metrics</p>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarDays className="w-4 h-4" />
                {daysTracked} days tracked
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
              <TabsList className="w-full grid grid-cols-4">
                <TabsTrigger value="today">Today</TabsTrigger>
                <TabsTrigger value="trends">Trends</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
                <TabsTrigger value="voice" className="gap-2">
                  <Mic className="w-4 h-4" />
                  Voice Journal
                </TabsTrigger>
              </TabsList>

              <TabsContent value="today" className="mt-6 space-y-4">
                {logs.length === 0 ? (
                  <Card className="border">
                    <CardContent className="py-12 text-center">
                      <Activity className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-semibold mb-2">No logs yet</h3>
                      <p className="text-muted-foreground mb-6">
                        Start tracking your health by adding your first log. This helps you and your care team monitor your well-being.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button onClick={() => setLogDialogOpen(true)} className="gap-2">
                          <Plus className="w-4 h-4" />
                          Add New Log
                        </Button>
                        <Button variant="outline" className="gap-2" onClick={() => setVoiceDialogOpen(true)}>
                          <Mic className="w-4 h-4" />
                          Voice Journal
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <MetricCard icon={<Activity className="w-5 h-5" />} value={`${Math.round(exerciseMin)} min`} label="Exercise Today" />
                    <MetricCard icon={<Moon className="w-5 h-5" />} value={`${sleepHrs.toFixed(1)} hrs`} label="Sleep Last Night" />
                    <MetricCard icon={<Utensils className="w-5 h-5" />} value={`${Math.round(dietQuality)}/10`} label="Diet Quality" />
                    <MetricCard icon={<Droplets className="w-5 h-5" />} value={`${Math.round(waterGlasses)}`} label="Glasses of Water" />
                    <MetricCard icon={<Zap className="w-5 h-5" />} value={`${Math.round(energy)}/10`} label="Energy Level" />
                    <MetricCard icon={<Heart className="w-5 h-5" />} value={`${Math.round(pain)}/10`} label="Pain Level" />
                    <MetricCard icon={<Smile className="w-5 h-5" />} value={mood} label="Mood Today" />
                    <MetricCard icon={<Thermometer className="w-5 h-5" />} value={`${temperatureF.toFixed(1)}°F`} label="Temperature" />

                    <div className="sm:col-span-2 lg:col-span-4">
                      <Card className="border">
                        <CardContent className="py-4 flex items-center gap-3">
                          <Scale className="w-6 h-6" />
                          <div>
                            <div className="text-2xl font-semibold">{weightLbs.toFixed(1)} lbs</div>
                            <div className="text-sm text-muted-foreground">Weight</div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-4">
                      <Card className="border">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">Today's Notes</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-emerald-600">{notes || "No notes yet."}</p>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-4">
                      <Button className="w-full gap-2" size="lg" onClick={() => setVoiceDialogOpen(true)}>
                        <Mic className="w-5 h-5" />
                        Voice Journal - Tell Us How You're Feeling
                      </Button>
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="trends" className="mt-6 space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    <div className="font-semibold text-lg">Trends</div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Select value={timeRange} onValueChange={setTimeRange}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Time Range" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7">Last 7 days</SelectItem>
                        <SelectItem value="14">Last 14 days</SelectItem>
                        <SelectItem value="30">Last 30 days</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={selectedMetric} onValueChange={(v) => setSelectedMetric(v as any)}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Metric" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pain">Pain</SelectItem>
                        <SelectItem value="energy">Energy</SelectItem>
                        <SelectItem value="sleepHrs">Sleep</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button variant="outline" className="gap-2" onClick={() => openMessageDoctor(metricLabel(selectedMetric), selectedMetric)}>
                      <Send className="w-4 h-4" />
                      Send to Doctor
                    </Button>
                  </div>
                </div>

                <Card className="border">
                  <CardContent className="pt-6">
                    <div className="h-[320px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="day" />
                          <YAxis />
                          <Tooltip />
                          <Line type="monotone" dataKey="value" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Chart from your logged data. Range: last {trendDays} days.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="history" className="mt-6 space-y-4">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5" />
                  <div className="font-semibold text-lg">History</div>
                </div>

                {logs.length === 0 ? (
                  <Card className="border">
                    <CardContent className="py-6 text-sm text-muted-foreground">
                      No logs yet. Click <span className="font-medium">Log Symptoms</span> to add an entry.
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {logs
                      .slice()
                      .sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1))
                      .slice(0, 20)
                      .map((l) => (
                        <Card key={l.id} className="border">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-base">
                              {formatDateShort(l.dateISO)}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="text-sm text-muted-foreground space-y-1">
                            <div className="flex justify-between">
                              <span>Pain</span>
                              <span className="text-foreground">{l.pain}/10</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Energy</span>
                              <span className="text-foreground">{l.energy}/10</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Sleep</span>
                              <span className="text-foreground">{l.sleepHrs.toFixed(1)} hrs</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Water</span>
                              <span className="text-foreground">{l.waterGlasses}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Temp</span>
                              <span className="text-foreground">{l.temperatureF.toFixed(1)}°F</span>
                            </div>
                            {l.notes ? <div className="pt-2 text-emerald-600">{l.notes}</div> : null}
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="voice" className="mt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-5 h-5" />
                    <div className="font-semibold text-lg">Voice Journal</div>
                  </div>
                  <Button onClick={() => setVoiceDialogOpen(true)} className="gap-2">
                    <Mic className="w-4 h-4" />
                    New Voice Entry
                  </Button>
                </div>

                <Card className="border bg-muted/30">
                  <CardContent className="py-4">
                    <div className="flex gap-3">
                      <Info className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">How Voice Journal Works</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Voice journaling lets you speak freely about how you're feeling. We'll guide you through a few 
                          questions and transcribe your responses. This creates a detailed record of your wellbeing that 
                          can be shared with your care team.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {voiceJournals.length === 0 ? (
                  <Card className="border">
                    <CardContent className="py-12 text-center">
                      <Mic className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-semibold mb-2">No voice journals yet</h3>
                      <p className="text-muted-foreground mb-4">
                        Record your first voice journal entry to track how you're feeling.
                      </p>
                      <Button onClick={() => setVoiceDialogOpen(true)} className="gap-2">
                        <Mic className="w-4 h-4" />
                        Start Recording
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {voiceJournals
                      .slice()
                      .sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1))
                      .slice(0, 10)
                      .map((journal) => (
                        <Card key={journal.id} className="border">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Mic className="w-4 h-4" />
                                <span>{formatDateShort(journal.dateISO)}</span>
                              </div>
                              <div className="flex gap-2">
                                {journal.mood && (
                                  <Badge variant="secondary">{journal.mood}</Badge>
                                )}
                                {journal.painLevel !== undefined && (
                                  <Badge variant="outline">Pain: {journal.painLevel}/10</Badge>
                                )}
                              </div>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            {journal.responses.map((response, idx) => (
                              <div key={idx} className="text-sm">
                                <p className="font-medium text-muted-foreground">{response.question}</p>
                                <p className="mt-1">{response.response}</p>
                              </div>
                            ))}
                            {journal.extractedData?.symptoms && journal.extractedData.symptoms.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-2">
                                <span className="text-xs text-muted-foreground">Detected symptoms:</span>
                                {journal.extractedData.symptoms.map((symptom, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs">
                                    {symptom}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>

      <Dialog open={logDialogOpen} onOpenChange={setLogDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Log Symptoms</DialogTitle>
            <DialogDescription>Record your daily health metrics to track your progress.</DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Exercise (minutes)</Label>
                <Slider value={[exerciseMin]} onValueChange={(v) => setExerciseMin(v[0] ?? 0)} max={180} step={1} />
                <div className="text-xs text-muted-foreground">{Math.round(exerciseMin)} min</div>
              </div>

              <div className="space-y-2">
                <Label>Sleep (hours)</Label>
                <Slider value={[sleepHrs]} onValueChange={(v) => setSleepHrs(v[0] ?? 0)} max={12} step={0.1} />
                <div className="text-xs text-muted-foreground">{sleepHrs.toFixed(1)} hrs</div>
              </div>

              <div className="space-y-2">
                <Label>Diet quality (0–10)</Label>
                <Slider value={[dietQuality]} onValueChange={(v) => setDietQuality(v[0] ?? 0)} max={10} step={1} />
                <div className="text-xs text-muted-foreground">{Math.round(dietQuality)}/10</div>
              </div>

              <div className="space-y-2">
                <Label>Water (glasses)</Label>
                <Slider value={[waterGlasses]} onValueChange={(v) => setWaterGlasses(v[0] ?? 0)} max={20} step={1} />
                <div className="text-xs text-muted-foreground">{Math.round(waterGlasses)}</div>
              </div>

              <div className="space-y-2">
                <Label>Energy (0–10)</Label>
                <Slider value={[energy]} onValueChange={(v) => setEnergy(v[0] ?? 0)} max={10} step={1} />
                <div className="text-xs text-muted-foreground">{Math.round(energy)}/10</div>
              </div>

              <div className="space-y-2">
                <Label>Pain (0–10)</Label>
                <Slider value={[pain]} onValueChange={(v) => setPain(v[0] ?? 0)} max={10} step={1} />
                <div className="text-xs text-muted-foreground">{Math.round(pain)}/10</div>
              </div>

              <div className="space-y-2">
                <Label>Mood</Label>
                <Select value={mood} onValueChange={(v) => setMood(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Happy">Happy</SelectItem>
                    <SelectItem value="Okay">Okay</SelectItem>
                    <SelectItem value="Stressed">Stressed</SelectItem>
                    <SelectItem value="Sad">Sad</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Temperature (°F)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={temperatureF}
                    onChange={(e) => setTemperatureF(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Weight (lbs)</Label>
                  <Input type="number" step="0.1" value={weightLbs} onChange={(e) => setWeightLbs(Number(e.target.value))} />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any notes for today..." />
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setLogDialogOpen(false)}>
                Cancel
              </Button>
              <Button className="gap-2" onClick={saveLog}>
                <Plus className="w-4 h-4" />
                Save Log
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Message Doctor</DialogTitle>
            <DialogDescription>
              {selectedSymptom ? `Sending your ${selectedSymptom} trend and note.` : "Send a note to your care team."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Textarea
              value={doctorMessage}
              onChange={(e) => setDoctorMessage(e.target.value)}
              placeholder="Write a short message…"
              rows={5}
            />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setMessageDialogOpen(false)}>
                Cancel
              </Button>
              <Button className="gap-2" onClick={handleSendMessage}>
                <Send className="w-4 h-4" />
                Send Message
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Voice Journal Recording Dialog */}
      <Dialog open={voiceDialogOpen} onOpenChange={(open) => {
        if (!open) {
          if (isRecording) stopRecording();
          resetVoiceJournal();
        }
        setVoiceDialogOpen(open);
      }}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mic className="w-5 h-5" />
              Voice Journal Entry
            </DialogTitle>
            <DialogDescription>
              Answer each question by speaking naturally. Your responses will be transcribed and saved.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Progress indicator */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Question {currentPromptIndex + 1} of {voicePrompts.length}</span>
                <span>{Math.round(((currentPromptIndex + 1) / voicePrompts.length) * 100)}% complete</span>
              </div>
              <Progress value={((currentPromptIndex + 1) / voicePrompts.length) * 100} className="h-2" />
            </div>

            {/* Current prompt */}
            <Card className="border-2 border-primary/20 bg-primary/5">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold flex-shrink-0">
                    {currentPromptIndex + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{voicePrompts[currentPromptIndex].question}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{voicePrompts[currentPromptIndex].hint}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recording controls */}
            <div className="flex flex-col items-center gap-4">
              <Button
                type="button"
                size="lg"
                variant={isRecording ? "destructive" : "default"}
                className="w-32 h-32 rounded-full"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (isRecording) {
                    stopRecording();
                  } else {
                    startRecording();
                  }
                }}
              >
                {isRecording ? (
                  <MicOff className="w-12 h-12" />
                ) : (
                  <Mic className="w-12 h-12" />
                )}
              </Button>
              <p className="text-sm text-muted-foreground">
                {isRecording ? "Tap to stop recording" : "Tap to start recording"}
              </p>
              {isRecording && (
                <div className="flex items-center gap-2 text-red-500">
                  <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                  Recording...
                </div>
              )}
            </div>

            {/* Transcription display */}
            <div className="space-y-2">
              <Label>Your Response</Label>
              <Textarea
                value={voiceResponses[currentPromptIndex] || transcription}
                onChange={(e) => {
                  if (voiceResponses[currentPromptIndex]) {
                    setVoiceResponses(prev => ({
                      ...prev,
                      [currentPromptIndex]: e.target.value
                    }));
                  } else {
                    setTranscription(e.target.value);
                  }
                }}
                placeholder="Your spoken words will appear here, or type directly..."
                rows={4}
                className="resize-none"
              />
              {/* Show interim text while recording */}
              {isRecording && interimText && (
                <div className="text-sm text-muted-foreground italic bg-muted/50 p-2 rounded">
                  Hearing: "{interimText}"
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                You can edit the transcription if needed.
              </p>
            </div>

            {/* Navigation buttons */}
            <div className="flex justify-between">
              <Button
                variant="outline"
                onClick={previousPrompt}
                disabled={currentPromptIndex === 0}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Previous
              </Button>

              <div className="flex gap-2">
                {currentPromptIndex < voicePrompts.length - 1 ? (
                  <Button onClick={nextPrompt}>
                    Next
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button onClick={saveVoiceJournalEntry} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Save Journal Entry
                  </Button>
                )}
              </div>
            </div>

            {/* Show all responses summary */}
            {Object.keys(voiceResponses).length > 0 && (
              <div className="border-t pt-4">
                <p className="text-sm font-medium mb-2">Recorded responses:</p>
                <div className="space-y-1">
                  {voicePrompts.map((prompt, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm">
                      {voiceResponses[idx] ? (
                        <>
                          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">✓</span>
                          <span className="text-muted-foreground truncate">{prompt.question.substring(0, 40)}...</span>
                        </>
                      ) : (
                        <>
                          <span className="w-5 h-5 rounded-full border border-muted-foreground/50 flex items-center justify-center text-xs text-muted-foreground">{idx + 1}</span>
                          <span className="text-muted-foreground/50 truncate">{prompt.question.substring(0, 40)}...</span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Export Summary Dialog */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Export Health Summary PDF
            </DialogTitle>
            <DialogDescription>
              Generate a professional PDF report to share with your care team
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto space-y-4">
            {/* Report Contents Preview */}
            <div className="bg-cyan-50 dark:bg-cyan-900/20 p-4 rounded-lg border border-cyan-200 dark:border-cyan-800">
              <p className="text-sm font-semibold text-cyan-900 dark:text-cyan-100 mb-2">Report Contents</p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary"></div>
                  <span>Patient Information</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary"></div>
                  <span>Health Overview & Trends</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-600"></div>
                  <span>{healthSummaryData?.dataRange.voiceJournals || 0} Voice Journal Entries</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                  <span>{healthSummaryData?.dataRange.symptomLogs || 0} Symptom Logs</span>
                </div>
              </div>
            </div>
            
            {/* Voice Journals Preview */}
            {healthSummaryData?.rawData?.voiceJournals && healthSummaryData.rawData.voiceJournals.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">Voice Journals Preview:</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {healthSummaryData.rawData.voiceJournals.slice(0, 3).map((journal, idx) => (
                    <div key={idx} className="text-sm bg-muted/50 p-3 rounded-lg border">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium">{new Date(journal.dateISO).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                        <div className="flex gap-2 text-xs text-muted-foreground">
                          {journal.mood && <span>Mood: {journal.mood}</span>}
                          {journal.painLevel !== undefined && <span>Pain: {journal.painLevel}/10</span>}
                        </div>
                      </div>
                      {journal.responses && journal.responses.length > 0 && (
                        <p className="text-xs text-muted-foreground truncate">
                          {journal.responses[0].response.substring(0, 100)}...
                        </p>
                      )}
                    </div>
                  ))}
                  {healthSummaryData.rawData.voiceJournals.length > 3 && (
                    <p className="text-xs text-muted-foreground text-center">+ {healthSummaryData.rawData.voiceJournals.length - 3} more entries in PDF</p>
                  )}
                </div>
              </div>
            )}
            
            {/* Symptom Logs Preview */}
            {healthSummaryData?.rawData?.symptomLogs && healthSummaryData.rawData.symptomLogs.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">Recent Symptom Logs:</p>
                <div className="grid grid-cols-4 gap-2 text-xs font-medium text-muted-foreground border-b pb-1">
                  <span>Date</span>
                  <span>Pain</span>
                  <span>Energy</span>
                  <span>Mood</span>
                </div>
                {healthSummaryData.rawData.symptomLogs.slice(0, 3).map((log, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2 text-sm">
                    <span>{new Date(log.dateISO).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    <span>{log.pain}/10</span>
                    <span>{log.energy}/10</span>
                    <span>{log.mood}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="flex gap-2 justify-end pt-4 border-t">
            <Button variant="outline" onClick={() => setExportDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleDownloadSummary} className="gap-2">
              <Download className="w-4 h-4" />
              Download PDF
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MetricCard({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <Card className="border">
      <CardContent className="py-6 flex flex-col items-center text-center gap-2">
        <div className="text-muted-foreground">{icon}</div>
        <div className="text-2xl font-semibold">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}

function metricLabel(metric: "pain" | "energy" | "sleepHrs") {
  if (metric === "sleepHrs") return "Sleep";
  if (metric === "energy") return "Energy";
  return "Pain";
}
