"use client";

import React, { useState } from "react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, Sparkles } from "lucide-react";

export default function SignupPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    gender: "",
    year: "",
    branch: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (!formData.email.endsWith("@nirmauni.ac.in")) {
        throw new Error("Only Nirma University emails are allowed.");
      }
      
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      await updateProfile(userCredential.user, {
        displayName: formData.fullName,
      });

      const idToken = await userCredential.user.getIdToken();
      await fetch("/api/auth/verify-firebase-token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          idToken,
          profileData: {
            fullName: formData.fullName,
            gender: formData.gender,
            year: formData.year,
            branch: formData.branch,
          },
        }),
      });

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-400 to-blue-800 p-4">
      <Card className="w-full max-w-lg border-none bg-white/95 shadow-2xl backdrop-blur-md overflow-hidden">
        <CardHeader className="space-y-1 text-center bg-white/50 border-b border-slate-100 pb-8">
          <div className="mx-auto bg-blue-100 w-12 h-12 rounded-2xl flex items-center justify-center mb-4 text-blue-600 shadow-inner">
            <UserPlus className="h-6 w-6" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight text-blue-900">Join the Community</CardTitle>
          <CardDescription className="text-slate-600">
            Create your Nirma University student profile
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-8">
          <form onSubmit={handleSignup} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={(e) => updateFormData("fullName", e.target.value)}
                  required
                  className="h-11 rounded-xl focus-visible:ring-blue-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Nirma Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@nirmauni.ac.in"
                  value={formData.email}
                  onChange={(e) => updateFormData("email", e.target.value)}
                  required
                  className="h-11 rounded-xl focus-visible:ring-blue-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => updateFormData("password", e.target.value)}
                  required
                  className="h-11 rounded-xl focus-visible:ring-blue-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Select onValueChange={(value: any) => updateFormData("gender", value || "")} required>
                  <SelectTrigger className="h-11 rounded-xl focus:ring-blue-500">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="year">Year of Study</Label>
                <Select onValueChange={(value: any) => updateFormData("year", value || "")} required>
                  <SelectTrigger className="h-11 rounded-xl focus:ring-blue-500">
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1st Year</SelectItem>
                    <SelectItem value="2">2nd Year</SelectItem>
                    <SelectItem value="3">3rd Year</SelectItem>
                    <SelectItem value="4">4th Year</SelectItem>
                    <SelectItem value="5">5th Year+</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="branch">Branch</Label>
                <Input
                  id="branch"
                  placeholder="Computer Science"
                  value={formData.branch}
                  onChange={(e) => updateFormData("branch", e.target.value)}
                  required
                  className="h-11 rounded-xl focus-visible:ring-blue-500"
                />
              </div>
            </div>
            
            {error && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl font-medium">
                {error}
              </div>
            )}
            
            <Button type="submit" className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-lg shadow-blue-100 font-bold" disabled={loading}>
              {loading ? "Creating your account..." : "Complete Registration"}
            </Button>
          </form>
          
          <div className="mt-8 p-4 bg-blue-50/50 rounded-2xl border border-blue-100/50 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              By joining, you agree to our community guidelines. Only students from Nirma University are permitted to list properties.
            </p>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-center gap-1 text-sm text-slate-500 py-6 border-t border-slate-50">
          <span>Already have an account?</span>
          <Button variant="link" className="h-auto p-0 text-blue-600 hover:text-blue-800 font-semibold" onClick={() => router.push("/login")}>
            Sign in
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
