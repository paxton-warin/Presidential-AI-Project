import { useState, useMemo } from "react";
import { DoctorMatch } from "../lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Separator } from "./ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Building2, MapPin, GraduationCap, Star, Users, FlaskConical, DollarSign, Filter, AlertCircle } from "lucide-react";

interface DoctorResultsProps {
  doctors: DoctorMatch[];
  onReset: () => void;
  onDoctorClick?: (doctor: DoctorMatch) => void;
  onDoctorSelect?: (doctor: DoctorMatch) => void;
  onSkip?: () => void;
  showActions?: boolean;
}

type DistanceFilter = "all" | "10" | "25" | "50" | "100";
type NetworkFilter = "all" | "in-network" | "out-of-network";

export function DoctorResults({ doctors, onReset, onDoctorClick, onDoctorSelect, onSkip, showActions = false }: DoctorResultsProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [distanceFilter, setDistanceFilter] = useState<DistanceFilter>("all");
  const [networkFilter, setNetworkFilter] = useState<NetworkFilter>("all");

  const filteredDoctors = useMemo(() => {
    let filtered = [...doctors];
    
    // Apply distance filter
    if (distanceFilter !== "all") {
      const maxDistance = parseInt(distanceFilter, 10);
      filtered = filtered.filter(d => (d.distanceMiles ?? 0) <= maxDistance);
    }
    
    // Apply network filter
    if (networkFilter === "in-network") {
      filtered = filtered.filter(d => d.inNetwork);
    } else if (networkFilter === "out-of-network") {
      filtered = filtered.filter(d => !d.inNetwork);
    }
    
    filtered.sort((a, b) => {
      const distA = a.distanceMiles ?? Infinity;
      const distB = b.distanceMiles ?? Infinity;
      
      const bracketA = Math.floor(distA / 10);
      const bracketB = Math.floor(distB / 10);
      
      if (bracketA !== bracketB) {
        return distA - distB;
      }
      return b.matchScore - a.matchScore;
    });
    
    return filtered;
  }, [doctors, distanceFilter, networkFilter]);

  const getMatchColor = (score: number) => {
    if (score >= 80) return "bg-emerald-600";
    if (score >= 60) return "bg-primary";
    if (score >= 40) return "bg-yellow-500";
    return "bg-gray-500";
  };

  const getMatchLabel = (score: number) => {
    if (score >= 80) return "Excellent Match";
    if (score >= 60) return "Good Match";
    if (score >= 40) return "Moderate Match";
    return "Possible Match";
  };

  const getTopInsurers = (doctor: DoctorMatch): string[] => {
    if (!doctor.insurance?.plans) return [];
    return Object.keys(doctor.insurance.plans).slice(0, 4);
  };

  const distanceFilterOptions = [
    { value: "all", label: "All distances" },
    { value: "10", label: "Within 10 miles" },
    { value: "25", label: "Within 25 miles" },
    { value: "50", label: "Within 50 miles" },
    { value: "100", label: "Within 100 miles" },
  ];

  const networkFilterOptions = [
    { value: "all", label: "All networks" },
    { value: "in-network", label: "In-Network" },
    { value: "out-of-network", label: "Out-of-Network" },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2>Matching Doctors</h2>
          <p className="text-muted-foreground">
            Found {filteredDoctors.length} oncologists 
            {distanceFilter !== "all" && ` within ${distanceFilter} miles`}
            {networkFilter !== "all" && ` (${networkFilter.replace("-", " ")})`}
            {filteredDoctors.length !== doctors.length && ` • ${doctors.length} total`}
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={distanceFilter} onValueChange={(v: DistanceFilter) => setDistanceFilter(v)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {distanceFilterOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Select value={networkFilter} onValueChange={(v: NetworkFilter) => setNetworkFilter(v)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {networkFilterOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {filteredDoctors.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MapPin className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No doctors found with current filters</h3>
            <p className="text-muted-foreground mb-4">
              Try expanding your filters to see more options.
            </p>
            <div className="flex gap-3 justify-center">
              {distanceFilter !== "all" && (
                <Button variant="outline" onClick={() => setDistanceFilter("all")}>
                  Show All Distances
                </Button>
              )}
              {networkFilter !== "all" && (
                <Button variant="outline" onClick={() => setNetworkFilter("all")}>
                  Show All Networks
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredDoctors.map((doctor, index) => (
            <Card 
              key={doctor.id} 
              className={`overflow-hidden ${onDoctorClick ? 'cursor-pointer hover:shadow-lg transition-shadow' : ''}`}
              onClick={() => onDoctorClick && onDoctorClick(doctor)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <CardTitle className="text-xl">{doctor.name}</CardTitle>
                      {index === 0 && doctor.matchScore >= 70 && (
                        <Badge variant="default">Best Match</Badge>
                      )}
                      {doctor.inNetwork && (
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">In Network</Badge>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <CardDescription>{doctor.specialty}</CardDescription>
                      <span className="flex items-center gap-1 text-amber-600 text-sm">
                        <Star className="w-4 h-4 fill-current" />
                        <span>{doctor.rating} rating</span>
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full ${getMatchColor(doctor.matchScore)} text-white`}>
                      <span>{doctor.matchScore}%</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {getMatchLabel(doctor.matchScore)}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <Progress value={doctor.matchScore} className="h-2" />
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span>{doctor.hospital}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span>
                      {doctor.location || `Zip: ${doctor.zipCode}`}
                      {doctor.distanceMiles !== null && doctor.distanceMiles !== undefined ? (
                        <Badge variant="outline" className="ml-2">
                          ~{doctor.distanceMiles} mi away
                        </Badge>
                      ) : doctor.geocodeError ? (
                        <Badge variant="outline" className="ml-2 bg-amber-50 text-amber-700 border-amber-200">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          Distance unavailable
                        </Badge>
                      ) : null}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <GraduationCap className="w-4 h-4 text-muted-foreground" />
                    <span>{doctor.education}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span>{doctor.yearsExperience} years experience</span>
                  </div>
                </div>

                {doctor.matchReasons && doctor.matchReasons.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-sm mb-2">Why this doctor matches:</p>
                      <div className="flex flex-wrap gap-2">
                        {doctor.matchReasons.map((reason, idx) => (
                          <Badge key={idx} variant="secondary">
                            {reason}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedId(expandedId === doctor.id ? null : doctor.id);
                  }}
                >
                  {expandedId === doctor.id ? "Show Less" : "Show More Details"}
                </Button>

                {expandedId === doctor.id && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm mb-2">Cancer Specialties:</p>
                        <div className="flex flex-wrap gap-2">
                          {doctor.cancerSpecialties?.map((specialty, idx) => (
                            <Badge key={idx} variant="outline">
                              {specialty.charAt(0).toUpperCase() + specialty.slice(1)}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {getTopInsurers(doctor).length > 0 && (
                        <div>
                          <p className="text-sm mb-2">Accepted Insurance:</p>
                          <div className="flex flex-wrap gap-2">
                            {getTopInsurers(doctor).map((insurer, idx) => (
                              <Badge key={idx} variant="outline">
                                {insurer}
                              </Badge>
                            ))}
                            {Object.keys(doctor.insurance?.plans || {}).length > 4 && (
                              <Badge variant="outline">+{Object.keys(doctor.insurance.plans).length - 4} more</Badge>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <FlaskConical className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">
                          Active in {doctor.clinicalTrials} clinical trial{doctor.clinicalTrials !== 1 ? 's' : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">
                          Treated over {doctor.patientCount?.toLocaleString()} patients
                        </span>
                      </div>

                      {doctor.financialAid && (
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">
                            Financial aid available • Est. copay: {doctor.financialAid.estimatedCopay}
                          </span>
                        </div>
                      )}

                      <Button 
                        className="w-full"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDoctorClick && onDoctorClick(doctor);
                        }}
                      >
                        View Full Profile
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showActions && onDoctorSelect && onSkip && (
        <Card className="sticky bottom-4 shadow-lg">
          <CardContent className="py-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                Ready to choose your oncologist?
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={onSkip}>
                  Skip for Now
                </Button>
                <Button variant="outline" onClick={onReset}>
                  Find More Doctors
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
