"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/firebase";
import { LogOut, Home, Search, PlusCircle, User, MessageSquare } from "lucide-react";

export default function LandingPage() {
  const { user, loading } = useAuth();

  const handleLogout = async () => {
    await auth.signOut();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Premium Navbar */}
      <nav className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded-lg">
                <Home className="text-white h-5 w-5" />
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                FlatMate Required
              </span>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <Link href="/listings" className="text-slate-600 hover:text-blue-600 transition-colors font-medium">Browse</Link>
              <Link href="/about" className="text-slate-600 hover:text-blue-600 transition-colors font-medium">About</Link>
              <Link href="/donate" className="text-slate-600 hover:text-blue-600 transition-colors font-medium">Support Us</Link>
            </div>

            <div className="flex items-center gap-4">
              {loading ? (
                <div className="h-8 w-24 bg-slate-100 animate-pulse rounded-full" />
              ) : user ? (
                <div className="flex items-center gap-3">
                  <Link href="/dashboard">
                    <Button variant="ghost" size="sm" className="hidden sm:flex gap-2">
                      <User className="h-4 w-4" />
                      Dashboard
                    </Button>
                  </Link>
                  <Button onClick={handleLogout} variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50 gap-2">
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Logout</span>
                  </Button>
                </div>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost" size="sm" className="font-semibold text-slate-700">Login</Button>
                  </Link>
                  <Link href="/signup">
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-100">Sign Up</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative pt-20 pb-32 overflow-hidden bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center">
              <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight mb-6">
                Find your perfect <br />
                <span className="text-blue-600">Nirma Flatmate</span>
              </h1>
              <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
                The exclusive, secure platform for Nirma University students to find apartments and compatible flatmates.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/listings">
                  <Button className="h-14 px-8 text-lg bg-blue-600 hover:bg-blue-700 rounded-full shadow-lg shadow-blue-200 transition-all hover:scale-105 gap-2">
                    <Search className="h-5 w-5" />
                    Browse Listings
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline" className="h-14 px-8 text-lg border-slate-200 hover:bg-slate-50 rounded-full transition-all gap-2">
                    <PlusCircle className="h-5 w-5" />
                    Post a Listing
                  </Button>
                </Link>
              </div>

              <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="text-3xl font-bold text-blue-600 mb-1">500+</div>
                  <div className="text-sm text-slate-500 font-medium uppercase tracking-wider">Students</div>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="text-3xl font-bold text-blue-600 mb-1">120+</div>
                  <div className="text-sm text-slate-500 font-medium uppercase tracking-wider">Flats</div>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="text-3xl font-bold text-blue-600 mb-1">100%</div>
                  <div className="text-sm text-slate-500 font-medium uppercase tracking-wider">Verified</div>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="text-3xl font-bold text-blue-600 mb-1">0 cost</div>
                  <div className="text-sm text-slate-500 font-medium uppercase tracking-wider">No Broker</div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-[600px] h-[600px] bg-blue-50 rounded-full blur-3xl opacity-50" />
          <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-indigo-50 rounded-full blur-3xl opacity-50" />
        </section>

        {/* Features Section */}
        <section className="py-24 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-slate-900 mb-4">Why use FlatMate Required?</h2>
              <div className="h-1.5 w-20 bg-blue-600 mx-auto rounded-full" />
            </div>

            <div className="grid md:grid-cols-3 gap-12">
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                <div className="bg-blue-100 p-3 w-fit rounded-2xl mb-6">
                  <User className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Nirma Only</h3>
                <p className="text-slate-600 leading-relaxed">
                  Only students with a verified @nirmauni.ac.in email can access the platform, ensuring a safe and relevant community.
                </p>
              </div>

              <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                <div className="bg-indigo-100 p-3 w-fit rounded-2xl mb-6">
                  <MessageSquare className="h-6 w-6 text-indigo-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Direct Contact</h3>
                <p className="text-slate-600 leading-relaxed">
                  No middlemen or brokers. Contact students directly via WhatsApp or Phone once you're logged in.
                </p>
              </div>

              <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                <div className="bg-sky-100 p-3 w-fit rounded-2xl mb-6">
                  <Search className="h-6 w-6 text-sky-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Smart Filters</h3>
                <p className="text-slate-600 leading-relaxed">
                  Filter by rent, gender preference, distance from Nirma campus, and specific amenities like AC or Veg-only.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-500 font-medium">© 2024 FlatMate Required — Made for Nirma University</p>
        </div>
      </footer>
    </div>
  );
}
