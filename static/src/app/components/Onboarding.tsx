// eslint-disable-next-line

import { useState } from "react";
import { PatientForm, PatientData } from "./PatientForm";
import { LoadingState } from "./LoadingState";
import { DoctorDetail } from "./DoctorDetail";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { CircleCheck, ArrowRight } from "lucide-react";
import { Badge } from "./ui/badge";
import { getDoctorMatches, DoctorMatch } from "../lib/api";

interface OnboardingProps {
  onComplete: (patientData: PatientData, matches: DoctorMatch[], selectedDoctor?: DoctorMatch) => void;
  userId: string;
}

export function Onboarding({ onComplete, userId }: OnboardingProps) {
  const [step, setStep] = useState<"welcome" | "form" | "loading" | "results" | "detail">("welcome");
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [matches, setMatches] = useState<DoctorMatch[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorMatch | null>(null);

  const handleFormSubmit = async (data: PatientData) => {
    setPatientData(data);
    setStep("loading");

    try {
      const zipCode = data.location?.match(/\d{5}/)?.[0] || "22031";
      
      const doctorMatches = await getDoctorMatches({
        ...data,
        zipCode,
      });
      setMatches(doctorMatches);
      setStep("results");
    } catch (error) {
      console.error("Failed to get doctor matches:", error);
      setMatches([]);
      setStep("results");
    }
  };

  const handleComplete = () => {
    if (patientData) {
      onComplete(patientData, matches);
    }
  };

  if (step === "welcome") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50 flex items-center justify-center p-4">
        <Card className="max-w-2xl w-full">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl mb-4">Welcome to Oncura Match</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-center text-muted-foreground">
              Let's get you started by finding the best oncologists for your unique journey. 
              We'll ask you a few questions to match you with specialists who can provide 
              the care you need.
            </p>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <CircleCheck className="w-5 h-5 text-emerald-600 mt-1" />
                <div>
                  <p>Find specialized oncologists</p>
                  <p className="text-sm text-muted-foreground">
                    Match with doctors who specialize in your cancer type
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CircleCheck className="w-5 h-5 text-emerald-600 mt-1" />
                <div>
                  <p>Insurance compatibility</p>
                  <p className="text-sm text-muted-foreground">
                    See doctors who accept your insurance
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CircleCheck className="w-5 h-5 text-emerald-600 mt-1" />
                <div>
                  <p>Access support resources</p>
                  <p className="text-sm text-muted-foreground">
                    Connect with support groups and financial aid opportunities
                  </p>
                </div>
              </div>
            </div>

            <Button className="w-full" size="lg" onClick={() => setStep("form")}>
              Get Started
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              This platform is not meant for collecting PII or securing sensitive data. 
              This is a prototype for demonstration purposes.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === "form") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50 py-12 px-4">
        <div className="container mx-auto max-w-2xl">
          <div className="text-center mb-8">
            <h1>Tell Us About Yourself</h1>
            <p className="text-muted-foreground">
              This information helps us find the best doctors for you
            </p>
          </div>
          <PatientForm onSubmit={handleFormSubmit} />
        </div>
      </div>
    );
  }

  if (step === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50 flex items-center justify-center p-4">
        <LoadingState />
      </div>
    );
  }

  if (step === "results") {
    const topMatches = matches.slice(0, 3);

    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50 py-12 px-4">
        <div className="container mx-auto max-w-3xl">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl mb-2">Great News!</CardTitle>
              <p className="text-muted-foreground">
                We found {matches.length} oncologists that match your profile
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <p className="mb-4">Your top matches:</p>
                <div className="space-y-3">
                  {topMatches.map((match, index) => (
                    <div 
                      key={match.id} 
                      className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        setSelectedDoctor(match);
                        setStep("detail");
                      }}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p>{match.name}</p>
                          {index === 0 && <Badge>Best Match</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">{match.specialty} • {match.hospital}</p>
                      </div>
                      <div className="text-center ml-4">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-600 text-white text-sm">
                          {match.matchScore}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm">
                  ✨ Your dashboard is ready! You'll have access to:
                </p>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1 ml-4">
                  <li>• All your doctor matches</li>
                  <li>• Appointment scheduling</li>
                  <li>• Support group connections</li>
                  <li>• Financial aid resources</li>
                </ul>
              </div>

              <Button className="w-full" size="lg" onClick={handleComplete}>
                Go to Dashboard
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (step === "detail" && selectedDoctor) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50 py-12 px-4">
        <div className="container mx-auto max-w-6xl">
          <DoctorDetail
            doctor={selectedDoctor}
            onBack={() => setStep("results")}
            onSelect={() => {
              if (patientData) {
                onComplete(patientData, matches, selectedDoctor);
              }
            }}
            userId={userId}
          />
        </div>
      </div>
    );
  }

  return null;
}
