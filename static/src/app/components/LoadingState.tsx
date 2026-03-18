import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Progress } from "./ui/progress";
import { Search, Database, Users } from "lucide-react";
import { useEffect, useState } from "react";

export function LoadingState() {
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    { label: "Searching medical databases", icon: Database },
    { label: "Analyzing doctor specialties", icon: Search },
    { label: "Calculating match scores", icon: Users },
  ];

  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + 2;
      });
    }, 30);

    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= steps.length - 1) return prev;
        return prev + 1;
      });
    }, 1000);

    return () => {
      clearInterval(progressInterval);
      clearInterval(stepInterval);
    };
  }, []);

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Finding Your Matches</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <Progress value={progress} className="h-2" />
        
        <div className="space-y-4">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentStep;
            const isComplete = index < currentStep;

            return (
              <div
                key={index}
                className={`flex items-center gap-3 transition-opacity ${
                  isActive ? "opacity-100" : isComplete ? "opacity-50" : "opacity-30"
                }`}
              >
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : isComplete
                      ? "bg-emerald-600 text-white"
                      : "bg-muted"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className={isActive ? "" : ""}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        <p className="text-sm text-muted-foreground text-center">
          This may take a few moments as we search our database...
        </p>
      </CardContent>
    </Card>
  );
}
