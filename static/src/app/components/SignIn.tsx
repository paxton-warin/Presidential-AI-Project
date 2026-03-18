import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "./ui/input-otp";
import { Activity, Mail, Lock, ArrowLeft } from "lucide-react";
import { register, login, User as UserType, verifyCode, checkEmailExists } from "../lib/api";

interface SignInProps {
  onSignIn: (user: UserType, rememberMe: boolean, skip2FA?: boolean) => void;
}

type AuthMode = "signin" | "signup" | "verify-email";

export function SignIn({ onSignIn }: SignInProps) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [errors, setErrors] = useState({ email: "", password: "", confirmPassword: "", general: "", code: "" });
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = () => {
    const newErrors = { email: "", password: "", confirmPassword: "", general: "", code: "" };
    let isValid = true;

    if (!email) {
      newErrors.email = "Email is required";
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Please enter a valid email";
      isValid = false;
    }

    if (!password) {
      newErrors.password = "Password is required";
      isValid = false;
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
      isValid = false;
    }

    if (mode === "signup") {
      if (password !== confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({ email: "", password: "", confirmPassword: "", general: "", code: "" });

    try {
      if (mode === "signup") {
        const checkResult = await checkEmailExists(email);
        
        if (checkResult.exists) {
          setErrors(prev => ({ ...prev, general: "An account with this email already exists. Please sign in instead." }));
          setIsLoading(false);
          return;
        }
        
        setMode("verify-email");
        setIsLoading(false);
      } else {
        const result = await login(email, password);
        if (result.success && result.user) {
          onSignIn(result.user, rememberMe);
        } else {
          setErrors(prev => ({ ...prev, general: result.error || "Invalid credentials" }));
        }
        setIsLoading(false);
      }
    } catch (error) {
      setErrors(prev => ({ ...prev, general: "Connection error. Please try again." }));
      setIsLoading(false);
    }
  };

  const handleVerifyAndRegister = async () => {
    if (verificationCode.length !== 6) {
      setErrors(prev => ({ ...prev, code: "Please enter the 6-digit code" }));
      return;
    }

    setIsLoading(true);
    setErrors({ email: "", password: "", confirmPassword: "", general: "", code: "" });

    try {
      const verifyResult = await verifyCode(verificationCode);
      if (!verifyResult.success) {
        setErrors(prev => ({ ...prev, code: "Invalid verification code" }));
        setIsLoading(false);
        return;
      }

      const result = await register(email, password, "");
      if (result.success && result.user) {
        onSignIn(result.user, false, true);
      } else {
        setErrors(prev => ({ ...prev, general: result.error || "Registration failed" }));
      }
    } catch (error) {
      setErrors(prev => ({ ...prev, general: "Connection error. Please try again." }));
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setMode(mode === "signin" ? "signup" : "signin");
    setErrors({ email: "", password: "", confirmPassword: "", general: "", code: "" });
    setConfirmPassword("");
    setVerificationCode("");
  };

  const handleBackFromVerify = () => {
    setMode("signup");
    setVerificationCode("");
    setErrors({ email: "", password: "", confirmPassword: "", general: "", code: "" });
  };

  if (mode === "verify-email") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Activity className="w-10 h-10 text-primary" />
              <h2>Oncura</h2>
            </div>
            <CardTitle>Verify Your Email</CardTitle>
            <CardDescription>
              We've sent a verification code to {email}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg text-sm">
              <p className="text-cyan-900">
                <strong>Demo Mode:</strong> Enter any 6-digit code to verify. In production, this would be sent to your email.
              </p>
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

            {errors.code && (
              <p className="text-sm text-red-500 text-center">{errors.code}</p>
            )}

            {errors.general && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{errors.general}</p>
              </div>
            )}

            <Button
              className="w-full"
              onClick={handleVerifyAndRegister}
              disabled={isLoading || verificationCode.length !== 6}
            >
              {isLoading ? "Creating Account..." : "Verify & Create Account"}
            </Button>

            <Button
              variant="ghost"
              className="w-full"
              onClick={handleBackFromVerify}
              disabled={isLoading}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Registration
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              Didn't receive the code? Check your spam folder or try again.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Activity className="w-10 h-10 text-primary" />
            <h2>Oncura</h2>
          </div>
          <CardTitle>{mode === "signin" ? "Sign In" : "Create Account"}</CardTitle>
          <CardDescription>
            {mode === "signin" 
              ? "Access your patient portal" 
              : "Start your personalized cancer care journey"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  disabled={isLoading}
                />
              </div>
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  disabled={isLoading}
                />
              </div>
              {errors.password && (
                <p className="text-sm text-red-500">{errors.password}</p>
              )}
            </div>

            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10"
                    disabled={isLoading}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="text-sm text-red-500">{errors.confirmPassword}</p>
                )}
              </div>
            )}

            {errors.general && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{errors.general}</p>
              </div>
            )}

            {mode === "signin" && (
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="rounded"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>
                <Button variant="link" className="text-sm p-0 h-auto" type="button">
                  Forgot password?
                </Button>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading 
                ? "Please wait..." 
                : mode === "signin" 
                  ? "Sign In" 
                  : "Continue"}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              {mode === "signin" ? "Don't have an account? " : "Already have an account? "}
              <Button 
                variant="link" 
                className="p-0 h-auto" 
                type="button"
                onClick={toggleMode}
                disabled={isLoading}
              >
                {mode === "signin" ? "Sign up" : "Sign in"}
              </Button>
            </div>
          </form>

          <div className="mt-6 p-3 bg-cyan-50 border border-cyan-200 rounded-lg text-sm">
            <p className="text-cyan-900">
              <strong>Getting Started:</strong><br />
              {mode === "signin" 
                ? "Enter your email and password to access your account."
                : "Create an account to start finding the best oncologists for your care."}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
