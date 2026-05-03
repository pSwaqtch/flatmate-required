"use client";

import React, { useState, useEffect } from "react";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { User, Mail, GraduationCap, Phone, Info, Save, Loader2, CheckCircle2 } from "lucide-react";

export default function ProfilePage() {
  const { user: firebaseUser } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const idToken = await firebaseUser?.getIdToken();
        const response = await fetch("/api/profile/me", {
          headers: { "Authorization": `Bearer ${idToken}` }
        });
        const data = await response.json();
        setProfile(data);
      } catch (error) {
        console.error("Error fetching profile:", error);
      } finally {
        setLoading(false);
      }
    };

    if (firebaseUser) fetchProfile();
  }, [firebaseUser]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    try {
      const idToken = await firebaseUser?.getIdToken();
      const response = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify(profile)
      });
      if (response.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (error) {
      console.error("Update profile error:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50 py-12">
        <div className="max-w-4xl mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Your Profile</h1>
            <p className="text-slate-500 font-medium">Manage your personal information and student details</p>
          </div>

          <form onSubmit={handleUpdate} className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-1 space-y-6">
              <Card className="rounded-[32px] border-none shadow-sm overflow-hidden">
                <CardContent className="p-8 flex flex-col items-center text-center">
                  <div className="h-24 w-24 rounded-3xl bg-blue-100 flex items-center justify-center mb-4 text-3xl font-bold text-blue-600 border-4 border-white shadow-inner">
                    {profile?.full_name?.charAt(0) || firebaseUser?.email?.charAt(0).toUpperCase()}
                  </div>
                  <h2 className="font-bold text-xl text-slate-900">{profile?.full_name}</h2>
                  <p className="text-sm text-slate-400 font-medium mb-4 uppercase tracking-widest">Nirma Student</p>
                  <div className="flex items-center gap-2 text-xs bg-slate-100 px-3 py-1 rounded-full text-slate-500 font-bold">
                    <Mail className="h-3 w-3" /> {profile?.email}
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[32px] border-none shadow-sm overflow-hidden bg-blue-600 text-white">
                <CardContent className="p-8 space-y-4">
                  <h3 className="font-bold flex items-center gap-2 text-lg">
                    <Info className="h-5 w-5" />
                    Why a complete profile?
                  </h3>
                  <p className="text-blue-100 text-sm leading-relaxed">
                    A complete profile builds trust with potential flatmates. Students are 3x more likely to reach out to profiles with full details.
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="md:col-span-2 space-y-6">
              <Card className="rounded-[32px] border-none shadow-sm">
                <CardHeader className="p-8 pb-0">
                  <CardTitle className="text-xl">Student Details</CardTitle>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name</Label>
                      <Input 
                        id="fullName" 
                        value={profile?.full_name || ""} 
                        onChange={(e) => setProfile({...profile, full_name: e.target.value})}
                        className="h-12 rounded-xl"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input 
                          id="phone" 
                          value={profile?.phone || ""} 
                          onChange={(e) => setProfile({...profile, phone: e.target.value})}
                          className="h-12 pl-10 rounded-xl"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <Label>Gender</Label>
                      <Select value={profile?.gender || ""} onValueChange={(val) => setProfile({...profile, gender: val})}>
                        <SelectTrigger className="h-12 rounded-xl">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Year of Study</Label>
                      <Select value={String(profile?.year_of_study || "")} onValueChange={(val) => setProfile({...profile, year_of_study: parseInt(val)})}>
                        <SelectTrigger className="h-12 rounded-xl">
                          <SelectValue placeholder="Year" />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5].map(y => (
                            <SelectItem key={y} value={String(y)}>{y}{y === 1 ? "st" : y === 2 ? "nd" : y === 3 ? "rd" : "th"} Year</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="branch">Branch</Label>
                      <Input 
                        id="branch" 
                        value={profile?.branch || ""} 
                        onChange={(e) => setProfile({...profile, branch: e.target.value})}
                        className="h-12 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">About You (Bio)</Label>
                    <Textarea 
                      id="bio" 
                      placeholder="Share a bit about yourself, your habits, etc." 
                      className="min-h-[120px] rounded-2xl p-4 resize-none"
                      value={profile?.bio || ""}
                      onChange={(e) => setProfile({...profile, bio: e.target.value})}
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-center justify-end gap-4">
                {success && (
                  <div className="flex items-center gap-2 text-green-600 font-bold text-sm bg-green-50 px-4 py-2 rounded-full border border-green-100">
                    <CheckCircle2 className="h-4 w-4" />
                    Profile Updated Successfully
                  </div>
                )}
                <Button type="submit" disabled={saving} className="h-12 px-8 bg-blue-600 hover:bg-blue-700 rounded-2xl font-bold shadow-lg shadow-blue-200 gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}
