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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Image from "next/image";
import {
  User, List, Bookmark,
  Save, Loader2, CheckCircle2,
  ShieldCheck, Phone, PlusCircle, Trash2, Edit,
  EyeOff, Eye, Users
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ListingCard } from "@/components/listing-card";
import { useRouter } from "next/navigation";
import { UserProfile, Listing } from "@/types";
import { toast } from "sonner";

interface DashboardClientProps {
  initialProfile: UserProfile | null;
  initialListings: Listing[];
  initialBookmarks: Listing[];
}

export default function DashboardClient({ initialProfile, initialListings, initialBookmarks }: DashboardClientProps) {
  const { user: firebaseUser, logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);
  const [myListings, setMyListings] = useState<Listing[]>(initialListings);
  const [myBookmarks] = useState<Listing[]>(initialBookmarks);
  const [seeding, setSeeding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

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
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        toast.success("Sample data refreshed!");
        window.location.reload();
      } else {
        toast.error("Error: " + data.error);
      }
    } catch (err) {
      toast.error("Failed to connect to backend.");
    } finally {
      setSeeding(false);
    }
  };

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
        preferred_areas: flatmateForm.preferred_areas.split(",").map((s) => s.trim()).filter(Boolean),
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
        toast.success("FlatMate profile saved!");
      } else {
        const errorData = await res.json();
        toast.error(errorData.message || errorData.error || "Failed to save");
      }
    } catch (err: any) {
      toast.error("System error: " + err.message);
    } finally {
      setSavingFlatmate(false);
    }
  };

  const [saving, setSaving] = useState(false);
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
    recaptchaVerifier.current = new RecaptchaVerifier(auth, container, { size: "invisible" });
  };

  const handleSendOtp = async () => {
    if (!profile?.phone) return toast.error("Please enter a phone number first");
    setVerifying(true);
    try {
      initRecaptcha();
      const formattedPhone = profile.phone.startsWith("+") ? profile.phone : `+91${profile.phone}`;
      if (!auth.currentUser) throw new Error("User not authenticated.");
      const result = await linkWithPhoneNumber(auth.currentUser, formattedPhone, recaptchaVerifier.current);
      setConfirmationResult(result);
      setShowOtpInput(true);
    } catch (err: any) {
      toast.error(err.message);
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
        body: JSON.stringify({ idToken, profileData: { phoneVerified: true, phone: result.user.phoneNumber } }),
      });
      setProfile(prev => prev ? { ...prev, phone_verified: true, phone: result.user.phoneNumber || prev.phone } : null);
      setShowOtpInput(false);
      toast.success("Phone number verified!");
    } catch (err: any) {
      toast.error("Invalid OTP, please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const confirmDeleteListing = async () => {
    if (!deleteTarget) return;
    try {
      const idToken = await firebaseUser?.getIdToken();
      const res = await fetch(`/api/listings/${deleteTarget}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        setMyListings(prev => prev.filter((l: any) => l.id !== deleteTarget));
        toast.success("Listing deleted.");
      } else {
        const error = await res.json();
        toast.error("Failed to delete: " + (error.error || "Unknown error"));
      }
    } catch (err) {
      toast.error("Error deleting listing");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleToggleListing = async (listingId: string, currentlyActive: boolean) => {
    try {
      const idToken = await firebaseUser?.getIdToken();
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !currentlyActive }),
      });
      if (res.ok) {
        setMyListings(prev => prev.map((l: any) => l.id === listingId ? { ...l, is_active: !currentlyActive } : l));
        toast.success(currentlyActive ? "Listing paused." : "Listing resumed.");
      }
    } catch (err) {
      toast.error("Failed to update listing");
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const idToken = await firebaseUser?.getIdToken();
      const response = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify(profile),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update profile");
      }
      const updatedProfile = await response.json();
      setProfile(updatedProfile);
      toast.success("Profile saved!");
    } catch (error: any) {
      toast.error("Error saving profile: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background py-10">
        <div className="max-w-6xl mx-auto px-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground tracking-tight">Dashboard</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Manage your listings, profile and bookmarks</p>
            </div>
            <div className="flex items-center gap-3">
              {!profile?.phone_verified && (
                <div className="bg-amber-50 border border-amber-200 px-4 py-2.5 rounded-xl flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
                  <p className="text-sm text-amber-800 font-medium">Verify your phone to post listings</p>
                </div>
              )}
              <Button
                variant="outline"
                onClick={() => { logout(); router.push("/"); }}
                className="rounded-xl border-border text-muted-foreground font-medium hover:bg-muted h-10 px-5"
              >
                Sign Out
              </Button>
            </div>
          </div>

          <Tabs defaultValue="profile" className="space-y-6">
            <TabsList variant="line" className="border-b border-border w-full justify-start rounded-none h-auto pb-0 gap-0">
              <TabsTrigger value="profile" className="px-5 py-3 text-sm font-semibold rounded-none border-b-2 border-transparent data-active:border-primary data-active:text-primary text-muted-foreground gap-2">
                <User className="h-4 w-4" />
                My Profile
              </TabsTrigger>
              <TabsTrigger value="flatmate" className="px-5 py-3 text-sm font-semibold rounded-none border-b-2 border-transparent data-active:border-primary data-active:text-primary text-muted-foreground gap-2 relative">
                <Users className="h-4 w-4" />
                FlatMate
                {flatmateProfile?.is_visible && (
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />
                )}
              </TabsTrigger>
              <TabsTrigger value="listings" className="px-5 py-3 text-sm font-semibold rounded-none border-b-2 border-transparent data-active:border-primary data-active:text-primary text-muted-foreground gap-2">
                <List className="h-4 w-4" />
                My Listings
              </TabsTrigger>
              <TabsTrigger value="bookmarks" className="px-5 py-3 text-sm font-semibold rounded-none border-b-2 border-transparent data-active:border-primary data-active:text-primary text-muted-foreground gap-2">
                <Bookmark className="h-4 w-4" />
                Bookmarks
              </TabsTrigger>
            </TabsList>

            {/* ── Profile Tab ── */}
            <TabsContent value="profile">
              <form onSubmit={handleUpdateProfile} className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-1 space-y-4">
                  <Card className="rounded-xl border-border shadow-sm bg-white text-center flex flex-col items-center p-6">
                    <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary border-2 border-white shadow-md mb-3 overflow-hidden relative">
                      {profile?.avatar_url ? (
                        <Image src={profile.avatar_url} alt={profile.full_name} fill className="object-cover" />
                      ) : (
                        profile?.full_name?.charAt(0) || firebaseUser?.email?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">{profile?.full_name || "New User"}</h3>
                    <p className="text-sm text-muted-foreground truncate w-full mt-0.5">{firebaseUser?.email}</p>
                    <p className="text-xs text-muted-foreground font-medium mt-0.5">Nirma University</p>

                    <div className="mt-4 w-full space-y-2">
                      <div className="flex items-center justify-between px-3 py-2 bg-muted rounded-xl">
                        <span className="text-xs text-muted-foreground font-medium">Listings</span>
                        <span className="font-semibold text-foreground text-sm">{myListings.length}</span>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2 bg-muted rounded-xl">
                        <span className="text-xs text-muted-foreground font-medium">Identity</span>
                        <Badge className={profile?.phone_verified ? "bg-green-100 text-green-700 border-none" : "bg-red-100 text-red-700 border-none"}>
                          {profile?.phone_verified ? "Verified" : "Unverified"}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                </div>

                <div className="md:col-span-2 space-y-4">
                  <Card className="rounded-xl border-border shadow-sm">
                    <CardHeader className="px-6 pt-6 pb-0">
                      <CardTitle className="text-base font-semibold">Basic Information</CardTitle>
                      <CardDescription className="text-sm">Keep your profile up to date</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 space-y-5">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Full Name</Label>
                          <Input
                            value={profile?.full_name || ""}
                            onChange={(e) => setProfile(prev => prev ? {...prev, full_name: e.target.value} : null)}
                            className="h-10 rounded-xl"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Phone Number</Label>
                          <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              value={profile?.phone || ""}
                              onChange={(e) => setProfile(prev => prev ? {...prev, phone: e.target.value} : null)}
                              placeholder="94298 56124"
                              className="h-10 pl-9 rounded-xl"
                            />
                            {!profile?.phone_verified && !showOtpInput && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleSendOtp}
                                disabled={verifying}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-primary font-semibold hover:bg-primary/5 h-7 text-xs"
                              >
                                {verifying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Verify"}
                              </Button>
                            )}
                            {profile?.phone_verified && (
                              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
                            )}
                          </div>
                          {showOtpInput && (
                            <div className="mt-2 p-4 bg-primary/5 rounded-xl border border-primary/10 space-y-3">
                              <p className="text-xs font-semibold text-primary text-center">Enter 6-digit OTP</p>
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
                                className="w-full bg-primary rounded-xl font-semibold h-10"
                              >
                                {verifying ? "Verifying…" : "Confirm Code"}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Gender</Label>
                          <Select value={profile?.gender || ""} onValueChange={(val) => setProfile(prev => prev ? {...prev, gender: val as "male" | "female" | "other"} : null)}>
                            <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Year of Study</Label>
                          <Select value={String(profile?.year_of_study || "")} onValueChange={(val) => val && setProfile(prev => prev ? {...prev, year_of_study: parseInt(val)} : null)}>
                            <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Year" /></SelectTrigger>
                            <SelectContent>
                              {[1, 2, 3, 4, 5].map(y => (
                                <SelectItem key={y} value={String(y)}>{y}st Year</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Branch</Label>
                          <Input value={profile?.branch || ""} onChange={(e) => setProfile(prev => prev ? {...prev, branch: e.target.value} : null)} className="h-10 rounded-xl" />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">About You</Label>
                        <Textarea
                          className="min-h-[100px] rounded-xl p-3 resize-none"
                          value={profile?.bio || ""}
                          onChange={(e) => setProfile(prev => prev ? {...prev, bio: e.target.value} : null)}
                        />
                      </div>

                      <div className="flex justify-end pt-2">
                        <Button type="submit" disabled={saving} className="h-10 px-8 bg-primary hover:bg-primary/90 rounded-xl font-semibold shadow-sm">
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
            <TabsContent value="flatmate">
              <Card className="rounded-xl border-border shadow-sm overflow-hidden">
                <CardHeader className="bg-white border-b border-border px-6 py-5">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    My FlatMate Profile
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Toggle visibility on to appear in the FlatMates tab — let flat owners find you.
                  </p>
                </CardHeader>
                <CardContent className="p-6">
                  <form onSubmit={handleSaveFlatmate} className="space-y-5">
                    <div className="flex items-center justify-between p-4 bg-muted rounded-xl border border-border">
                      <div className="flex items-center gap-3">
                        {flatmateForm.is_visible ? <Eye className="h-4 w-4 text-primary" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
                        <div>
                          <p className="font-semibold text-foreground text-sm">
                            {flatmateForm.is_visible ? "Visible to others" : "Hidden from others"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {flatmateForm.is_visible ? "Your profile appears in the FlatMates browse tab" : "Turn on to show yourself as looking for a flat"}
                          </p>
                        </div>
                      </div>
                      <Switch checked={flatmateForm.is_visible} onCheckedChange={(val) => setFlatmateForm(f => ({ ...f, is_visible: val }))} />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Budget Min (₹)</Label>
                        <Input type="number" placeholder="e.g. 4000" value={flatmateForm.budget_min} onChange={(e) => setFlatmateForm(f => ({ ...f, budget_min: e.target.value }))} className="h-10 rounded-xl" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Budget Max (₹)</Label>
                        <Input type="number" placeholder="e.g. 8000" value={flatmateForm.budget_max} onChange={(e) => setFlatmateForm(f => ({ ...f, budget_max: e.target.value }))} className="h-10 rounded-xl" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Preferred Areas <span className="normal-case font-normal">(comma-separated)</span></Label>
                      <Input placeholder="e.g. Gota, Chandkheda, SG Road" value={flatmateForm.preferred_areas} onChange={(e) => setFlatmateForm(f => ({ ...f, preferred_areas: e.target.value }))} className="h-10 rounded-xl" />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Move In By</Label>
                        <Input type="date" value={flatmateForm.move_in_date} onChange={(e) => setFlatmateForm(f => ({ ...f, move_in_date: e.target.value }))} className="h-10 rounded-xl" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Room Type</Label>
                        <Select value={flatmateForm.room_type} onValueChange={(val) => val && setFlatmateForm(f => ({ ...f, room_type: val }))}>
                          <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="private">Private Room</SelectItem>
                            <SelectItem value="shared">Shared Room</SelectItem>
                            <SelectItem value="any">Either</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Flatmate Gender Preference</Label>
                      <Select value={flatmateForm.gender_preference} onValueChange={(val) => val && setFlatmateForm(f => ({ ...f, gender_preference: val }))}>
                        <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="any">Any</SelectItem>
                          <SelectItem value="male">Male Only</SelectItem>
                          <SelectItem value="female">Female Only</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3">
                      <div className="flex items-center justify-between p-3.5 bg-muted rounded-xl border border-border">
                        <Label className="font-medium text-sm cursor-pointer">AC Preferred?</Label>
                        <Switch checked={flatmateForm.has_ac} onCheckedChange={(val) => setFlatmateForm(f => ({ ...f, has_ac: val }))} />
                      </div>
                      <div className="flex items-center justify-between p-3.5 bg-muted rounded-xl border border-border">
                        <Label className="font-medium text-sm cursor-pointer">Veg Only?</Label>
                        <Switch checked={flatmateForm.veg_only} onCheckedChange={(val) => setFlatmateForm(f => ({ ...f, veg_only: val }))} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">About You</Label>
                      <Textarea placeholder="Tell potential flat owners about yourself…" className="min-h-[90px] rounded-xl resize-none p-3" value={flatmateForm.about} onChange={(e) => setFlatmateForm(f => ({ ...f, about: e.target.value }))} />
                    </div>

                    <Button type="submit" disabled={savingFlatmate} className="h-10 px-8 bg-primary hover:bg-primary/90 rounded-xl font-semibold shadow-sm">
                      {savingFlatmate ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving…</> : <><Save className="h-4 w-4 mr-2" />Save FlatMate Profile</>}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Listings Tab ── */}
            <TabsContent value="listings">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground">Your Listings</h2>
                  <div className="flex gap-2">
                    {process.env.NODE_ENV === "development" && (
                      <Button variant="outline" onClick={refreshSeedData} disabled={seeding} className="rounded-xl border-border text-muted-foreground font-medium">
                        {seeding ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <PlusCircle className="h-4 w-4 mr-2" />}
                        Seed Data
                      </Button>
                    )}
                    <Button
                      onClick={() => router.push("/listings/new/flat")}
                      disabled={myListings.some((l: any) => l.is_active)}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl px-5 font-semibold shadow-sm gap-2 disabled:opacity-50"
                    >
                      <PlusCircle className="h-4 w-4" />
                      {myListings.some((l: any) => l.is_active) ? "Listing Active" : "Post New Listing"}
                    </Button>
                  </div>
                </div>

                {myListings.length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {myListings.map((listing: any) => (
                      <div key={listing.id} className="relative group">
                        <ListingCard listing={listing} />
                        {!listing.is_active && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none rounded-xl">
                            <span className="bg-slate-700/80 text-white text-xs font-semibold px-3 py-1 rounded-full">Paused</span>
                          </div>
                        )}
                        <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <Button size="icon" variant="secondary" onClick={(e) => { e.preventDefault(); router.push(`/listings/${listing.id}/edit`); }} className="h-7 w-7 rounded-lg bg-white/95 shadow-sm text-primary hover:bg-white border border-border" title="Edit">
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="secondary" onClick={(e) => { e.preventDefault(); handleToggleListing(listing.id, listing.is_active !== false); }} className={`h-7 w-7 rounded-lg bg-white/95 shadow-sm hover:bg-white border border-border ${listing.is_active === false ? "text-green-600" : "text-amber-600"}`} title={listing.is_active === false ? "Resume listing" : "Pause listing"}>
                            {listing.is_active === false ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          </Button>
                          <Button size="icon" variant="secondary" onClick={(e) => { e.preventDefault(); setDeleteTarget(listing.id); }} className="h-7 w-7 rounded-lg bg-white/95 shadow-sm text-destructive hover:bg-white border border-border" title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border-2 border-dashed border-border py-20 text-center">
                    <p className="text-4xl mb-3">🏠</p>
                    <h3 className="text-lg font-semibold text-foreground mb-1">No listings yet</h3>
                    <p className="text-muted-foreground text-sm mb-6 max-w-xs mx-auto">You haven't posted any flat listing yet. Get started now!</p>
                    <Button onClick={() => router.push("/listings/new/flat")} className="bg-primary rounded-xl font-semibold h-10 px-7">Post your first listing</Button>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* ── Bookmarks Tab ── */}
            <TabsContent value="bookmarks">
              <div className="space-y-5">
                <h2 className="text-xl font-semibold text-foreground">Your Bookmarks</h2>
                {myBookmarks.length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {myBookmarks.map((listing: any) => (
                      <div key={`bookmark-${listing.id}`}>
                        <ListingCard listing={listing} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border-2 border-dashed border-border py-20 text-center">
                    <p className="text-4xl mb-3">🔖</p>
                    <h3 className="text-lg font-semibold text-foreground mb-1">No bookmarks yet</h3>
                    <p className="text-muted-foreground text-sm mb-6 max-w-xs mx-auto">Save listings to view them later here.</p>
                    <Button onClick={() => router.push("/listings")} className="bg-primary rounded-xl font-semibold h-10 px-7">Browse Listings</Button>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <div id="recaptcha-container" />

        {/* Delete confirmation dialog */}
        <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
          <AlertDialogContent className="rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
              <AlertDialogDescription>
                This action is permanent and cannot be undone. Consider pausing it instead.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDeleteListing} className="bg-destructive hover:bg-destructive/90 rounded-xl">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </ProtectedRoute>
  );
}
