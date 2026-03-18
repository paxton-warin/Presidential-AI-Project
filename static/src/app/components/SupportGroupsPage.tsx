import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";
import { Checkbox } from "./ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Users, Star, MapPin, Globe, ExternalLink, ArrowRight, Check, Filter } from "lucide-react";
import { Separator } from "./ui/separator";
import {
  SupportGroupMatch,
  SupportGroupProfile,
  getSupportGroupMatches,
  saveSupportGroupProfile,
  selectSupportGroup,
  getUser,
} from "../lib/api";

interface SupportGroupsPageProps {
  userId: string;
  userProfile: {
    cancerType: string;
    age: string;
    zipCode: string;
  };
  directToUpdate?: boolean;
}

type DistanceFilter = "all" | "10" | "25" | "50" | "100";

export function SupportGroupsPage({ userId, userProfile, directToUpdate }: SupportGroupsPageProps) {
  const [hasCompletedIntake, setHasCompletedIntake] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [groups, setGroups] = useState<SupportGroupMatch[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [distanceFilter, setDistanceFilter] = useState<DistanceFilter>("all");
  
  const [profile, setProfile] = useState<SupportGroupProfile>({
    emotionalSupport: 3,
    practicalAdvice: 3,
    peerConnection: 3,
    professionalModeration: 3,
    prefersOnline: false,
    needsCaregiverSupport: false,
    zipCode: userProfile.zipCode,
    cancerType: userProfile.cancerType,
    age: userProfile.age,
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const user = await getUser(userId);
        if (user.supportGroupProfile && !directToUpdate) {
          setProfile({
            ...user.supportGroupProfile,
            zipCode: userProfile.zipCode,
            cancerType: userProfile.cancerType,
            age: userProfile.age,
          });
          setHasCompletedIntake(true);
          
          const matches = await getSupportGroupMatches({
            ...user.supportGroupProfile,
            zipCode: userProfile.zipCode,
            cancerType: userProfile.cancerType,
            age: userProfile.age,
          });
          setGroups(matches);
        }
        if (user.selectedSupportGroupId) {
          setSelectedGroupId(user.selectedSupportGroupId);
        }
      } catch (error) {
        console.error("Failed to load support group data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [userId, userProfile, directToUpdate]);

  const handleIntakeSubmit = async () => {
    setIsLoading(true);
    try {
      const profileToSave = {
        ...profile,
        zipCode: userProfile.zipCode,
      };
      
      await saveSupportGroupProfile(userId, profileToSave);
      
      const matches = await getSupportGroupMatches({
        ...profileToSave,
        cancerType: userProfile.cancerType,
        age: userProfile.age,
      });
      setGroups(matches);
      setHasCompletedIntake(true);
    } catch (error) {
      console.error("Failed to save profile:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectGroup = async (groupId: string) => {
    try {
      await selectSupportGroup(userId, groupId);
      setSelectedGroupId(groupId);
    } catch (error) {
      console.error("Failed to select group:", error);
    }
  };

  const filteredGroups = useMemo(() => {
    if (distanceFilter === "all") return groups;
    
    const maxDistance = parseInt(distanceFilter, 10);
    return groups.filter(g => (g.distanceMiles ?? 0) <= maxDistance);
  }, [groups, distanceFilter]);

  const distanceFilterOptions = [
    { value: "all", label: "All distances" },
    { value: "10", label: "Within 10 miles" },
    { value: "25", label: "Within 25 miles" },
    { value: "50", label: "Within 50 miles" },
    { value: "100", label: "Within 100 miles" },
  ];

  if (isLoading) {
    return (
      <div className="max-w-4xl">
        <h1 className="mb-4">Support Groups</h1>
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
          <Users className="w-12 h-12 mx-auto mb-4 text-primary" />
          <h1 className="mb-2">Find Your Support Community</h1>
          <p className="text-muted-foreground">
            Tell us about your preferences to find the best support groups for you
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Support Group Preferences</CardTitle>
            <CardDescription>
              Rate the importance of each factor (1 = not important, 5 = very important)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label>Emotional Support</Label>
                  <span className="text-sm font-medium">{profile.emotionalSupport}/5</span>
                </div>
                <Slider
                  value={[profile.emotionalSupport]}
                  onValueChange={([v]) => setProfile({ ...profile, emotionalSupport: v })}
                  min={1}
                  max={5}
                  step={1}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label>Practical Advice</Label>
                  <span className="text-sm font-medium">{profile.practicalAdvice}/5</span>
                </div>
                <Slider
                  value={[profile.practicalAdvice]}
                  onValueChange={([v]) => setProfile({ ...profile, practicalAdvice: v })}
                  min={1}
                  max={5}
                  step={1}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label>Peer Connection</Label>
                  <span className="text-sm font-medium">{profile.peerConnection}/5</span>
                </div>
                <Slider
                  value={[profile.peerConnection]}
                  onValueChange={([v]) => setProfile({ ...profile, peerConnection: v })}
                  min={1}
                  max={5}
                  step={1}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label>Professional Moderation</Label>
                  <span className="text-sm font-medium">{profile.professionalModeration}/5</span>
                </div>
                <Slider
                  value={[profile.professionalModeration]}
                  onValueChange={([v]) => setProfile({ ...profile, professionalModeration: v })}
                  min={1}
                  max={5}
                  step={1}
                />
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg text-sm">
                <p className="text-cyan-900">
                  <strong>Your Location:</strong> We'll use your profile location ({userProfile.zipCode || "Not set"}) to find support groups near you.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="prefersOnline"
                  checked={profile.prefersOnline}
                  onCheckedChange={(checked) => setProfile({ ...profile, prefersOnline: !!checked })}
                />
                <Label htmlFor="prefersOnline">I prefer online/virtual support groups</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="needsCaregiverSupport"
                  checked={profile.needsCaregiverSupport}
                  onCheckedChange={(checked) => setProfile({ ...profile, needsCaregiverSupport: !!checked })}
                />
                <Label htmlFor="needsCaregiverSupport">I'm looking for caregiver/family support</Label>
              </div>
            </div>

            <Button className="w-full" onClick={handleIntakeSubmit}>
              Find Support Groups
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="mb-2">Support Groups</h1>
          <p className="text-muted-foreground">
            {filteredGroups.length} groups matched to your preferences
            {distanceFilter !== "all" && ` within ${distanceFilter} miles`}
          </p>
        </div>
        <div className="flex gap-3">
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
          <Button variant="outline" onClick={() => setHasCompletedIntake(false)}>
            Update Preferences
          </Button>
        </div>
      </div>

      {filteredGroups.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MapPin className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No support groups found in this range</h3>
            <p className="text-muted-foreground mb-4">
              Try expanding your distance filter or check "prefers online" for virtual options.
            </p>
            <Button variant="outline" onClick={() => setDistanceFilter("all")}>
              Show All Distances
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredGroups.map((group, index) => (
            <Card key={group.id} className={selectedGroupId === group.id ? "border-primary" : ""}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h3 className="text-lg font-semibold">{group.name}</h3>
                      {index === 0 && <Badge>Best Match</Badge>}
                      {selectedGroupId === group.id && (
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                          <Check className="w-3 h-3 mr-1" /> Your Group
                        </Badge>
                      )}
                    </div>
                    
                    <p className="text-sm text-muted-foreground mb-3">{group.description}</p>

                    <div className="flex flex-wrap gap-2 mb-3">
                      {group.focusAreas.map((area) => (
                        <Badge key={area} variant="outline">{area}</Badge>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-amber-500" />
                        <span>{group.rating} ({group.reviewCount} reviews)</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span>{group.memberCount} members</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        <span>
                          {group.location}
                          {group.distanceMiles !== null && group.distanceMiles !== undefined ? (
                            <Badge variant="outline" className="ml-1 text-xs">
                              ~{group.distanceMiles} mi
                            </Badge>
                          ) : group.geocodeError ? (
                            <Badge variant="outline" className="ml-1 text-xs bg-amber-50 text-amber-700 border-amber-200">
                              Distance unavailable
                            </Badge>
                          ) : null}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Globe className="w-4 h-4 text-muted-foreground" />
                        <span>{group.meetingType} • {group.meetingFrequency}</span>
                      </div>
                    </div>

                    {group.matchReasons.length > 0 && (
                      <div className="mt-3 pt-3 border-t">
                        <p className="text-xs text-muted-foreground">
                          Match reasons: {group.matchReasons.join(" • ")}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-600 text-white font-semibold mb-2">
                      {group.matchScore}%
                    </div>
                    <p className="text-xs text-muted-foreground">Match</p>
                  </div>
                </div>

                <div className="flex gap-3 mt-4 pt-4 border-t">
                  <Button
                    variant={selectedGroupId === group.id ? "secondary" : "default"}
                    onClick={() => handleSelectGroup(group.id)}
                    disabled={selectedGroupId === group.id}
                  >
                    {selectedGroupId === group.id ? "Selected" : "Join This Group"}
                  </Button>
                  <Button variant="outline" asChild>
                    <a href={group.website} target="_blank" rel="noopener noreferrer">
                      Visit Website
                      <ExternalLink className="w-4 h-4 ml-2" />
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
