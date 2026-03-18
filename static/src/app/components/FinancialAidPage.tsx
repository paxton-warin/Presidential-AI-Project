import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { DollarSign, ArrowRight, Check, AlertCircle, Star } from "lucide-react";
import { Separator } from "./ui/separator";
import {
  DoctorMatch,
  FinancialAidProfile,
  FinancialAidOption,
  saveFinancialAidProfile,
  selectFinancialAidOption,
  getUser,
  getDoctor,
} from "../lib/api";

interface FinancialAidPageProps {
  userId: string;
  selectedDoctorId?: string;
  doctors: DoctorMatch[];
  onDoctorClick: (doctor: DoctorMatch) => void;
  onNavigateToFindDoctors?: () => void;
  directToUpdate?: boolean;
}

export function FinancialAidPage({ 
  userId, 
  selectedDoctorId, 
  doctors, 
  onDoctorClick,
  onNavigateToFindDoctors,
  directToUpdate 
}: FinancialAidPageProps) {
  const [hasCompletedIntake, setHasCompletedIntake] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedOption, setSelectedOption] = useState<FinancialAidOption | null>(null);

  const [profile, setProfile] = useState<FinancialAidProfile>({
    annualIncome: "",
    householdSize: 1,
    employmentStatus: "",
    hasOtherInsurance: false,
    needsTravelAssistance: false,
    needsMedicationAssistance: false,
    needsHousingAssistance: false,
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const user = await getUser(userId);
        if (user.financialAidProfile && !directToUpdate) {
          setProfile(user.financialAidProfile);
          setHasCompletedIntake(true);
        }
        if (user.selectedFinancialAidOption) {
          setSelectedOption(user.selectedFinancialAidOption);
        }

        const doctorId = selectedDoctorId || user.selectedDoctorId;
        if (doctorId) {
          const doctor = await getDoctor(doctorId);
          setSelectedDoctor(doctor);
        }
      } catch (error) {
        console.error("Failed to load financial aid data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [userId, selectedDoctorId, directToUpdate]);

  const handleIntakeSubmit = async () => {
    setIsLoading(true);
    try {
      await saveFinancialAidProfile(userId, profile);
      setHasCompletedIntake(true);
    } catch (error) {
      console.error("Failed to save profile:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = async (option: FinancialAidOption) => {
    try {
      await selectFinancialAidOption(userId, option);
      setSelectedOption(option);
    } catch (error) {
      console.error("Failed to select option:", error);
    }
  };

  const generateOptions = (): FinancialAidOption[] => {
    if (!selectedDoctor?.financialAid) return [];

    const options: FinancialAidOption[] = [];
    const fa = selectedDoctor.financialAid;

    if (fa.acceptsPaymentPlans) {
      options.push({
        type: "payment_plan",
        name: "Payment Plan",
        description: "Spread your treatment costs over monthly payments with no interest.",
        doctorId: selectedDoctor.id,
      });
    }

    if (fa.slidingScaleFees) {
      options.push({
        type: "sliding_scale",
        name: "Sliding Scale Fees",
        description: "Reduced fees based on your income level and household size.",
        doctorId: selectedDoctor.id,
      });
    }

    if (fa.charityCareProgramAvailable) {
      options.push({
        type: "charity_care",
        name: "Charity Care Program",
        description: "Free or reduced-cost care for qualifying patients.",
        doctorId: selectedDoctor.id,
      });
    }

    fa.patientAssistancePrograms?.forEach((program: string) => {
      options.push({
        type: "assistance_program",
        name: program,
        description: `Assistance through ${program} to help cover treatment costs.`,
        doctorId: selectedDoctor.id,
      });
    });

    if (profile.needsTravelAssistance) {
      options.push({
        type: "travel_grant",
        name: "Travel Assistance Grant",
        description: "Help with transportation and lodging for treatment appointments.",
        doctorId: selectedDoctor.id,
      });
    }

    if (profile.needsMedicationAssistance) {
      options.push({
        type: "medication_assistance",
        name: "Medication Assistance Program",
        description: "Reduced or free medications through manufacturer programs.",
        doctorId: selectedDoctor.id,
      });
    }

    return options;
  };

  const getAlternativeDoctors = () => {
    if (!selectedDoctor) return [];
    
    return doctors
      .filter(d => d.id !== selectedDoctor.id)
      .filter(d => {
        const fa = d.financialAid;
        if (!fa) return false;
        
        let score = 0;
        if (fa.slidingScaleFees) score += 3;
        if (fa.charityCareProgramAvailable) score += 3;
        if (fa.acceptsPaymentPlans) score += 2;
        if (fa.patientAssistancePrograms?.length > 0) score += fa.patientAssistancePrograms.length;
        
        return score >= 5;
      })
      .slice(0, 3);
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl">
        <h1 className="mb-4">Financial Aid</h1>
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!hasCompletedIntake) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <DollarSign className="w-12 h-12 mx-auto mb-4 text-primary" />
          <h1 className="mb-2">Financial Aid Assessment</h1>
          <p className="text-muted-foreground">
            Tell us about your financial situation to find assistance options
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Financial Information</CardTitle>
            <CardDescription>
              This information helps us identify financial aid programs you may qualify for
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="annualIncome">Approximate Annual Household Income</Label>
                <Select
                  value={profile.annualIncome}
                  onValueChange={(v) => setProfile({ ...profile, annualIncome: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select income range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="under-25k">Under $25,000</SelectItem>
                    <SelectItem value="25k-50k">$25,000 - $50,000</SelectItem>
                    <SelectItem value="50k-75k">$50,000 - $75,000</SelectItem>
                    <SelectItem value="75k-100k">$75,000 - $100,000</SelectItem>
                    <SelectItem value="100k-150k">$100,000 - $150,000</SelectItem>
                    <SelectItem value="over-150k">Over $150,000</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="householdSize">Household Size</Label>
                <Input
                  id="householdSize"
                  type="number"
                  min={1}
                  value={profile.householdSize}
                  onChange={(e) => setProfile({ ...profile, householdSize: parseInt(e.target.value) || 1 })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="employmentStatus">Employment Status</Label>
              <Select
                value={profile.employmentStatus}
                onValueChange={(v) => setProfile({ ...profile, employmentStatus: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employed-full">Employed Full-Time</SelectItem>
                  <SelectItem value="employed-part">Employed Part-Time</SelectItem>
                  <SelectItem value="self-employed">Self-Employed</SelectItem>
                  <SelectItem value="unemployed">Unemployed</SelectItem>
                  <SelectItem value="disabled">Disabled</SelectItem>
                  <SelectItem value="retired">Retired</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator />

            <div className="space-y-4">
              <Label>What type of assistance do you need?</Label>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="hasOtherInsurance"
                  checked={profile.hasOtherInsurance}
                  onCheckedChange={(checked) => setProfile({ ...profile, hasOtherInsurance: !!checked })}
                />
                <Label htmlFor="hasOtherInsurance">I have secondary insurance coverage</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="needsTravelAssistance"
                  checked={profile.needsTravelAssistance}
                  onCheckedChange={(checked) => setProfile({ ...profile, needsTravelAssistance: !!checked })}
                />
                <Label htmlFor="needsTravelAssistance">I need help with travel/transportation costs</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="needsMedicationAssistance"
                  checked={profile.needsMedicationAssistance}
                  onCheckedChange={(checked) => setProfile({ ...profile, needsMedicationAssistance: !!checked })}
                />
                <Label htmlFor="needsMedicationAssistance">I need help with medication costs</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="needsHousingAssistance"
                  checked={profile.needsHousingAssistance}
                  onCheckedChange={(checked) => setProfile({ ...profile, needsHousingAssistance: !!checked })}
                />
                <Label htmlFor="needsHousingAssistance">I need temporary housing assistance</Label>
              </div>
            </div>

            <Button className="w-full" onClick={handleIntakeSubmit}>
              Find Financial Aid Options
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const options = generateOptions();
  const alternativeDoctors = getAlternativeDoctors();

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="mb-2">Financial Aid Options</h1>
          <p className="text-muted-foreground">
            Assistance programs available for your treatment
          </p>
        </div>
        <Button variant="outline" onClick={() => setHasCompletedIntake(false)}>
          Update Information
        </Button>
      </div>

      {!selectedDoctor ? (
        <Card>
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-amber-500" />
            <h3 className="text-lg font-semibold mb-2">No Doctor Selected</h3>
            <p className="text-muted-foreground mb-4">
              Please select a doctor first to see financial aid options specific to their practice.
            </p>
            <Button onClick={() => onNavigateToFindDoctors?.()}>
              Find Doctors
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                Financial Aid with {selectedDoctor.name}
              </CardTitle>
              <CardDescription>
                {selectedDoctor.hospital} • Estimated Copay: {selectedDoctor.financialAid?.estimatedCopay || "Contact for details"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {options.length > 0 ? (
                options.map((option, index) => (
                  <div
                    key={index}
                    className={`p-4 border rounded-lg ${selectedOption?.type === option.type && selectedOption?.name === option.name ? "border-primary bg-primary/5" : ""}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium">{option.name}</p>
                          {selectedOption?.type === option.type && selectedOption?.name === option.name && (
                            <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                              <Check className="w-3 h-3 mr-1" /> Selected
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{option.description}</p>
                      </div>
                      <Button
                        variant={selectedOption?.type === option.type && selectedOption?.name === option.name ? "secondary" : "outline"}
                        size="sm"
                        onClick={() => handleSelectOption(option)}
                        disabled={selectedOption?.type === option.type && selectedOption?.name === option.name}
                      >
                        {selectedOption?.type === option.type && selectedOption?.name === option.name ? "Selected" : "Select"}
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-center py-4">
                  No specific financial aid options available for this doctor. Contact their office for more information.
                </p>
              )}

              {selectedDoctor.financialAid?.financialCounselorAvailable && (
                <div className="p-4 bg-cyan-50 border border-cyan-200 rounded-lg">
                  <p className="text-sm text-cyan-900">
                    <strong>Financial Counselor Available:</strong> This practice has a dedicated financial counselor who can help you navigate payment options and assistance programs.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {alternativeDoctors.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Doctors with Better Financial Aid Options</CardTitle>
                <CardDescription>
                  These doctors may have more financial assistance available
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {alternativeDoctors.map((doctor) => (
                  <div key={doctor.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{doctor.name}</p>
                        <div className="flex items-center gap-1 text-amber-600 text-sm">
                          <Star className="w-3 h-3 fill-current" />
                          <span>{doctor.rating}</span>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">{doctor.specialty} • {doctor.hospital}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {doctor.financialAid?.slidingScaleFees && (
                          <Badge variant="outline" className="text-xs">Sliding Scale</Badge>
                        )}
                        {doctor.financialAid?.charityCareProgramAvailable && (
                          <Badge variant="outline" className="text-xs">Charity Care</Badge>
                        )}
                        {doctor.financialAid?.acceptsPaymentPlans && (
                          <Badge variant="outline" className="text-xs">Payment Plans</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-center">
                        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-emerald-600 text-white text-sm">
                          {doctor.matchScore}%
                        </div>
                      </div>
                      <Button variant="outline" onClick={() => onDoctorClick(doctor)}>
                        View
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
