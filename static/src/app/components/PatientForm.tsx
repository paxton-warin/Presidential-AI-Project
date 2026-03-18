import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Checkbox } from "./ui/checkbox";
import { Slider } from "./ui/slider";
import { Alert, AlertDescription } from "./ui/alert";
import { AlertCircle, ArrowLeft, Check } from "lucide-react";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { LocationInput } from "./LocationInput";

export interface PatientData {
  name?: string;
  age: string;
  insurance: string;
  insurancePlans: string[];
  cancerType: string;
  customCancerType?: string;
  stage: string;
  location: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  latitude?: number;
  longitude?: number;
  previousTreatments: string;
  doctorStyles: string[];
  ratings: {
    waitTime: number;
    communication: number;
    emotionalSupport: number;
    knowledgeable: number;
    insuranceNetwork: number;
    personalConnection: number;
    experience: number;
    location: number;
  };
}

interface PatientFormProps {
  onSubmit: (data: PatientData) => void;
}

export function PatientForm({ onSubmit }: PatientFormProps) {
  const [formData, setFormData] = useState<PatientData>({
    age: "",
    insurance: "",
    insurancePlans: [],
    cancerType: "",
    stage: "",
    location: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    previousTreatments: "",
    doctorStyles: [],
    ratings: {
      waitTime: 3,
      communication: 3,
      emotionalSupport: 3,
      knowledgeable: 3,
      insuranceNetwork: 3,
      personalConnection: 3,
      experience: 3,
      location: 3,
    },
  });

  // Insurance providers and their available plan types
  const insuranceProviders: Record<string, string[]> = {
    "blue-cross": ["HMO", "PPO", "EPO", "POS", "Medicare"],
    "united": ["HMO", "PPO", "POS", "Medicare", "Medicaid"],
    "aetna": ["HMO", "PPO", "POS", "Medicare"],
    "cigna": ["HMO", "PPO", "Medicare"],
    "humana": ["HMO", "PPO", "Medicare"],
    "medicare": ["Medicare"],
    "medicaid": ["Medicaid"],
    "other": ["Other"],
  };

  const [showReview, setShowReview] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const validateZipCode = (zip: string): boolean => {
    if (!zip || zip.trim() === "") return false;
    const zipRegex = /^\d{5}(-\d{4})?$/;
    return zipRegex.test(zip.trim());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateZipCode(formData.zipCode)) {
      setLocationError("Please enter a valid location to find doctors near you.");
      return;
    }
    setLocationError(null);
    
    setShowReview(true);
  };

  const handleConfirmSubmit = () => {
    onSubmit(formData);
  };

  const handleBackToForm = () => {
    setShowReview(false);
  };

  const updateField = (field: keyof PatientData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleInsurancePlan = (plan: string) => {
    setFormData(prev => ({
      ...prev,
      insurancePlans: prev.insurancePlans.includes(plan)
        ? prev.insurancePlans.filter(p => p !== plan)
        : [...prev.insurancePlans, plan]
    }));
  };

  const handleInsuranceChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      insurance: value,
      insurancePlans: [], // Reset plans when provider changes
    }));
  };

  const updateRating = (key: keyof PatientData['ratings'], value: number) => {
    setFormData(prev => ({
      ...prev,
      ratings: {
        ...prev.ratings,
        [key]: value
      }
    }));
  };

  const getCancerTypeName = (type: string, customType?: string): string => {
    if (type === "other" && customType) {
      return customType;
    }
    const names: Record<string, string> = {
      "unknown": "Awaiting Diagnosis",
      "breast": "Breast Cancer",
      "lung": "Lung Cancer",
      "prostate": "Prostate Cancer",
      "colorectal": "Colorectal Cancer",
      "melanoma": "Melanoma",
      "leukemia": "Leukemia",
      "lymphoma": "Lymphoma",
      "pancreatic": "Pancreatic Cancer",
      "bladder": "Bladder Cancer",
      "other": "Other",
    };
    return names[type] || type;
  };

  const getStageName = (stage: string): string => {
    if (stage === "unknown") return "Not yet determined";
    if (stage === "na") return "N/A (not applicable)";
    return `Stage ${stage}`;
  };

  const getInsuranceName = (insurance: string): string => {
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
  };

  const getRatingLabel = (rating: number): string => {
    const labels: Record<number, string> = {
      1: "Not Important",
      2: "Slightly Important",
      3: "Moderately Important",
      4: "Very Important",
      5: "Extremely Important",
    };
    return labels[rating] || String(rating);
  };

  if (showReview) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Review Your Information</CardTitle>
          <CardDescription>
            Please review your details before we find matching doctors
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="mb-3">Basic Information</h3>
            <div className="space-y-3 text-sm">
              {formData.name && (
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Name:</span>
                  <span>{formData.name}</span>
                </div>
              )}
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Age:</span>
                <span>{formData.age}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Location:</span>
                <span>{formData.city}, {formData.state} {formData.zipCode}</span>
              </div>
              {formData.address && (
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Address:</span>
                  <span>{formData.address}</span>
                </div>
              )}
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Insurance:</span>
                <span>
                  {getInsuranceName(formData.insurance)}
                  {formData.insurancePlans.length > 0 && ` (${formData.insurancePlans.join(", ")})`}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Diagnosis:</span>
                <span>{getCancerTypeName(formData.cancerType, formData.customCancerType)}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Stage:</span>
                <span>{getStageName(formData.stage)}</span>
              </div>
              {formData.previousTreatments && (
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Previous Treatments:</span>
                  <span>{formData.previousTreatments}</span>
                </div>
              )}
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="mb-3">What Matters Most to You</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Wait time:</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{getRatingLabel(formData.ratings.waitTime)}</span>
                  <Badge variant="outline">{formData.ratings.waitTime}/5</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Communication:</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{getRatingLabel(formData.ratings.communication)}</span>
                  <Badge variant="outline">{formData.ratings.communication}/5</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Emotional support:</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{getRatingLabel(formData.ratings.emotionalSupport)}</span>
                  <Badge variant="outline">{formData.ratings.emotionalSupport}/5</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Knowledgeable:</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{getRatingLabel(formData.ratings.knowledgeable)}</span>
                  <Badge variant="outline">{formData.ratings.knowledgeable}/5</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Insurance network:</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{getRatingLabel(formData.ratings.insuranceNetwork)}</span>
                  <Badge variant="outline">{formData.ratings.insuranceNetwork}/5</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Personal connection:</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{getRatingLabel(formData.ratings.personalConnection)}</span>
                  <Badge variant="outline">{formData.ratings.personalConnection}/5</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Experience:</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{getRatingLabel(formData.ratings.experience)}</span>
                  <Badge variant="outline">{formData.ratings.experience}/5</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Location / Travel time:</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{getRatingLabel(formData.ratings.location)}</span>
                  <Badge variant="outline">{formData.ratings.location}/5</Badge>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleBackToForm} className="flex-1">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Edit
            </Button>
            <Button type="button" onClick={handleConfirmSubmit} className="flex-1">
              <Check className="w-4 h-4 mr-2" />
              Confirm & Find Doctors
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Tell Us About Yourself</CardTitle>
          <CardDescription>
            Whether you've just received a diagnosis or are exploring your options, we're here to help you find the right care. Don't worry if you don't have all the answers yet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Your name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  value={formData.age}
                  onChange={(e) => updateField("age", e.target.value)}
                  placeholder="Your age"
                  required
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <Label className="text-base font-semibold">Your Location</Label>
              <p className="text-sm text-muted-foreground -mt-2">
                We use this to find doctors near you
              </p>
              
              {locationError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{locationError}</AlertDescription>
                </Alert>
              )}
              
              <LocationInput
                address={formData.address}
                city={formData.city}
                state={formData.state}
                zipCode={formData.zipCode}
                onChange={(values) => {
                  setLocationError(null);
                  setFormData(prev => ({
                    ...prev,
                    address: values.address,
                    city: values.city,
                    state: values.state,
                    zipCode: values.zipCode,
                    location: values.location,
                    latitude: values.latitude,
                    longitude: values.longitude,
                  }));
                }}
              />
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="insurance">Insurance Provider</Label>
                <Select value={formData.insurance} onValueChange={handleInsuranceChange}>
                  <SelectTrigger id="insurance">
                    <SelectValue placeholder="Select insurance provider" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="blue-cross">Blue Cross Blue Shield</SelectItem>
                    <SelectItem value="united">UnitedHealthcare</SelectItem>
                    <SelectItem value="aetna">Aetna</SelectItem>
                    <SelectItem value="cigna">Cigna</SelectItem>
                    <SelectItem value="humana">Humana</SelectItem>
                    <SelectItem value="medicare">Medicare</SelectItem>
                    <SelectItem value="medicaid">Medicaid</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.insurance && insuranceProviders[formData.insurance] && (
                <div className="space-y-2 pl-4 border-l-2 border-primary/20">
                  <Label className="text-sm text-muted-foreground">Select your plan type(s)</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {insuranceProviders[formData.insurance].map((plan) => (
                      <div key={plan} className="flex items-center space-x-2">
                        <Checkbox
                          id={`plan-${plan}`}
                          checked={formData.insurancePlans.includes(plan)}
                          onCheckedChange={() => toggleInsurancePlan(plan)}
                        />
                        <label
                          htmlFor={`plan-${plan}`}
                          className="text-sm cursor-pointer"
                        >
                          {plan}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="cancerType">Cancer Type</Label>
              <p className="text-xs text-muted-foreground -mt-1">
                It's okay if you're still learning about your diagnosis
              </p>
              <Select value={formData.cancerType} onValueChange={(value) => {
                updateField("cancerType", value);
                if (value !== "other") {
                  setFormData(prev => ({ ...prev, customCancerType: undefined }));
                }
              }}>
                <SelectTrigger id="cancerType">
                  <SelectValue placeholder="Select cancer type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unknown">I don't know yet / Awaiting diagnosis</SelectItem>
                  <SelectItem value="breast">Breast Cancer</SelectItem>
                  <SelectItem value="lung">Lung Cancer</SelectItem>
                  <SelectItem value="prostate">Prostate Cancer</SelectItem>
                  <SelectItem value="colorectal">Colorectal Cancer</SelectItem>
                  <SelectItem value="melanoma">Melanoma</SelectItem>
                  <SelectItem value="leukemia">Leukemia</SelectItem>
                  <SelectItem value="lymphoma">Lymphoma</SelectItem>
                  <SelectItem value="pancreatic">Pancreatic Cancer</SelectItem>
                  <SelectItem value="bladder">Bladder Cancer</SelectItem>
                  <SelectItem value="other">Other (specify below)</SelectItem>
                </SelectContent>
              </Select>
              
              {formData.cancerType === "other" && (
                <Input
                  placeholder="Please specify your cancer type"
                  value={formData.customCancerType || ""}
                  onChange={(e) => setFormData(prev => ({ ...prev, customCancerType: e.target.value }))}
                  className="mt-2"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="stage">Cancer Stage</Label>
              <p className="text-xs text-muted-foreground -mt-1">
                If you haven't been told your stage yet, that's completely normal. Some cancers don't use staging.
              </p>
              <Select value={formData.stage} onValueChange={(value) => updateField("stage", value)}>
                <SelectTrigger id="stage">
                  <SelectValue placeholder="Select cancer stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unknown">I don't know yet</SelectItem>
                  <SelectItem value="na">N/A - My cancer doesn't use staging</SelectItem>
                  <SelectItem value="0">Stage 0</SelectItem>
                  <SelectItem value="1">Stage I</SelectItem>
                  <SelectItem value="2">Stage II</SelectItem>
                  <SelectItem value="3">Stage III</SelectItem>
                  <SelectItem value="4">Stage IV</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="previousTreatments">Previous Treatments (Optional)</Label>
              <Input
                id="previousTreatments"
                value={formData.previousTreatments}
                onChange={(e) => updateField("previousTreatments", e.target.value)}
                placeholder="e.g., Chemotherapy, Radiation"
              />
            </div>

            <div className="space-y-4 pt-4 border-t">
              <div>
                <Label>How important are the following factors to you?</Label>
                <p className="text-sm text-muted-foreground mt-1">Rate from 1 (not important) to 5 (very important)</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="waitTime">Wait time</Label>
                    <span className="text-sm font-medium">{formData.ratings.waitTime}</span>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-1">Time to get appointment, time on the phone</p>
                  <Slider
                    id="waitTime"
                    min={1}
                    max={5}
                    step={1}
                    value={[formData.ratings.waitTime]}
                    onValueChange={(value) => updateRating('waitTime', value[0])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Not important</span>
                    <span>Very important</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="communication">Communication</Label>
                    <span className="text-sm font-medium">{formData.ratings.communication}</span>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-1">Good listener, good explainer</p>
                  <Slider
                    id="communication"
                    min={1}
                    max={5}
                    step={1}
                    value={[formData.ratings.communication]}
                    onValueChange={(value) => updateRating('communication', value[0])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Not important</span>
                    <span>Very important</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="emotionalSupport">Emotional support</Label>
                    <span className="text-sm font-medium">{formData.ratings.emotionalSupport}</span>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-1">Caring, patient, puts you at ease</p>
                  <Slider
                    id="emotionalSupport"
                    min={1}
                    max={5}
                    step={1}
                    value={[formData.ratings.emotionalSupport]}
                    onValueChange={(value) => updateRating('emotionalSupport', value[0])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Not important</span>
                    <span>Very important</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="knowledgeable">Knowledgeable</Label>
                    <span className="text-sm font-medium">{formData.ratings.knowledgeable}</span>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-1">Medical expertise, education background</p>
                  <Slider
                    id="knowledgeable"
                    min={1}
                    max={5}
                    step={1}
                    value={[formData.ratings.knowledgeable]}
                    onValueChange={(value) => updateRating('knowledgeable', value[0])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Not important</span>
                    <span>Very important</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="insuranceNetwork">Insurance network</Label>
                    <span className="text-sm font-medium">{formData.ratings.insuranceNetwork}</span>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-1">In-network vs out-of-network preference</p>
                  <Slider
                    id="insuranceNetwork"
                    min={1}
                    max={5}
                    step={1}
                    value={[formData.ratings.insuranceNetwork]}
                    onValueChange={(value) => updateRating('insuranceNetwork', value[0])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Not important</span>
                    <span>Very important</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="personalConnection">Personal connection</Label>
                    <span className="text-sm font-medium">{formData.ratings.personalConnection}</span>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-1">Time spent with doctor, personal attention</p>
                  <Slider
                    id="personalConnection"
                    min={1}
                    max={5}
                    step={1}
                    value={[formData.ratings.personalConnection]}
                    onValueChange={(value) => updateRating('personalConnection', value[0])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Not important</span>
                    <span>Very important</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="experience">Experience</Label>
                    <span className="text-sm font-medium">{formData.ratings.experience}</span>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-1">Years practicing, patients treated</p>
                  <Slider
                    id="experience"
                    min={1}
                    max={5}
                    step={1}
                    value={[formData.ratings.experience]}
                    onValueChange={(value) => updateRating('experience', value[0])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Not important</span>
                    <span>Very important</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="location">Location / Travel time</Label>
                    <span className="text-sm font-medium">{formData.ratings.location}</span>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-1">Distance and travel time to the doctor</p>
                  <Slider
                    id="location"
                    min={1}
                    max={5}
                    step={1}
                    value={[formData.ratings.location]}
                    onValueChange={(value) => updateRating('location', value[0])}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Not important</span>
                    <span>Very important</span>
                  </div>
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full">
              Find Matching Doctors
            </Button>
          </form>
        </CardContent>
      </Card>
  );
}
