import React, { useState, useEffect } from "react";
import { DoctorMatch } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { 
  ArrowLeft, 
  Star, 
  MapPin, 
  Phone, 
  Mail, 
  Award, 
  GraduationCap,
  Briefcase,
  Users,
  FileText,
  ThumbsUp,
  Clock,
  AlertCircle,
  Edit
} from "lucide-react";
import { selectDoctor, saveCustomDoctorContact, getCustomDoctorContact, deleteCustomDoctorContact } from "../lib/api";

interface DoctorDetailProps {
  doctor: DoctorMatch;
  onBack: () => void;
  onSelect: (doctor: DoctorMatch) => void;
  userId?: string;
  selectedDoctorId?: string;
}

export function DoctorDetail({ doctor, onBack, onSelect, userId, selectedDoctorId }: DoctorDetailProps) {
  const [showContactDialog, setShowContactDialog] = useState(false);
  const [customContact, setCustomContact] = useState({
    phone: "",
    email: "",
    address: "",
  });
  const [savedCustomContact, setSavedCustomContact] = useState<{phone?: string; email?: string; address?: string} | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const isThisDoctorSelected = selectedDoctorId === doctor.id;

  const missingPhone = !doctor.contactPhone && !savedCustomContact?.phone;
  const missingEmail = !doctor.contactEmail && !savedCustomContact?.email;
  const missingAddress = !doctor.address && !savedCustomContact?.address;
  const hasMissingContactInfo = missingPhone || missingEmail || missingAddress;

  const effectivePhone = savedCustomContact?.phone || doctor.contactPhone;
  const effectiveEmail = savedCustomContact?.email || doctor.contactEmail;
  const effectiveAddress = savedCustomContact?.address || (doctor.address ? `${doctor.address}, ${doctor.city || ''} ${doctor.state || ''} ${doctor.zipCode}`.trim() : '');

  useEffect(() => {
    const loadCustomContact = async () => {
      if (userId) {
        try {
          const existing = await getCustomDoctorContact(userId, doctor.id);
          if (existing) {
            setSavedCustomContact(existing);
            setCustomContact({
              phone: existing.phone || "",
              email: existing.email || "",
              address: existing.address || "",
            });
          } else {
            setCustomContact({
              phone: doctor.contactPhone || "",
              email: doctor.contactEmail || "",
              address: doctor.address ? `${doctor.address}, ${doctor.city || ''} ${doctor.state || ''} ${doctor.zipCode}`.trim() : "",
            });
          }
        } catch (error) {
          console.error("Failed to load custom contact:", error);
          setCustomContact({
            phone: doctor.contactPhone || "",
            email: doctor.contactEmail || "",
            address: doctor.address ? `${doctor.address}, ${doctor.city || ''} ${doctor.state || ''} ${doctor.zipCode}`.trim() : "",
          });
        }
      }
      setIsLoading(false);
    };
    loadCustomContact();
  }, [userId, doctor.id]);

  useEffect(() => {
    if (!isLoading && hasMissingContactInfo && userId && selectedDoctorId === doctor.id) {
      setShowContactDialog(true);
    }
  }, [isLoading, hasMissingContactInfo, userId, selectedDoctorId, doctor.id]);

  const formatPhoneNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 3) {
      return digits.length > 0 ? `(${digits}` : '';
    } else if (digits.length <= 6) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    } else {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    }
  };

  const handleSelectDoctor = async () => {
    if (userId) {
      try {
        setIsSaving(true);
        await selectDoctor(userId, doctor.id);
        onSelect(doctor);
      } catch (error) {
        console.error("Failed to select doctor:", error);
        onSelect(doctor);
      } finally {
        setIsSaving(false);
      }
    } else {
      onSelect(doctor);
    }
  };

  const handleSaveCustomContact = async () => {
    if (userId) {
      try {
        setIsSaving(true);
        await saveCustomDoctorContact(userId, doctor.id, customContact);
        setSavedCustomContact(customContact);
        setShowContactDialog(false);
      } catch (error) {
        console.error("Failed to save contact:", error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleResetToDefault = async () => {
    if (userId) {
      try {
        setIsSaving(true);
        await deleteCustomDoctorContact(userId, doctor.id);
        setSavedCustomContact(null);
        setCustomContact({
          phone: doctor.contactPhone || "",
          email: doctor.contactEmail || "",
          address: doctor.address ? `${doctor.address}, ${doctor.city || ''} ${doctor.state || ''} ${doctor.zipCode}`.trim() : "",
        });
        setShowContactDialog(false);
      } catch (error) {
        console.error("Failed to reset contact:", error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const education = [
    { degree: "MD", institution: doctor.education || "Medical School", year: "2005" },
    { degree: "Residency in Oncology", institution: "Johns Hopkins Hospital", year: "2008-2011" },
    { degree: "Fellowship in Medical Oncology", institution: "MD Anderson Cancer Center", year: "2011-2013" },
  ];

  const experience = [
    { 
      position: "Chief of Oncology", 
      institution: doctor.hospital, 
      period: "2018-Present",
      description: "Lead oncology department, oversee clinical trials, mentoring residents"
    },
    { 
      position: "Senior Oncologist", 
      institution: "City Medical Center", 
      period: "2013-2018",
      description: "Specialized in solid tumor treatment and immunotherapy"
    },
  ];

  const certifications = [
    "Board Certified in Medical Oncology",
    "Board Certified in Internal Medicine",
    "Advanced Cardiac Life Support (ACLS)",
    "Palliative Care Certification"
  ];

  const publications = [
    "Novel Immunotherapy Approaches in Advanced Cancer Treatment (2023)",
    "Long-term Outcomes of Combination Therapy in Stage III Cancer (2022)",
    "Patient-Centered Care in Oncology: A Comprehensive Review (2021)"
  ];

  const reviews = [
    {
      patient: "Sarah M.",
      rating: 5,
      date: "2 weeks ago",
      comment: "Dr. " + doctor.name.split(' ')[1] + " took the time to explain everything thoroughly. Very compassionate and knowledgeable. I felt heard and supported throughout my treatment."
    },
    {
      patient: "John D.",
      rating: 5,
      date: "1 month ago",
      comment: "Excellent doctor with great bedside manner. Always available to answer questions and made me feel confident about my treatment plan."
    },
    {
      patient: "Maria L.",
      rating: 4,
      date: "2 months ago",
      comment: "Very professional and experienced. Wait times can be long but it's worth it for the quality of care."
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          View Other Doctors
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <CardTitle className="text-3xl">{doctor.name}</CardTitle>
                <Badge variant="default" className="text-base px-3 py-1">
                  {doctor.matchScore}% Match
                </Badge>
                {doctor.inNetwork && (
                  <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                    In Network
                  </Badge>
                )}
              </div>
              <p className="text-lg text-muted-foreground mb-3">{doctor.specialty}</p>
              <div className="flex items-center gap-1 text-amber-600 mb-4">
                <Star className="w-5 h-5 fill-current" />
                <span className="text-lg">{doctor.rating}</span>
                <span className="text-muted-foreground ml-2">({doctor.patientCount}+ patients)</span>
              </div>
              {doctor.distanceMiles !== undefined && (
                <p className="text-sm text-muted-foreground mb-2">
                  Approximately {doctor.distanceMiles} miles away
                </p>
              )}
            </div>
            {isThisDoctorSelected ? (
              <Button size="lg" variant="secondary" disabled className="opacity-60">
                Doctor Selected
              </Button>
            ) : (
              <Button size="lg" onClick={handleSelectDoctor} disabled={isSaving}>
                {isSaving ? "Saving..." : "Select This Doctor"}
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Contact Information
                {userId && (
                  <Button variant="ghost" size="sm" onClick={() => setShowContactDialog(true)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {savedCustomContact && (
                <Badge variant="secondary" className="mb-2 bg-cyan-100 text-cyan-700">
                  Custom contact saved
                </Badge>
              )}
              {/* Address Section */}
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <p>{doctor.hospital}</p>
                  {effectiveAddress ? (
                    <p className="text-sm text-muted-foreground">{effectiveAddress}</p>
                  ) : (
                    <p className="text-sm text-amber-600">(Address not available)</p>
                  )}
                </div>
              </div>
              <Separator />
              {/* Phone Section */}
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-muted-foreground" />
                {effectivePhone ? (
                  <p>{effectivePhone}</p>
                ) : (
                  <p className="text-sm text-amber-600">(Phone not available)</p>
                )}
              </div>
              <Separator />
              {/* Email Section */}
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-muted-foreground" />
                {effectiveEmail ? (
                  <p className="text-sm break-all">{effectiveEmail}</p>
                ) : (
                  <p className="text-sm text-amber-600">(Email not available)</p>
                )}
              </div>
              {/* Warning banner if any info is missing */}
              {hasMissingContactInfo && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                    <div>
                      <p className="text-sm text-amber-800 font-medium">Some contact information is missing</p>
                      <p className="text-sm text-amber-700 mt-1">
                        You can add your own contact information for this doctor that will be saved to your profile only.
                      </p>
                      {userId && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="mt-3"
                          onClick={() => setShowContactDialog(true)}
                        >
                          Add Contact Info
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}
              <Separator />
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-sm">Mon-Fri: 8am-5pm</p>
                  <p className="text-sm text-muted-foreground">Sat: By appointment</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Certifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {certifications.map((cert, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <ThumbsUp className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <span>{cert}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {doctor.financialAid && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span>💰</span>
                  Financial Aid Available
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {doctor.financialAid.acceptsPaymentPlans && (
                  <div className="flex items-center gap-2">
                    <ThumbsUp className="w-4 h-4 text-emerald-600" />
                    <span>Payment Plans Available</span>
                  </div>
                )}
                {doctor.financialAid.slidingScaleFees && (
                  <div className="flex items-center gap-2">
                    <ThumbsUp className="w-4 h-4 text-emerald-600" />
                    <span>Sliding Scale Fees</span>
                  </div>
                )}
                {doctor.financialAid.charityCareProgramAvailable && (
                  <div className="flex items-center gap-2">
                    <ThumbsUp className="w-4 h-4 text-emerald-600" />
                    <span>Charity Care Program</span>
                  </div>
                )}
                {doctor.financialAid.financialCounselorAvailable && (
                  <div className="flex items-center gap-2">
                    <ThumbsUp className="w-4 h-4 text-emerald-600" />
                    <span>Financial Counselor Available</span>
                  </div>
                )}
                <div className="pt-2">
                  <Badge variant="outline">
                    Est. Copay: {doctor.financialAid.estimatedCopay}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          {doctor.doctorStyles && doctor.doctorStyles.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Doctor's Style & Approach
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {doctor.doctorStyles.map((style) => (
                    <Badge key={style} variant="secondary" className="text-sm">
                      {style.charAt(0).toUpperCase() + style.slice(1)}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {doctor.matchReasons && doctor.matchReasons.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ThumbsUp className="w-5 h-5" />
                  Why This Doctor Matches You
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {doctor.matchReasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <Star className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0 fill-current" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {doctor.awards && doctor.awards.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5" />
                  Awards & Recognition
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {doctor.awards.map((award, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <Award className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                      <span>{award}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5" />
                Education
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {education.map((edu, idx) => (
                <div key={idx}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p>{edu.degree}</p>
                      <p className="text-sm text-muted-foreground">{edu.institution}</p>
                    </div>
                    <Badge variant="outline">{edu.year}</Badge>
                  </div>
                  {idx < education.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="w-5 h-5" />
                Professional Experience
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {experience.map((exp, idx) => (
                <div key={idx}>
                  <div className="mb-2">
                    <div className="flex items-start justify-between mb-1">
                      <p>{exp.position}</p>
                      <Badge variant="outline">{exp.period}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">{exp.institution}</p>
                    <p className="text-sm">{exp.description}</p>
                  </div>
                  {idx < experience.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Specialties & Areas of Focus
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {(doctor.cancerSpecialties || []).map((spec) => (
                  <Badge key={spec} variant="secondary" className="text-sm capitalize">
                    {spec}
                  </Badge>
                ))}
              </div>
              {doctor.clinicalTrials > 0 && (
                <div className="mt-4 p-3 bg-cyan-50 border border-cyan-200 rounded-lg">
                  <p className="text-sm text-cyan-900">
                    <strong>Clinical Trials:</strong> Actively involved in {doctor.clinicalTrials} clinical trials
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Recent Publications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {publications.map((pub, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm">
                    <span className="text-muted-foreground mt-0.5">•</span>
                    <span>{pub}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="w-5 h-5" />
                Patient Reviews
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {reviews.map((review, idx) => (
                <div key={idx}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <p>{review.patient}</p>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 text-amber-600 fill-current" />
                        ))}
                      </div>
                    </div>
                    <span className="text-sm text-muted-foreground">{review.date}</span>
                  </div>
                  <p className="text-sm">{review.comment}</p>
                  {idx < reviews.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="sticky bottom-4 shadow-lg">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                {doctor.matchScore}% match with your profile
              </p>
              <p>{doctor.name} - {doctor.specialty}</p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={onBack}>
                View Other Doctors
              </Button>
              {isThisDoctorSelected ? (
                <Button size="lg" variant="secondary" disabled className="opacity-60">
                  Doctor Selected
                </Button>
              ) : (
                <Button size="lg" onClick={handleSelectDoctor} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Select This Doctor"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showContactDialog} onOpenChange={setShowContactDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{savedCustomContact ? "Edit" : "Add"} Contact Information</DialogTitle>
            <DialogDescription>
              Add your own contact information for {doctor.name}. This will be saved to your profile only and won't affect other users.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="(555) 123-4567"
                value={customContact.phone}
                onChange={(e) => setCustomContact({ ...customContact, phone: formatPhoneNumber(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="doctor@hospital.org"
                value={customContact.email}
                onChange={(e) => setCustomContact({ ...customContact, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Office Address</Label>
              <Input
                id="address"
                placeholder="123 Medical Center Dr, City, ST 12345"
                value={customContact.address}
                onChange={(e) => setCustomContact({ ...customContact, address: e.target.value })}
              />
            </div>
            <div className="flex gap-3 justify-between">
              <div>
                {savedCustomContact && (
                  <Button variant="destructive" onClick={handleResetToDefault} disabled={isSaving}>
                    Reset to Default
                  </Button>
                )}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowContactDialog(false)}>
                  {savedCustomContact ? "Cancel" : "Skip for Now"}
                </Button>
                <Button onClick={handleSaveCustomContact} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Contact Info"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
