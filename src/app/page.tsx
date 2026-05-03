"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/firebase";
import { LogOut, Home, Search, PlusCircle, User, MessageSquare } from "lucide-react";

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans">
      <main className="max-w-3xl w-full bg-white p-8 md:p-12 rounded-[32px] shadow-sm border border-slate-100 text-center space-y-10">
        
        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">
            FlatMate <span className="text-blue-600">Required</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium max-w-xl mx-auto leading-relaxed">
            A simple, secure platform to find flats and flatmates exclusively for Nirma University students.
          </p>
        </div>

        <div className="text-left space-y-6 bg-slate-50 p-8 rounded-3xl border border-slate-100">
          <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <User className="h-5 w-5 text-blue-600" /> How it works:
          </h2>
          
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">1</div>
            <div>
              <h3 className="font-bold text-slate-900">Sign in with Google</h3>
              <p className="text-slate-500 text-sm mt-1">You must use your official @nirmauni.ac.in email address.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">2</div>
            <div>
              <h3 className="font-bold text-slate-900">Verify your Phone Number</h3>
              <p className="text-slate-500 text-sm mt-1">Required only if you want to post a listing. We use OTP verification to keep the platform safe.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">3</div>
            <div>
              <h3 className="font-bold text-slate-900">Browse or Post</h3>
              <p className="text-slate-500 text-sm mt-1">Find the perfect flatmate or list your available space. Contact users directly via phone or WhatsApp.</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link href="/listings" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto h-14 px-8 text-lg bg-blue-600 hover:bg-blue-700 rounded-2xl shadow-xl shadow-blue-200 transition-all hover:scale-105 font-bold">
              <Search className="h-5 w-5 mr-2" />
              Browse Listings
            </Button>
          </Link>
          
          {user ? (
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto h-14 px-8 text-lg border-slate-200 hover:bg-slate-50 rounded-2xl transition-all font-bold text-slate-700">
                <Home className="h-5 w-5 mr-2" />
                Go to Dashboard
              </Button>
            </Link>
          ) : (
            <Link href="/login" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto h-14 px-8 text-lg border-slate-200 hover:bg-slate-50 rounded-2xl transition-all font-bold text-slate-700">
                <User className="h-5 w-5 mr-2" />
                Student Login
              </Button>
            </Link>
          )}
        </div>
      </main>

      <footer className="mt-12 text-center text-sm font-medium text-slate-400">
        © 2024 FlatMate Required — 100% Student-led Project
      </footer>
    </div>
  );
}
