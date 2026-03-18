import { useState, useEffect } from "react";
import { PatientData } from "./components/PatientForm";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./components/Dashboard";
import { DoctorResults } from "./components/DoctorResults";
import { DoctorDetail } from "./components/DoctorDetail";
import { Onboarding } from "./components/Onboarding";
import { SignIn } from "./components/SignIn";
import { TwoFactorAuth } from "./components/TwoFactorAuth";
import { LoadingState } from "./components/LoadingState";
import { SymptomTracker } from "./components/SymptomTracker";
import { SupportGroupsPage } from "./components/SupportGroupsPage";
import { FinancialAidPage } from "./components/FinancialAidPage";
import { SettingsPage } from "./components/SettingsPage";
import {
  User,
  DoctorMatch,
  getUserFromStorage,
  saveUserToStorage,
  clearUserFromStorage,
  getDoctorMatches,
  getUser,
  completeOnboarding,
} from "./lib/api";

type AuthState = "signin" | "2fa" | "authenticated";

export default function App() {
  const [authState, setAuthState] = useState<AuthState>("signin");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [currentPage, setCurrentPage] = useState<string>("dashboard");
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [matches, setMatches] = useState<DoctorMatch[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorMatch | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [viewingDoctorDetail, setViewingDoctorDetail] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      const storedUser = getUserFromStorage();
      if (storedUser) {
        try {
          const freshUser = await getUser(storedUser.id);
          
          if (!freshUser || !freshUser.id) {
            throw new Error("User not found");
          }
          
          setCurrentUser(freshUser);
          const rememberMeStored = localStorage.getItem("cancercare_remember_me") === "true";
          saveUserToStorage(freshUser, rememberMeStored);
          
          if (freshUser.hasCompletedOnboarding) {
          setPatientData({
            name: freshUser.name || "",
            age: freshUser.age || "",
            insurance: freshUser.insurance || "",
            insurancePlans: freshUser.insurancePlans || [],
            cancerType: freshUser.cancerType || "",
            stage: freshUser.stage || "",
            location: freshUser.location || "",
            address: freshUser.address || "",
            city: freshUser.city || "",
            state: freshUser.state || "",
            zipCode: freshUser.zipCode || "",
            latitude: freshUser.latitude,
            longitude: freshUser.longitude,
            previousTreatments: freshUser.previousTreatments || "",
            doctorStyles: freshUser.doctorStyles || [],
            ratings: freshUser.ratings || {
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
            
            const doctorMatches = await getDoctorMatches({
              ...freshUser,
              zipCode: freshUser.zipCode || freshUser.location,
            });
            setMatches(doctorMatches);
          }
          
          setAuthState("authenticated");
        } catch (error) {
          console.error("Session check failed:", error);
          clearUserFromStorage();
          setAuthState("signin");
        }
      }
      setIsLoading(false);
    };

    checkSession();
  }, []);

  const [rememberMe, setRememberMe] = useState(false);

  const handleSignIn = (user: User, remember: boolean = false, skip2FA: boolean = false) => {
    setCurrentUser(user);
    setRememberMe(remember);
    saveUserToStorage(user, remember);
    
    if (skip2FA) {
      setAuthState("authenticated");
      
      if (user.hasCompletedOnboarding) {
        setPatientData({
          name: user.name || "",
          age: user.age || "",
          cancerType: user.cancerType || "",
          stage: user.stage || "",
          previousTreatments: user.previousTreatments || "",
          location: user.location || "",
          zipCode: user.zipCode || "",
          address: user.address || "",
          city: user.city || "",
          state: user.state || "",
          latitude: user.latitude,
          longitude: user.longitude,
          insurance: user.insurance || "",
          insurancePlans: user.insurancePlans || [],
          doctorStyles: user.doctorStyles || [],
          ratings: user.ratings || {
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
      }
    } else {
      setAuthState("2fa");
    }
  };

  const handleTwoFactorVerify = async () => {
    setAuthState("authenticated");
    
    if (currentUser) {
      saveUserToStorage(currentUser, rememberMe);
    }
    
    if (currentUser?.hasCompletedOnboarding) {
      setPatientData({
        name: currentUser.name || "",
        age: currentUser.age || "",
        insurance: currentUser.insurance || "",
        insurancePlans: currentUser.insurancePlans || [],
        cancerType: currentUser.cancerType || "",
        stage: currentUser.stage || "",
        location: currentUser.location || "",
        address: currentUser.address || "",
        city: currentUser.city || "",
        state: currentUser.state || "",
        zipCode: currentUser.zipCode || "",
        latitude: currentUser.latitude,
        longitude: currentUser.longitude,
        previousTreatments: currentUser.previousTreatments || "",
        doctorStyles: currentUser.doctorStyles || [],
        ratings: currentUser.ratings || {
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
      
      try {
        const doctorMatches = await getDoctorMatches({
          ...currentUser,
          zipCode: currentUser.zipCode || currentUser.location,
        });
        setMatches(doctorMatches);
      } catch (error) {
        console.error("Failed to fetch doctor matches:", error);
      }
    }
  };

  const handleBackToSignIn = () => {
    setAuthState("signin");
    setCurrentUser(null);
    clearUserFromStorage();
  };

  const handleLogout = () => {
    clearUserFromStorage();
    setCurrentUser(null);
    setPatientData(null);
    setMatches([]);
    setSelectedDoctor(null);
    setAuthState("signin");
    setCurrentPage("dashboard");
  };

  const handleOnboardingComplete = async (data: PatientData, doctorMatches: DoctorMatch[], selectedDoctorFromOnboarding?: DoctorMatch) => {
    setPatientData(data);
    setMatches(doctorMatches);
    
    if (selectedDoctorFromOnboarding) {
      setSelectedDoctor(selectedDoctorFromOnboarding);
    }
    
    if (currentUser) {
      try {
        await completeOnboarding(currentUser.id, data);
        const updatedUser = { 
          ...currentUser, 
          hasCompletedOnboarding: true,
          ...(selectedDoctorFromOnboarding ? { selectedDoctorId: selectedDoctorFromOnboarding.id } : {})
        };
        setCurrentUser(updatedUser);
        saveUserToStorage(updatedUser);
      } catch (error) {
        console.error("Failed to save onboarding data:", error);
      }
    }
    
    setCurrentPage("dashboard");
  };

  const handleFindDoctors = () => {
    setCurrentPage("find-doctors");
    setViewingDoctorDetail(false);
  };

  const handleNewSearch = async () => {
    if (patientData && currentUser) {
      setIsSearching(true);
      setViewingDoctorDetail(false);
      try {
        const doctorMatches = await getDoctorMatches({
          ...currentUser,
          ...patientData,
          zipCode: currentUser.zipCode || patientData.location,
        });
        setMatches(doctorMatches);
      } catch (error) {
        console.error("Failed to fetch doctor matches:", error);
      } finally {
        setIsSearching(false);
      }
    }
  };

  const handleDoctorClick = (doctor: DoctorMatch) => {
    setSelectedDoctor(doctor);
    setViewingDoctorDetail(true);
    setCurrentPage("doctor-detail");
  };

  const handleBackToResults = () => {
    setViewingDoctorDetail(false);
    setSelectedDoctor(null);
  };

  const handleDoctorSelect = (doctor: DoctorMatch) => {
    setSelectedDoctor(doctor);
    if (currentUser) {
      setCurrentUser({ ...currentUser, selectedDoctorId: doctor.id });
    }
    setCurrentPage("dashboard");
    setViewingDoctorDetail(false);
  };

  const handleSkipSelection = () => {
    setCurrentPage("dashboard");
    setViewingDoctorDetail(false);
  };

  const handleProfileUpdate = async (newData: PatientData) => {
    setPatientData(newData);
    
    if (currentUser) {
      try {
        const doctorMatches = await getDoctorMatches({
          ...currentUser,
          ...newData,
          zipCode: currentUser.zipCode || newData.location,
        });
        setMatches(doctorMatches);
      } catch (error) {
        console.error("Failed to fetch doctor matches:", error);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
        <LoadingState />
      </div>
    );
  }

  if (authState === "signin") {
    return <SignIn onSignIn={handleSignIn} />;
  }

  if (authState === "2fa") {
    return (
      <TwoFactorAuth
        email={currentUser?.email || ""}
        onVerify={handleTwoFactorVerify}
        onBack={handleBackToSignIn}
      />
    );
  }

  if (!currentUser?.hasCompletedOnboarding) {
    return (
      <Onboarding
        onComplete={handleOnboardingComplete}
        userId={currentUser?.id || ""}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar 
        currentPage={currentPage} 
        onNavigate={setCurrentPage}
        onLogout={handleLogout}
      />
      
      <div className="flex-1 ml-64">
        <main className="p-8">
          {currentPage === "dashboard" && (
            <Dashboard
              patientData={patientData}
              topMatch={selectedDoctor || matches.find(m => m.id === currentUser?.selectedDoctorId) || matches[0] || null}
              hasSelectedDoctor={!!currentUser?.selectedDoctorId}
              onFindDoctors={handleFindDoctors}
              onDoctorClick={handleDoctorClick}
              onSymptomTrackerClick={() => setCurrentPage("symptoms")}
              onSupportGroupsClick={() => setCurrentPage("support")}
              onFinancialAidClick={() => setCurrentPage("financial")}
              onUpdateProfile={() => setCurrentPage("settings")}
              userId={currentUser?.id || ""}
            />
          )}

          {currentPage === "find-doctors" && (
            <>
              {isSearching ? (
                <div className="flex items-center justify-center min-h-[60vh]">
                  <LoadingState />
                </div>
              ) : viewingDoctorDetail && selectedDoctor ? (
                <DoctorDetail
                  doctor={selectedDoctor}
                  onBack={handleBackToResults}
                  onSelect={handleDoctorSelect}
                  userId={currentUser?.id || ""}
                  selectedDoctorId={currentUser?.selectedDoctorId}
                />
              ) : (
                <DoctorResults
                  doctors={matches}
                  onReset={handleNewSearch}
                  onDoctorClick={handleDoctorClick}
                  onDoctorSelect={handleDoctorSelect}
                  onSkip={handleSkipSelection}
                  showActions={true}
                />
              )}
            </>
          )}

          {currentPage === "doctor-detail" && selectedDoctor && (
            <DoctorDetail
              doctor={selectedDoctor}
              onBack={() => {
                setViewingDoctorDetail(false);
                setCurrentPage("find-doctors");
              }}
              onSelect={handleDoctorSelect}
              userId={currentUser?.id || ""}
              selectedDoctorId={currentUser?.selectedDoctorId}
            />
          )}

          {(currentPage === "support" || currentPage === "support-update") && (
            <SupportGroupsPage
              userId={currentUser?.id || ""}
              userProfile={{
                cancerType: patientData?.cancerType || "",
                age: patientData?.age || "",
                zipCode: patientData?.zipCode || currentUser?.zipCode || "",
              }}
              directToUpdate={currentPage === "support-update"}
            />
          )}

          {(currentPage === "financial" || currentPage === "financial-update") && (
            <FinancialAidPage
              userId={currentUser?.id || ""}
              selectedDoctorId={selectedDoctor?.id || currentUser?.selectedDoctorId}
              doctors={matches}
              onDoctorClick={handleDoctorClick}
              onNavigateToFindDoctors={handleFindDoctors}
              directToUpdate={currentPage === "financial-update"}
            />
          )}

          {currentPage === "settings" && (
            <SettingsPage
              userId={currentUser?.id || ""}
              currentUser={currentUser}
              patientData={patientData}
              onProfileUpdate={handleProfileUpdate}
              onLogout={handleLogout}
              onNavigate={setCurrentPage}
            />
          )}

          {currentPage === "symptoms" && (
            <SymptomTracker 
              onBack={() => setCurrentPage("dashboard")} 
              userId={currentUser?.id || ""}
            />
          )}
        </main>
      </div>
    </div>
  );
}
