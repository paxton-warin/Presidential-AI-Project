import { useState, useEffect } from "react";
import { PatientData } from "./PatientForm";
import { DoctorMatch, getSymptomLogs, SymptomLog, getVoiceJournals, VoiceJournal, generateHealthSummary, HealthSummary } from "../lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Users, DollarSign, ArrowRight, Star, MapPin, Phone, Heart, TrendingUp, Mic, FileText, Download, Loader2 } from "lucide-react";
import { Separator } from "./ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { toast } from "../hooks/use-toast";
import jsPDF from "jspdf";

interface DashboardProps {
  patientData: PatientData | null;
  topMatch: DoctorMatch | null;
  hasSelectedDoctor?: boolean;
  onFindDoctors: () => void;
  onDoctorClick?: (doctor: DoctorMatch) => void;
  onSymptomTrackerClick?: () => void;
  onSupportGroupsClick?: () => void;
  onFinancialAidClick?: () => void;
  onUpdateProfile?: () => void;
  userId: string;
}

export function Dashboard({ 
  patientData, 
  topMatch, 
  hasSelectedDoctor,
  onFindDoctors, 
  onDoctorClick, 
  onSymptomTrackerClick,
  onSupportGroupsClick,
  onFinancialAidClick,
  onUpdateProfile,
  userId
}: DashboardProps) {
  const [symptomLogs, setSymptomLogs] = useState<SymptomLog[]>([]);
  const [voiceJournals, setVoiceJournals] = useState<VoiceJournal[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [healthSummaryData, setHealthSummaryData] = useState<HealthSummary | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!userId) return;
      
      try {
        const [logs, journals] = await Promise.all([
          getSymptomLogs(userId),
          getVoiceJournals(userId)
        ]);
        setSymptomLogs(logs);
        setVoiceJournals(journals);
      } catch (error) {
        console.error("Failed to load dashboard data:", error);
      } finally {
        setIsLoadingData(false);
      }
    };

    loadData();
  }, [userId]);

  const hasHealthData = symptomLogs.length > 0 || voiceJournals.length > 0;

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

  const latestLog = symptomLogs.length > 0 
    ? symptomLogs.sort((a, b) => b.dateISO.localeCompare(a.dateISO))[0]
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1>Welcome back{patientData ? `, ${patientData.name.split(' ')[0]}` : ''}!</h1>
        <p className="text-muted-foreground">
          Here's an overview of your cancer care journey
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{hasSelectedDoctor ? "Your Selected Doctor" : "Your Best Doctor Match"}</CardTitle>
            <CardDescription>
              {topMatch ? (hasSelectedDoctor ? "Your chosen oncologist" : "Based on your profile") : "Find the right oncologist for your journey"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {topMatch ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3>{topMatch.name}</h3>
                      <Badge variant="default">{hasSelectedDoctor ? "Selected" : "Best Match"}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">{topMatch.specialty}</p>
                    <div className="flex items-center gap-1 text-amber-600 text-sm">
                      <Star className="w-4 h-4 fill-current" />
                      <span>{topMatch.rating} rating</span>
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-600 text-white mb-1">
                      <span>{topMatch.matchScore}%</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Match</p>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span>{topMatch.hospital}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{topMatch.contactPhone || "Contact Available"}</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button className="flex-1" onClick={() => onDoctorClick && onDoctorClick(topMatch)}>
                    {hasSelectedDoctor ? "View Details" : "Select This Doctor"}
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={onFindDoctors}>
                    View All Matches
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">
                  You haven't matched with any doctors yet
                </p>
                <Button onClick={onFindDoctors}>
                  Find Your Matches
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your Profile</CardTitle>
          </CardHeader>
          <CardContent>
            {patientData ? (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Diagnosis</p>
                  <p>{getCancerTypeName(patientData.cancerType, patientData.customCancerType)}</p>
                </div>
                <Separator />
                <div>
                  <p className="text-muted-foreground">Stage</p>
                  <p>{patientData.stage === "unknown" ? "Unknown" : patientData.stage === "na" ? "N/A" : `Stage ${patientData.stage}`}</p>
                </div>
                <Separator />
                <div>
                  <p className="text-muted-foreground">Insurance</p>
                  <p>{formatInsurance(patientData.insurance)}</p>
                </div>
                <Separator />
                <div>
                  <p className="text-muted-foreground">Location</p>
                  {patientData.address && (
                    <p className="text-xs text-muted-foreground">{patientData.address}</p>
                  )}
                  <p>
                    {patientData.city && patientData.state && patientData.zipCode 
                      ? `${patientData.city}, ${patientData.state} ${patientData.zipCode}`
                      : patientData.location || patientData.zipCode || "Not set"}
                  </p>
                </div>
                <Button variant="outline" className="w-full mt-4" onClick={onUpdateProfile}>
                  Update Profile
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No profile data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-primary" />
              <CardTitle>Community Support Groups</CardTitle>
            </div>
            <CardDescription>Connect with others on similar journeys</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={onSupportGroupsClick}>
              <div className="flex items-center justify-between mb-1">
                <p>{patientData ? getCancerTypeName(patientData.cancerType, patientData.customCancerType) : "Cancer"} Warriors</p>
                <Badge variant="secondary">Find Groups</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Weekly video meetings, peer support</p>
            </div>
            <div className="p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={onSupportGroupsClick}>
              <div className="flex items-center justify-between mb-1">
                <p>Caregiver Support Network</p>
                <Badge variant="secondary">Explore</Badge>
              </div>
              <p className="text-sm text-muted-foreground">For family members and caregivers</p>
            </div>
            <Button variant="outline" className="w-full" onClick={onSupportGroupsClick}>
              Browse All Groups
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-primary" />
              <CardTitle>Financial Aid Opportunities</CardTitle>
            </div>
            <CardDescription>Resources to help with treatment costs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={onFinancialAidClick}>
              <div className="flex items-center justify-between mb-1">
                <p>Patient Assistance Program</p>
                <Badge className="bg-emerald-600">Explore Options</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Help with medication costs</p>
            </div>
            <div className="p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={onFinancialAidClick}>
              <div className="flex items-center justify-between mb-1">
                <p>Travel Grant Program</p>
                <Badge className="bg-emerald-600">Learn More</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Assistance for travel to treatment</p>
            </div>
            <Button variant="outline" className="w-full" onClick={onFinancialAidClick}>
              View All Resources
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-primary" />
              <div>
                <CardTitle>Health & Wellness</CardTitle>
                <CardDescription>Track your symptoms and well-being</CardDescription>
              </div>
            </div>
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
          </div>
        </CardHeader>
        <CardContent>
          {latestLog ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 border rounded-lg text-center">
                  <Heart className="w-6 h-6 mx-auto mb-2 text-red-500" />
                  <p className="text-2xl">{latestLog.mood}</p>
                  <p className="text-xs text-muted-foreground">Today's Mood</p>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <p className="text-2xl">{latestLog.sleepHrs.toFixed(1)}hrs</p>
                  <p className="text-xs text-muted-foreground">Last Night's Sleep</p>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <p className="text-2xl">{latestLog.pain}/10</p>
                  <p className="text-xs text-muted-foreground">Pain Level</p>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <p className="text-2xl">{latestLog.energy * 10}%</p>
                  <p className="text-xs text-muted-foreground">Energy Level</p>
                </div>
              </div>
              <Button className="w-full gap-2" variant="default" onClick={onSymptomTrackerClick}>
                <Mic className="w-4 h-4" />
                Voice Journal - Tell Us How You're Feeling
              </Button>
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-muted-foreground mb-4">Start tracking your health journey</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={onSymptomTrackerClick}>
                  Add New Log
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Button variant="outline" className="gap-2" onClick={onSymptomTrackerClick}>
                  <Mic className="w-4 h-4" />
                  Voice Journal
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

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

function getCancerTypeName(type: string, customType?: string): string {
  if (type === "other" && customType) {
    return customType;
  }
  const names: Record<string, string> = {
    unknown: "Awaiting Diagnosis",
    breast: "Breast Cancer",
    lung: "Lung Cancer",
    prostate: "Prostate Cancer",
    colorectal: "Colorectal Cancer",
    melanoma: "Melanoma",
    leukemia: "Leukemia",
    lymphoma: "Lymphoma",
    pancreatic: "Pancreatic Cancer",
    bladder: "Bladder Cancer",
    other: "Cancer",
  };
  return names[type] || type;
}

function formatInsurance(insurance: string): string {
  const names: Record<string, string> = {
    "blue-cross": "Blue Cross Blue Shield",
    "united": "UnitedHealthcare",
    "aetna": "Aetna",
    "cigna": "Cigna",
    "humana": "Humana",
    "medicare": "Medicare",
    "medicaid": "Medicaid",
    "other": "Other",
  };
  return names[insurance] || insurance;
}
