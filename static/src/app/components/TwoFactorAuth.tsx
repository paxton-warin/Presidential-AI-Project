import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "./ui/input-otp";
import { Mail, CircleCheck, ArrowLeft } from "lucide-react";

interface TwoFactorAuthProps {
  email: string;
  onVerify: () => void;
  onBack: () => void;
}

export function TwoFactorAuth({ email, onVerify, onBack }: TwoFactorAuthProps) {
  const [code, setCode] = useState("");
  const [isEmailSent, setIsEmailSent] = useState(false);
  const [error, setError] = useState("");
  const [canResend, setCanResend] = useState(false);
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    setTimeout(() => {
      setIsEmailSent(true);
    }, 1000);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleVerify = () => {
    if (code.length !== 6) {
      setError("Please enter the complete 6-digit code");
      return;
    }

    if (code.length === 6) {
      onVerify();
    }
  };

  const handleResend = () => {
    setIsEmailSent(false);
    setCanResend(false);
    setCountdown(30);
    setCode("");
    setError("");
    
    setTimeout(() => {
      setIsEmailSent(true);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            {isEmailSent ? (
              <CircleCheck className="w-8 h-8 text-emerald-600" />
            ) : (
              <Mail className="w-8 h-8 text-primary" />
            )}
          </div>
          <CardTitle>Two-Factor Authentication</CardTitle>
          <CardDescription>
            {isEmailSent 
              ? `We've sent a verification code to ${email}`
              : "Sending verification code..."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {isEmailSent && (
            <>
              <div className="space-y-4">
                <p className="text-sm text-center text-muted-foreground">
                  Enter the 6-digit code from your email
                </p>
                
                <div className="flex justify-center">
                  <InputOTP
                    maxLength={6}
                    value={code}
                    onChange={(value) => {
                      setCode(value);
                      setError("");
                    }}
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

                {error && (
                  <p className="text-sm text-red-500 text-center">{error}</p>
                )}
              </div>

              <Button 
                onClick={handleVerify} 
                className="w-full"
                disabled={code.length !== 6}
              >
                Verify Code
              </Button>

              <div className="text-center text-sm">
                {canResend ? (
                  <Button 
                    variant="link" 
                    onClick={handleResend}
                    className="p-0 h-auto"
                  >
                    Resend code
                  </Button>
                ) : (
                  <p className="text-muted-foreground">
                    Resend code in {countdown}s
                  </p>
                )}
              </div>

              <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg text-sm">
                <p className="text-cyan-900">
                  <strong>Demo mode:</strong> Enter any 6-digit code to continue
                </p>
              </div>
            </>
          )}

          <Button 
            variant="ghost" 
            onClick={onBack}
            className="w-full"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to sign in
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
