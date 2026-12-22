import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

const adminLoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const adminSetupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().optional(),
});

const otpSchema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits"),
});

type AdminLoginForm = z.infer<typeof adminLoginSchema>;
type AdminSetupForm = z.infer<typeof adminSetupSchema>;
type OTPForm = z.infer<typeof otpSchema>;

export default function AdminLoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [showOTP, setShowOTP] = useState(false);
  const [generatedOTP, setGeneratedOTP] = useState("");
  const [, setLocation] = useLocation();
  const { setAuthenticatedUser } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    api.adminStatus()
      .then((res) => setNeedsSetup(Boolean(res.needsSetup)))
      .catch(() => setNeedsSetup(false));
  }, []);

  const loginForm = useForm<AdminLoginForm>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  const setupForm = useForm<AdminSetupForm>({
    resolver: zodResolver(adminSetupSchema),
    defaultValues: { name: "", email: "", password: "", phone: "" },
  });

  const otpForm = useForm<OTPForm>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  });

  const onSetupAdmin = async (data: AdminSetupForm) => {
    setIsLoading(true);
    try {
      const result = await api.adminSetup(data);
      setAuthenticatedUser(result.user);
      setLocation("/admin");
      toast({
        title: "Admin Account Created",
        description: "Your new administrator account is ready.",
      });
    } catch (error: any) {
      toast({
        title: "Setup Failed",
        description: error.message || "Could not create admin account.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onLogin = async (data: AdminLoginForm) => {
    setIsLoading(true);
    try {
      const result = await api.adminLogin(data.email, data.password);
      setGeneratedOTP(result.demoOtp || "");
      setShowOTP(true);

      toast({
        title: result.emailSent ? "OTP Sent to Admin Email" : "OTP Generated",
        description: result.emailSent
          ? `Please check ${result.email || "your admin email"} for the 6-digit OTP.`
          : result.demoOtp
            ? `${result.emailError || "Email unavailable"} — temporary OTP: ${result.demoOtp}`
            : "Enter the 6-digit OTP to complete 2FA login.",
        duration: 10000,
      });
    } catch (error: any) {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid admin credentials",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onOTPVerify = async (data: OTPForm) => {
    setIsLoading(true);
    try {
      const result = await api.adminVerifyOtp(data.otp);
      setAuthenticatedUser(result.user);
      setLocation("/admin");

      toast({
        title: "Admin Login Successful",
        description: "Welcome to Kumbh Rakshak Admin Panel!",
      });
    } catch (error: any) {
      toast({
        title: "OTP Verification Failed",
        description: error.message || "Please check your OTP and try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetLogin = () => {
    setShowOTP(false);
    setGeneratedOTP("");
    loginForm.reset();
    otpForm.reset();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl border-0 bg-white/95 backdrop-blur">
        <CardHeader className="text-center pb-2">
          <div className="text-4xl mb-4">🔐</div>
          <CardTitle className="text-2xl text-orange-600">Admin Portal</CardTitle>
          <p className="text-black">
            {needsSetup ? "Create First Administrator Account" : "Kumbh Rakshak Administrative Access"}
          </p>
          <Badge variant="secondary" className="mx-auto mt-2">
            {needsSetup ? "🛡️ Initial Admin Setup" : "🔒 Secure 2FA Login"}
          </Badge>
        </CardHeader>

        <CardContent>
          {needsSetup === null ? (
            <div className="py-8 text-center text-sm text-gray-600">Checking admin setup...</div>
          ) : needsSetup ? (
            <form onSubmit={setupForm.handleSubmit(onSetupAdmin)} className="space-y-4">
              <div className="space-y-2 text-black">
                <Label htmlFor="setup-name">Admin Name</Label>
                <Input
                  id="setup-name"
                  placeholder="Enter admin full name"
                  className="border-orange-200 focus:border-orange-400 text-black bg-white"
                  {...setupForm.register("name")}
                />
                {setupForm.formState.errors.name && (
                  <p className="text-sm text-destructive">{setupForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2 text-black">
                <Label htmlFor="setup-email">Admin Email</Label>
                <Input
                  id="setup-email"
                  type="email"
                  placeholder="Enter admin email"
                  className="border-orange-200 focus:border-orange-400 text-black bg-white"
                  {...setupForm.register("email")}
                />
                {setupForm.formState.errors.email && (
                  <p className="text-sm text-destructive">{setupForm.formState.errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2 text-black">
                <Label htmlFor="setup-phone">Phone (Optional)</Label>
                <Input
                  id="setup-phone"
                  type="tel"
                  placeholder="+91-XXXXXXXXXX"
                  className="border-orange-200 focus:border-orange-400 text-black bg-white"
                  {...setupForm.register("phone")}
                />
              </div>

              <div className="space-y-2 text-black">
                <Label htmlFor="setup-password">Admin Password</Label>
                <PasswordInput
                  id="setup-password"
                  placeholder="Create a strong password (min 6 chars)"
                  className="border-orange-200 focus:border-orange-400 text-black bg-white"
                  {...setupForm.register("password")}
                />
                {setupForm.formState.errors.password && (
                  <p className="text-sm text-destructive">{setupForm.formState.errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                disabled={isLoading}
              >
                {isLoading ? "Creating Admin..." : "Create Admin Account"}
              </Button>
            </form>
          ) : !showOTP ? (
            <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
              <div className="space-y-2 text-black">
                <Label htmlFor="admin-email">Admin Email</Label>
                <Input
                  id="admin-email"
                  type="email"
                  placeholder="Enter admin email"
                  className="border-orange-200 focus:border-orange-400 text-black bg-white"
                  {...loginForm.register("email")}
                />
                {loginForm.formState.errors.email && (
                  <p className="text-sm text-destructive">{loginForm.formState.errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2 text-black">
                <Label htmlFor="admin-password">Admin Password</Label>
                <PasswordInput
                  id="admin-password"
                  placeholder="Enter admin password"
                  className="border-orange-200 focus:border-orange-400 text-black bg-white"
                  {...loginForm.register("password")}
                />
                {loginForm.formState.errors.password && (
                  <p className="text-sm text-destructive">{loginForm.formState.errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                disabled={isLoading}
              >
                {isLoading ? "Verifying..." : "Continue to 2FA"}
              </Button>
            </form>
          ) : (
            <form onSubmit={otpForm.handleSubmit(onOTPVerify)} className="space-y-4">
              <div className="text-center mb-4">
                <div className="text-green-600 text-2xl mb-2">✅</div>
                <h3 className="font-semibold text-black">2FA Verification Required</h3>
                <p className="text-sm text-muted-foreground">
                  {generatedOTP
                    ? "Enter the 6-digit OTP to complete login"
                    : "Enter the 6-digit OTP sent to your admin email address"}
                </p>
              </div>

              <div className="space-y-2 text-black">
                <Label htmlFor="otp">One-Time Password</Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  className="border-green-200 focus:border-green-400 text-black bg-white text-center text-lg tracking-widest"
                  maxLength={6}
                  {...otpForm.register("otp")}
                />
                {otpForm.formState.errors.otp && (
                  <p className="text-sm text-destructive">{otpForm.formState.errors.otp.message}</p>
                )}
              </div>

              {generatedOTP && (
                <div className="bg-green-50 border border-green-200 p-3 rounded text-center">
                  <p className="text-sm text-green-700">2FA OTP: <strong className="text-lg">{generatedOTP}</strong></p>
                  <p className="text-xs text-green-600 mt-1">Expires in 5 minutes</p>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetLogin}
                  className="flex-1 bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                  disabled={isLoading}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  disabled={isLoading}
                >
                  {isLoading ? "Verifying..." : "Verify & Login"}
                </Button>
              </div>
            </form>
          )}

          <div className="mt-6 text-center">
            <a href="/" className="text-sm text-orange-600 hover:underline">
              ← Back to Public Site
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
