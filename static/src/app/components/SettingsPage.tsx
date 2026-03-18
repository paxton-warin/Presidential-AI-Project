import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Slider } from "./ui/slider";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "./ui/input-otp";
import { Settings, Search, User, DollarSign, Users, Trash2, AlertTriangle, CheckCircle } from "lucide-react";
import { Separator } from "./ui/separator";
import { PatientData } from "./PatientForm";
import { LocationInput } from "./LocationInput";
import { User as UserType, updateUser, deleteUser, verifyCode, clearUserFromStorage } from "../lib/api";

interface SettingsPageProps {
  userId: string;
  currentUser: UserType | null;
  patientData: PatientData | null;
  onProfileUpdate: (data: PatientData) => void;
  onLogout: () => void;
  onNavigate: (page: string) => void;
}

export function SettingsPage({
  userId,
  currentUser,
  patientData,
  onProfileUpdate,
  onLogout,
  onNavigate,
}: SettingsPageProps) {
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [formData, setFormData] = useState<PatientData>(
    patientData || {
      name: "",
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
    }
  );

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteStep, setDeleteStep] = useState<"verify" | "confirm">("verify");
  const [verificationCode, setVerificationCode] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (patientData) {
      setFormData(patientData);
    }
  }, [patientData]);

  const handleSaveProfile = async (section: string) => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await updateUser(userId, {
        name: formData.name,
        age: formData.age,
        location: formData.location,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        zipCode: formData.zipCode,
        latitude: formData.latitude,
        longitude: formData.longitude,
        insurance: formData.insurance,
        cancerType: formData.cancerType,
        stage: formData.stage,
        previousTreatments: formData.previousTreatments,
        doctorStyles: formData.doctorStyles,
        ratings: formData.ratings,
      });
      
      onProfileUpdate(formData);
      setSaveSuccess(true);
      
      setTimeout(() => {
        setEditingSection(null);
        setSaveSuccess(false);
      }, 1500);
    } catch (error) {
      console.error("Failed to save profile:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleVerifyCode = async () => {
    try {
      const result = await verifyCode(verificationCode);
      if (result.success) {
        setDeleteStep("confirm");
      }
    } catch (error) {
      console.error("Verification failed:", error);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await deleteUser(userId);
      clearUserFromStorage();
      onLogout();
    } catch (error) {
      console.error("Delete failed:", error);
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <Settings className="w-8 h-8 text-primary" />
        <div>
          <h1>Settings</h1>
          <p className="text-muted-foreground">Manage your account and preferences</p>
        </div>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Search className="w-5 h-5 text-primary" />
              <div>
                <CardTitle>Find New Doctors</CardTitle>
                <CardDescription>Search for oncologists based on your updated preferences</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button onClick={() => onNavigate("find-doctors")}>
              Search for Doctors
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className={editingSection !== "doctor" ? "pb-4" : ""}>
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-primary" />
              <div className="flex-1">
                <CardTitle>Doctor Selection Profile</CardTitle>
                <CardDescription>Update your preferences for doctor matching</CardDescription>
              </div>
              {editingSection !== "doctor" && (
                <Button variant="outline" onClick={() => setEditingSection("doctor")}>
                  Edit
                </Button>
              )}
            </div>
          </CardHeader>
          {editingSection === "doctor" && (
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Age</Label>
                  <Input
                    type="number"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-base font-semibold">Location</Label>
                <LocationInput
                  address={formData.address || ""}
                  city={formData.city || ""}
                  state={formData.state || ""}
                  zipCode={formData.zipCode || ""}
                  showAddress={false}
                  onChange={(values) => {
                    setFormData({
                      ...formData,
                      address: values.address,
                      city: values.city,
                      state: values.state,
                      zipCode: values.zipCode,
                      location: values.location,
                      latitude: values.latitude,
                      longitude: values.longitude,
                    });
                  }}
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Insurance</Label>
                <Select
                  value={formData.insurance}
                  onValueChange={(v) => setFormData({ ...formData, insurance: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cancer Type</Label>
                  <Select
                    value={formData.cancerType}
                    onValueChange={(v) => setFormData({ ...formData, cancerType: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unknown">I don't know yet</SelectItem>
                      <SelectItem value="breast">Breast Cancer</SelectItem>
                      <SelectItem value="lung">Lung Cancer</SelectItem>
                      <SelectItem value="prostate">Prostate Cancer</SelectItem>
                      <SelectItem value="colorectal">Colorectal Cancer</SelectItem>
                      <SelectItem value="melanoma">Melanoma</SelectItem>
                      <SelectItem value="leukemia">Leukemia</SelectItem>
                      <SelectItem value="lymphoma">Lymphoma</SelectItem>
                      <SelectItem value="pancreatic">Pancreatic Cancer</SelectItem>
                      <SelectItem value="bladder">Bladder Cancer</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Cancer Stage</Label>
                  <Select
                    value={formData.stage}
                    onValueChange={(v) => setFormData({ ...formData, stage: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select stage" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unknown">I don't know yet</SelectItem>
                      <SelectItem value="na">N/A - Doesn't use staging</SelectItem>
                      <SelectItem value="0">Stage 0</SelectItem>
                      <SelectItem value="1">Stage I</SelectItem>
                      <SelectItem value="2">Stage II</SelectItem>
                      <SelectItem value="3">Stage III</SelectItem>
                      <SelectItem value="4">Stage IV</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="text-base font-semibold">What Matters Most to You</Label>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Wait Time</span>
                    <span>{formData.ratings.waitTime}/5</span>
                  </div>
                  <Slider
                    value={[formData.ratings.waitTime]}
                    onValueChange={([v]) => setFormData({
                      ...formData,
                      ratings: { ...formData.ratings, waitTime: v }
                    })}
                    min={1}
                    max={5}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Communication</span>
                    <span>{formData.ratings.communication}/5</span>
                  </div>
                  <Slider
                    value={[formData.ratings.communication]}
                    onValueChange={([v]) => setFormData({
                      ...formData,
                      ratings: { ...formData.ratings, communication: v }
                    })}
                    min={1}
                    max={5}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Emotional Support</span>
                    <span>{formData.ratings.emotionalSupport}/5</span>
                  </div>
                  <Slider
                    value={[formData.ratings.emotionalSupport]}
                    onValueChange={([v]) => setFormData({
                      ...formData,
                      ratings: { ...formData.ratings, emotionalSupport: v }
                    })}
                    min={1}
                    max={5}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Knowledgeable</span>
                    <span>{formData.ratings.knowledgeable}/5</span>
                  </div>
                  <Slider
                    value={[formData.ratings.knowledgeable]}
                    onValueChange={([v]) => setFormData({
                      ...formData,
                      ratings: { ...formData.ratings, knowledgeable: v }
                    })}
                    min={1}
                    max={5}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Insurance Network</span>
                    <span>{formData.ratings.insuranceNetwork}/5</span>
                  </div>
                  <Slider
                    value={[formData.ratings.insuranceNetwork]}
                    onValueChange={([v]) => setFormData({
                      ...formData,
                      ratings: { ...formData.ratings, insuranceNetwork: v }
                    })}
                    min={1}
                    max={5}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Personal Connection</span>
                    <span>{formData.ratings.personalConnection}/5</span>
                  </div>
                  <Slider
                    value={[formData.ratings.personalConnection]}
                    onValueChange={([v]) => setFormData({
                      ...formData,
                      ratings: { ...formData.ratings, personalConnection: v }
                    })}
                    min={1}
                    max={5}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Experience</span>
                    <span>{formData.ratings.experience}/5</span>
                  </div>
                  <Slider
                    value={[formData.ratings.experience]}
                    onValueChange={([v]) => setFormData({
                      ...formData,
                      ratings: { ...formData.ratings, experience: v }
                    })}
                    min={1}
                    max={5}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Location / Travel Time</span>
                    <span>{formData.ratings.location}/5</span>
                  </div>
                  <Slider
                    value={[formData.ratings.location]}
                    onValueChange={([v]) => setFormData({
                      ...formData,
                      ratings: { ...formData.ratings, location: v }
                    })}
                    min={1}
                    max={5}
                    step={1}
                  />
                </div>
              </div>

              {saveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm text-emerald-700">Profile saved successfully!</span>
                </div>
              )}

              <div className="flex gap-3">
                <Button onClick={() => handleSaveProfile("doctor")} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
                <Button variant="outline" onClick={() => setEditingSection(null)} disabled={isSaving}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-primary" />
              <div className="flex-1">
                <CardTitle>Financial Aid Profile</CardTitle>
                <CardDescription>Update your financial information for assistance programs</CardDescription>
              </div>
              <Button variant="outline" onClick={() => onNavigate("financial-update")}>
                Update
              </Button>
            </div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-primary" />
              <div className="flex-1">
                <CardTitle>Support Group Preferences</CardTitle>
                <CardDescription>Update your preferences for support group matching</CardDescription>
              </div>
              <Button variant="outline" onClick={() => onNavigate("support-update")}>
                Update
              </Button>
            </div>
          </CardHeader>
        </Card>

        <Card className="border-red-200">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <Trash2 className="w-5 h-5 text-red-500" />
              <div className="flex-1">
                <CardTitle className="text-red-600">Delete Account</CardTitle>
                <CardDescription>Permanently delete your account and all data</CardDescription>
              </div>
              <Button variant="destructive" onClick={() => setShowDeleteDialog(true)}>
                Delete Account
              </Button>
            </div>
          </CardHeader>
        </Card>
      </div>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Delete Account
            </DialogTitle>
            <DialogDescription>
              {deleteStep === "verify"
                ? "For security, please verify your identity with a code sent to your email."
                : "This action cannot be undone. All your data will be permanently deleted."}
            </DialogDescription>
          </DialogHeader>

          {deleteStep === "verify" ? (
            <div className="space-y-4">
              <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg text-sm text-cyan-900">
                <strong>Demo mode:</strong> Enter any 6-digit code to proceed
              </div>
              
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={verificationCode}
                  onChange={setVerificationCode}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={handleVerifyCode}
                  disabled={verificationCode.length !== 6}
                  className="flex-1"
                >
                  Verify
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setDeleteStep("verify");
                    setVerificationCode("");
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800">
                  <strong>Warning:</strong> This will permanently delete:
                </p>
                <ul className="text-sm text-red-700 mt-2 list-disc list-inside">
                  <li>Your profile and preferences</li>
                  <li>All symptom logs and health data</li>
                  <li>Appointment history</li>
                  <li>Financial aid selections</li>
                  <li>Support group memberships</li>
                </ul>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="destructive"
                  onClick={handleDeleteAccount}
                  disabled={isDeleting}
                  className="flex-1"
                >
                  {isDeleting ? "Deleting..." : "Yes, Delete My Account"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setDeleteStep("verify");
                    setVerificationCode("");
                  }}
                  disabled={isDeleting}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
