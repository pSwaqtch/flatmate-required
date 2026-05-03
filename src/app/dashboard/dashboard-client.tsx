"use client";

import React, { useState, useEffect, useRef } from "react";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { auth } from "@/lib/firebase";
import { RecaptchaVerifier, linkWithPhoneNumber } from "firebase/auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import Image from "next/image";
import { 
  User, List, Bookmark, Settings, 
  Save, Loader2, CheckCircle2, 
  ShieldCheck, Phone, PlusCircle, Trash2, Edit,
  Coffee, Heart, EyeOff, Eye, Users
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ListingCard } from "@/components/listing-card";
import { PhoneVerificationDialog } from "@/components/phone-verification-dialog";
import { useRouter } from "next/navigation";
import { UserProfile, Listing } from "@/types";

interface DashboardClientProps {
  initialProfile: UserProfile | null;
  initialListings: Listing[];
  initialBookmarks: Listing[];
}

export default function DashboardClient({ initialProfile, initialListings, initialBookmarks }: DashboardClientProps) {
  const { user: firebaseUser, logout } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("profile");
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);
  const [myListings, setMyListings] = useState<Listing[]>(initialListings);
  const [myBookmarks, setMyBookmarks] = useState<Listing[]>(initialBookmarks);
  const [isUpdating, setIsUpdating] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Flatmate profile state
  const [flatmateProfile, setFlatmateProfile] = useState<any>(null);
  const [savingFlatmate, setSavingFlatmate] = useState(false);
  
  interface FlatmateFormState {
    is_visible: boolean;
    budget_min: string;
    budget_max: string;
    preferred_areas: string;
    gender_preference: string;
    move_in_date: string;
    room_type: string;
    has_ac: boolean;
    veg_only: boolean;
    about: string;
  }

  const [flatmateForm, setFlatmateForm] = useState<FlatmateFormState>({
    is_visible: false,
    budget_min: "",
    budget_max: "",
    preferred_areas: "",
    gender_preference: "any",
    move_in_date: "",
    room_type: "shared",
    has_ac: false,
    veg_only: false,
    about: "",
  });

  const refreshSeedData = async () => {
    if (!confirm("This will reset/populate sample data. Continue?")) return;
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        alert("Data refreshed!");
        window.location.reload();
      } else {
        alert("Error: " + data.error + "\n\nTip: Make sure your PostgreSQL database is running on localhost:5432");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to connect to backend. Check if your dev server and DB are running.");
    } finally {
      setSeeding(false);
    }
  };

  // Fetch user's flatmate profile on mount
  useEffect(() => {
    if (!firebaseUser) return;
    (async () => {
      try {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch("/api/profile/flatmate", {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data) {
            setFlatmateProfile(data);
            setFlatmateForm({
              is_visible: Boolean(data.is_visible),
              budget_min: String(data.budget_min ?? ""),
              budget_max: String(data.budget_max ?? ""),
              preferred_areas: (data.preferred_areas || []).join(", "),
              gender_preference: String(data.gender_preference ?? "any"),
              move_in_date: data.move_in_date ? data.move_in_date.split("T")[0] : "",
              room_type: String(data.room_type ?? ""),
              has_ac: Boolean(data.has_ac),
              veg_only: Boolean(data.veg_only),
              about: String(data.about ?? ""),
            });
          }
        }
      } catch (err) {
        console.error("Error fetching flatmate profile", err);
      }
    })();
  }, [firebaseUser]);

  const handleSaveFlatmate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFlatmate(true);
    try {
      const idToken = await firebaseUser?.getIdToken();
      const payload = {
        is_visible: flatmateForm.is_visible,
        budget_min: flatmateForm.budget_min ? Number(flatmateForm.budget_min) : null,
        budget_max: flatmateForm.budget_max ? Number(flatmateForm.budget_max) : null,
        preferred_areas: flatmateForm.preferred_areas
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        gender_preference: flatmateForm.gender_preference,
        move_in_date: flatmateForm.move_in_date || null,
        room_type: flatmateForm.room_type || null,
        has_ac: flatmateForm.has_ac,
        veg_only: flatmateForm.veg_only,
        about: flatmateForm.about,
      };
      const res = await fetch("/api/profile/flatmate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setFlatmateProfile(data);
        alert("FlatMate profile saved successfully!");
      } else {
        const errorData = await res.json();
        alert("Error: " + (errorData.message || errorData.error || "Failed to save"));
      }
    } catch (err: any) {
      console.error(err);
      alert("System error: " + err.message);
    } finally {
      setSavingFlatmate(false);
    }
  };

  const [saving, setSaving] = useState(false);

  const [success, setSuccess] = useState(false);
  
  // Phone Verification States
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const recaptchaVerifier = useRef<any>(null);

  const initRecaptcha = () => {
    if (recaptchaVerifier.current) {
      try { recaptchaVerifier.current.clear(); } catch {/* ignore */}
      recaptchaVerifier.current = null;
    }
    const container = document.getElementById("recaptcha-container");
    if (!container) return;
    recaptchaVerifier.current = new RecaptchaVerifier(auth, container, {
      size: "invisible",
    });
  };

  const handleSendOtp = async () => {
    if (!profile?.phone) return alert("Please enter a phone number");
    setVerifying(true);
    try {
      initRecaptcha();
      const formattedPhone = profile.phone.startsWith("+") ? profile.phone : `+91${profile.phone}`;
      if (!auth.currentUser) throw new Error("User not authenticated.");
      const result = await linkWithPhoneNumber(auth.currentUser, formattedPhone, recaptchaVerifier.current);
      setConfirmationResult(result);
      setShowOtpInput(true);
    } catch (err: any) {
      alert("Error: " + err.message);
      if (recaptchaVerifier.current) {
        recaptchaVerifier.current.clear();
        recaptchaVerifier.current = null;
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) return;
    setVerifying(true);
    try {
      const result = await confirmationResult.confirm(otp);
      const idToken = await firebaseUser?.getIdToken();
      await fetch("/api/auth/verify-firebase-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          idToken, 
          profileData: { 
            phoneVerified: true, 
            phone: result.user.phoneNumber 
          } 
        }),
      });
      setProfile(prev => prev ? { ...prev, phone_verified: true, phone: result.user.phoneNumber || prev.phone } : null);
      setShowOtpInput(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      alert("Invalid OTP");
    } finally {
      setVerifying(false);
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    if (!confirm("Permanently delete this listing? This cannot be undone. Consider pausing it instead.")) return;
    try {
      const idToken = await firebaseUser?.getIdToken();
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${idToken}` }
      });
      if (res.ok) {
        setMyListings(prev => prev.filter((l: any) => l.id !== listingId));
      } else {
        const error = await res.json();
        alert("Failed to delete: " + (error.error || "Unknown error"));
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting listing");
    }
  };

  const handleToggleListing = async (listingId: string, currentlyActive: boolean) => {
    try {
      const idToken = await firebaseUser?.getIdToken();
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Authorization": `Bearer ${idToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !currentlyActive })
      });
      if (res.ok) {
        setMyListings(prev => prev.map((l: any) => l.id === listingId ? { ...l, is_active: !currentlyActive } : l));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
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
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update profile");
      }
      
      const updatedProfile = await response.json();
      setProfile(updatedProfile);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error: any) {
      console.error("Save profile error:", error);
      alert("Error saving profile: " + error.message);
    } finally {
      setSaving(false);
    }
  };


  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50 py-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-10">
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">Dashboard</h1>
              <p className="text-slate-500 font-medium">Manage your listings, profile and bookmarks</p>
            </div>
            <div className="flex items-center gap-4">
              {!profile?.phone_verified && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-amber-600" />
                  <p className="text-sm text-amber-800 font-bold">Verify your phone to start listing</p>
                </div>
              )}
              <Button 
                variant="outline" 
                onClick={() => {
                  logout();
                  router.push("/");
                }} 
                className="rounded-2xl border-slate-200 text-slate-600 font-bold hover:bg-slate-100 h-12 px-6"
              >
                Sign Out
              </Button>
            </div>
          </div>

          <Tabs defaultValue="profile" onValueChange={setActiveTab} className="space-y-8">
            <TabsList className="bg-white p-1 rounded-2xl border border-slate-200 h-auto grid grid-cols-2 md:grid-cols-4 w-full md:w-fit gap-2">
              <TabsTrigger value="profile" className="rounded-xl px-6 py-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white font-bold transition-all">
                <User className="h-4 w-4 mr-2" />
                My Profile
              </TabsTrigger>
              <TabsTrigger value="flatmate" className="rounded-xl px-6 py-3 data-[state=active]:bg-indigo-600 data-[state=active]:text-white font-bold transition-all relative">
                <Users className="h-4 w-4 mr-2" />
                FlateMate
                {flatmateProfile?.is_visible && (
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="listings" className="rounded-xl px-6 py-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white font-bold transition-all">
                <List className="h-4 w-4 mr-2" />
                My Listings
              </TabsTrigger>
              <TabsTrigger value="bookmarks" className="rounded-xl px-6 py-3 data-[state=active]:bg-blue-600 data-[state=active]:text-white font-bold transition-all">
                <Bookmark className="h-4 w-4 mr-2" />
                Bookmarks
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="animate-in fade-in-50 duration-500">
              <form onSubmit={handleUpdateProfile} className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-1 space-y-6">
                  <Card className="rounded-[32px] border-none shadow-sm bg-white p-8 text-center flex flex-col items-center">
                    <div className="h-24 w-24 rounded-[32px] bg-blue-100 flex items-center justify-center text-3xl font-black text-blue-600 border-4 border-white shadow-xl mb-4 overflow-hidden relative">
                      {profile?.avatar_url ? (
                        <Image src={profile.avatar_url} alt={profile.full_name} fill className="object-cover" />
                      ) : (
                        profile?.full_name?.charAt(0) || firebaseUser?.email?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">{profile?.full_name || "New User"}</h3>
                    <p className="text-sm text-slate-400 font-medium mb-1 truncate w-full">{firebaseUser?.email}</p>
                    <p className="text-xs text-slate-400 uppercase font-bold tracking-widest">Nirma University Student</p>
                    
                    <div className="mt-6 w-full space-y-3">
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-tighter">Listings</span>
                        <span className="font-bold text-slate-900">{myListings.length}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-tighter">Identity</span>
                        <Badge className={profile?.phone_verified ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                          {profile?.phone_verified ? "Verified" : "Unverified"}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                </div>

                <div className="md:col-span-2 space-y-6">
                  <Card className="rounded-[32px] border-none shadow-sm">
                    <CardHeader className="p-8 pb-0">
                      <CardTitle className="text-xl">Basic Information</CardTitle>
                      <CardDescription>Keep your profile up to date to find better matches</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 space-y-6">
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label>Full Name</Label>
                          <Input 
                            value={profile?.full_name || ""} 
                            onChange={(e) => setProfile(prev => prev ? {...prev, full_name: e.target.value} : null)}
                            className="h-12 rounded-xl"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Phone Number (Verified required for listing)</Label>
                          <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input 
                              value={profile?.phone || ""} 
                              onChange={(e) => setProfile(prev => prev ? {...prev, phone: e.target.value} : null)}
                              placeholder="94298 56124"
                              className="h-12 pl-10 rounded-xl"
                            />
                            {!profile?.phone_verified && !showOtpInput && (
                              <Button 
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleSendOtp}
                                disabled={verifying}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-600 font-bold hover:bg-blue-50"
                              >
                                {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify"}
                              </Button>
                            )}
                            {profile?.phone_verified && (
                              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-green-500" />
                            )}
                          </div>
                          
                          {showOtpInput && (
                            <div className="mt-3 p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-3 animate-in slide-in-from-top-2 duration-300">
                              <p className="text-xs font-bold text-blue-600 uppercase tracking-widest text-center">Enter 6-Digit OTP</p>
                              <div className="flex justify-center">
                                <InputOTP maxLength={6} value={otp} onChange={setOtp} onComplete={handleVerifyOtp}>
                                  <InputOTPGroup>
                                    <InputOTPSlot index={0} />
                                    <InputOTPSlot index={1} />
                                    <InputOTPSlot index={2} />
                                  </InputOTPGroup>
                                  <InputOTPSeparator />
                                  <InputOTPGroup>
                                    <InputOTPSlot index={3} />
                                    <InputOTPSlot index={4} />
                                    <InputOTPSlot index={5} />
                                  </InputOTPGroup>
                                </InputOTP>
                              </div>
                              <Button 
                                type="button"
                                onClick={handleVerifyOtp} 
                                disabled={verifying || otp.length !== 6}
                                className="w-full bg-blue-600 rounded-xl font-bold"
                              >
                                {verifying ? "Verifying..." : "Confirm Code"}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                          <Label>Gender</Label>
                          <Select value={profile?.gender || ""} onValueChange={(val) => setProfile(prev => prev ? {...prev, gender: val as "male" | "female" | "other"} : null)}>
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
                          <Select value={String(profile?.year_of_study || "")} onValueChange={(val) => val && setProfile(prev => prev ? {...prev, year_of_study: parseInt(val)} : null)}>
                            <SelectTrigger className="h-12 rounded-xl">
                              <SelectValue placeholder="Year" />
                            </SelectTrigger>
                            <SelectContent>
                              {[1, 2, 3, 4, 5].map(y => (
                                <SelectItem key={y} value={String(y)}>{y}st Year</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Branch</Label>
                          <Input value={profile?.branch || ""} onChange={(e) => setProfile(prev => prev ? {...prev, branch: e.target.value} : null)} className="h-12 rounded-xl" />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>About You (Bio)</Label>
                        <Textarea 
                          className="min-h-[120px] rounded-2xl p-4 resize-none"
                          value={profile?.bio || ""}
                          onChange={(e) => setProfile(prev => prev ? {...prev, bio: e.target.value} : null)}
                        />
                      </div>

                      <div className="flex justify-end gap-4 pt-4">
                        {success && (
                          <div className="flex items-center gap-2 text-green-600 font-bold text-sm">
                            <CheckCircle2 className="h-4 w-4" /> Updated!
                          </div>
                        )}
                        <Button type="submit" disabled={saving} className="h-12 px-10 bg-blue-600 hover:bg-blue-700 rounded-2xl font-bold shadow-lg shadow-blue-100">
                          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                          Save Profile
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </form>
            </TabsContent>

            {/* ── FlatMate Profile Tab ── */}
            <TabsContent value="flatmate" className="animate-in slide-in-from-bottom-4 duration-500">
              <Card className="rounded-[32px] border-none shadow-sm overflow-hidden">
                <CardHeader className="bg-white border-b border-slate-50 p-8">
                  <CardTitle className="text-xl flex items-center gap-2">
                    <div className="bg-indigo-100 p-2 rounded-xl">
                      <Users className="h-5 w-5 text-indigo-600" />
                    </div>
                    My FlateMate Profile
                  </CardTitle>
                  <p className="text-slate-500 text-sm mt-1">
                    Toggle your profile on to appear in the <strong>FlateMates</strong> tab — let flat owners find <em>you</em>.
                  </p>
                </CardHeader>
                <CardContent className="p-8">
                  <form onSubmit={handleSaveFlatmate} className="space-y-6">
                    {/* Visibility toggle */}
                    <div className="flex items-center justify-between p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                      <div className="flex items-center gap-3">
                        {flatmateForm.is_visible
                          ? <Eye className="h-5 w-5 text-indigo-600" />
                          : <EyeOff className="h-5 w-5 text-slate-400" />}
                        <div>
                          <p className="font-bold text-slate-900 text-sm">
                            {flatmateForm.is_visible ? "Visible to others" : "Hidden from others"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {flatmateForm.is_visible
                              ? "Your profile appears in the FlateMates browse tab"
                              : "Turn on to show yourself as looking for a flat"}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={flatmateForm.is_visible}
                        onCheckedChange={(val) => setFlatmateForm((f) => ({ ...f, is_visible: val }))}
                      />
                    </div>

                    {/* Budget */}
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="fm_budget_min">Budget Min (₹)</Label>
                        <Input
                          id="fm_budget_min"
                          type="number"
                          placeholder="e.g. 4000"
                          value={flatmateForm.budget_min}
                          onChange={(e) => setFlatmateForm((f) => ({ ...f, budget_min: e.target.value }))}
                          className="h-12 rounded-xl"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="fm_budget_max">Budget Max (₹)</Label>
                        <Input
                          id="fm_budget_max"
                          type="number"
                          placeholder="e.g. 8000"
                          value={flatmateForm.budget_max}
                          onChange={(e) => setFlatmateForm((f) => ({ ...f, budget_max: e.target.value }))}
                          className="h-12 rounded-xl"
                        />
                      </div>
                    </div>

                    {/* Preferred areas */}
                    <div className="space-y-2">
                      <Label htmlFor="fm_areas">Preferred Areas <span className="text-slate-400 font-normal">(comma-separated)</span></Label>
                      <Input
                        id="fm_areas"
                        placeholder="e.g. Gota, Chandkheda, SG Road"
                        value={flatmateForm.preferred_areas}
                        onChange={(e) => setFlatmateForm((f) => ({ ...f, preferred_areas: e.target.value }))}
                        className="h-12 rounded-xl"
                      />
                    </div>

                    {/* Move-in + room type */}
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="fm_movein">Looking to Move In By</Label>
                        <Input
                          id="fm_movein"
                          type="date"
                          value={flatmateForm.move_in_date}
                          onChange={(e) => setFlatmateForm((f) => ({ ...f, move_in_date: e.target.value }))}
                          className="h-12 rounded-xl"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Room Type Preference</Label>
                        <Select
                          value={flatmateForm.room_type}
                          onValueChange={(val) => setFlatmateForm((f) => ({ ...f, room_type: val as string }))}
                        >
                          <SelectTrigger className="h-12 rounded-xl">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="private">Private Room</SelectItem>
                            <SelectItem value="shared">Shared Room</SelectItem>
                            <SelectItem value="any">Either</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Gender pref */}
                    <div className="space-y-2">
                      <Label>Flatmate Gender Preference</Label>
                      <Select
                        value={flatmateForm.gender_preference}
                        onValueChange={(val) => setFlatmateForm((f) => ({ ...f, gender_preference: val as string }))}
                      >
                        <SelectTrigger className="h-12 rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="any">Any</SelectItem>
                          <SelectItem value="male">Male Only</SelectItem>
                          <SelectItem value="female">Female Only</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Toggles */}
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <Label className="font-bold cursor-pointer">AC Preferred?</Label>
                        <Switch
                          checked={flatmateForm.has_ac}
                          onCheckedChange={(val) => setFlatmateForm((f) => ({ ...f, has_ac: val }))}
                        />
                      </div>
                      <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <Label className="font-bold cursor-pointer">Veg Only?</Label>
                        <Switch
                          checked={flatmateForm.veg_only}
                          onCheckedChange={(val) => setFlatmateForm((f) => ({ ...f, veg_only: val }))}
                        />
                      </div>
                    </div>

                    {/* About */}
                    <div className="space-y-2">
                      <Label htmlFor="fm_about">About You</Label>
                      <Textarea
                        id="fm_about"
                        placeholder="Tell potential flat owners about yourself — your routine, what you're looking for..."
                        className="min-h-[100px] rounded-2xl resize-none p-4"
                        value={flatmateForm.about}
                        onChange={(e) => setFlatmateForm((f) => ({ ...f, about: e.target.value }))}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={savingFlatmate}
                      className="h-12 px-8 bg-indigo-600 hover:bg-indigo-700 rounded-2xl font-bold shadow-lg shadow-indigo-200"
                    >
                      {savingFlatmate ? (
                        <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving…</>
                      ) : (
                        <><Save className="h-4 w-4 mr-2" /> Save FlateMate Profile</>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="listings" className="animate-in slide-in-from-bottom-4 duration-500">

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-slate-900">Your Listings</h2>
                  <div className="flex flex-wrap gap-3">
                    {process.env.NODE_ENV === "development" && (
                      <Button 
                        variant="outline" 
                        onClick={refreshSeedData} 
                        disabled={seeding}
                        className="rounded-2xl border-blue-200 text-blue-600 hover:bg-blue-50 font-bold"
                      >
                        {seeding ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <PlusCircle className="h-4 w-4 mr-2" />}
                        Seed Data
                      </Button>
                    )}
                    <Button 
                      onClick={() => router.push("/listings/new")} 
                      disabled={myListings.some((l: any) => l.is_active)}
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-2xl px-6 font-bold shadow-xl shadow-blue-200 transition-all hover:scale-[1.02] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <PlusCircle className="h-5 w-5" /> 
                      {myListings.some((l: any) => l.is_active) ? "Listing Active" : "Post New Listing"}
                    </Button>
                  </div>
                </div>

                {myListings.length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {myListings.map((listing: any) => (
                      <div key={listing.id} className="relative group">
                        <ListingCard listing={listing} />
                        {!listing.is_active && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <span className="bg-slate-700/80 text-white text-xs font-bold px-3 py-1 rounded-full">Paused</span>
                          </div>
                        )}
                        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <Button 
                            size="icon" 
                            variant="secondary" 
                            onClick={(e) => { e.preventDefault(); router.push(`/listings/${listing.id}/edit`); }}
                            className="h-8 w-8 rounded-lg bg-white/90 shadow-sm text-blue-600 hover:bg-white"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="secondary" 
                            onClick={(e) => { e.preventDefault(); handleToggleListing(listing.id, listing.is_active !== false); }}
                            className={`h-8 w-8 rounded-lg bg-white/90 shadow-sm hover:bg-white ${
                              listing.is_active === false ? "text-green-600" : "text-amber-600"
                            }`}
                            title={listing.is_active === false ? "Resume listing" : "Pause listing"}
                          >
                            {listing.is_active === false ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </Button>
                          <Button 
                            size="icon" 
                            variant="secondary" 
                            onClick={(e) => { e.preventDefault(); handleDeleteListing(listing.id); }}
                            className="h-8 w-8 rounded-lg bg-white/90 shadow-sm text-red-600 hover:bg-white"
                            title="Delete permanently"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-[32px] border-2 border-dashed border-slate-100 py-20 text-center">
                    <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <List className="h-10 w-10 text-slate-200" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">No listings yet</h3>
                    <p className="text-slate-400 mb-8 max-w-xs mx-auto">You haven't posted any flat or requirement yet. Get started now!</p>
                    <Button onClick={() => router.push("/listings/new")} className="bg-blue-600 rounded-xl font-bold h-12 px-8">
                      Post your first listing
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="bookmarks" className="animate-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-slate-900">Your Bookmarks</h2>
                </div>

                {myBookmarks.length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {myBookmarks.map((listing: any) => (
                      <div key={`bookmark-${listing.id}`} className="relative group">
                        <ListingCard listing={listing} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-[32px] border-2 border-dashed border-slate-100 py-20 text-center">
                    <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Bookmark className="h-10 w-10 text-slate-200" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">No bookmarks yet</h3>
                    <p className="text-slate-400 mb-8 max-w-xs mx-auto">Save listings to view them later here.</p>
                    <Button onClick={() => router.push("/listings")} className="bg-blue-600 rounded-xl font-bold h-12 px-8">
                      Browse Listings
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="support" className="animate-in zoom-in-95 duration-500">
              <Card className="rounded-[32px] border-none shadow-sm overflow-hidden bg-white">
                <div className="grid md:grid-cols-2">
                  <div className="p-12 flex flex-col justify-center space-y-6">
                    <div className="bg-blue-50 w-fit p-3 rounded-2xl">
                      <Heart className="h-8 w-8 text-blue-600" />
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 leading-tight">
                      Support <br/> the Project
                    </h2>
                    <p className="text-slate-500 font-medium leading-relaxed">
                      FlatMate Required is built by students, for students. If this platform helped you find a home, consider buying us a coffee! ☕
                    </p>
                    <div className="space-y-4 pt-4">
                      <div className="flex items-center gap-3 text-slate-700 font-bold">
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        100% Student-led project
                      </div>
                      <div className="flex items-center gap-3 text-slate-700 font-bold">
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        Free forever for Nirma students
                      </div>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-12 flex items-center justify-center">
                    <div className="bg-white p-6 rounded-[32px] shadow-2xl shadow-blue-100 border border-slate-100 text-center">
                      {/* Placeholder SVG QR Code */}
                      <svg width="240" height="240" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" className="mx-auto mb-6">
                        <rect width="240" height="240" rx="24" fill="white"/>
                        <path d="M40 40H80V80H40V40ZM160 40H200V80H160V40ZM40 160H80V200H40V160ZM60 60V180M180 60V80M60 180H80M160 180H200V200H160V180ZM120 40V200M40 120H200" stroke="#0F172A" strokeWidth="4" strokeLinecap="round"/>
                        <rect x="55" y="55" width="10" height="10" fill="#2563EB"/>
                        <rect x="175" y="55" width="10" height="10" fill="#2563EB"/>
                        <rect x="55" y="175" width="10" height="10" fill="#2563EB"/>
                        <rect x="115" y="115" width="10" height="10" fill="#2563EB"/>
                      </svg>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Scan with any UPI App</p>
                      <p className="font-bold text-slate-900">support@nirmauni</p>
                    </div>
                  </div>
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
        <div id="recaptcha-container" />
      </div>
    </ProtectedRoute>
  );
}
