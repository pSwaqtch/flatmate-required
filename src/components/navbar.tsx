"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { 
  Home, Search, PlusCircle, User, 
  LogOut, Menu, X, Sparkles, LayoutDashboard 
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useRouter, usePathname } from "next/navigation";
import { auth } from "@/lib/firebase";

export function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);

  const handleSignOut = async () => {
    await logout();
    router.push("/");
  };

  const navLinks = [
    { name: "Browse", href: "/listings", icon: Search },
    { name: "Post Ad", href: "/listings/new", icon: PlusCircle },
  ];

  const authenticatedLinks = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Profile", href: "/profile", icon: User },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-blue-600 p-1.5 rounded-xl group-hover:rotate-6 transition-transform">
              <Home className="h-5 w-5 text-white" />
            </div>
            <span className="font-black text-xl tracking-tighter text-slate-900">
              FlatMate<span className="text-blue-600">.</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <Button 
                  variant="ghost" 
                  className={`rounded-xl px-4 gap-2 font-bold ${pathname === link.href ? "text-blue-600 bg-blue-50" : "text-slate-600"}`}
                >
                  <link.icon className="h-4 w-4" />
                  {link.name}
                </Button>
              </Link>
            ))}
            
            <div className="w-px h-6 bg-slate-200 mx-2" />

            {user ? (
              <div className="flex items-center gap-2">
                <Link href="/dashboard">
                  <Button variant="ghost" className="rounded-xl px-4 gap-2 font-bold text-slate-600">
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Button>
                </Link>
                <Link href="/profile">
                  <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 font-bold border-2 border-white shadow-sm cursor-pointer hover:scale-105 transition-all">
                    {user.email?.charAt(0).toUpperCase()}
                  </div>
                </Link>
                <Button variant="ghost" size="icon" onClick={handleSignOut} className="text-slate-400 hover:text-red-500 rounded-xl">
                  <LogOut className="h-5 w-5" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" className="font-bold text-slate-600 rounded-xl">Login</Button>
                </Link>
                <Link href="/signup">
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold px-6 shadow-lg shadow-blue-100">
                    Join Now
                  </Button>
                </Link>
              </div>
            )}
          </div>

          <div className="md:hidden">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger render={<Button variant="ghost" size="icon" className="rounded-xl text-slate-600" />}>
                <Menu className="h-6 w-6" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px] border-none p-0">
                <div className="flex flex-col h-full bg-white">
                  <SheetHeader className="p-6 border-b border-slate-50 text-left">
                    <SheetTitle className="flex items-center gap-2">
                      <div className="bg-blue-600 p-1.5 rounded-xl">
                        <Home className="h-5 w-5 text-white" />
                      </div>
                      <span className="font-black tracking-tighter">FlatMate.</span>
                    </SheetTitle>
                  </SheetHeader>

                  <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-2">Navigation</p>
                      {navLinks.map((link) => (
                        <Link key={link.href} href={link.href} onClick={() => setIsOpen(false)}>
                          <div className={`flex items-center gap-3 p-4 rounded-2xl transition-all ${pathname === link.href ? "bg-blue-50 text-blue-600" : "hover:bg-slate-50 text-slate-600"}`}>
                            <link.icon className="h-5 w-5" />
                            <span className="font-bold">{link.name}</span>
                          </div>
                        </Link>
                      ))}
                    </div>

                    {user && (
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-2">Account</p>
                        {authenticatedLinks.map((link) => (
                          <Link key={link.href} href={link.href} onClick={() => setIsOpen(false)}>
                            <div className={`flex items-center gap-3 p-4 rounded-2xl transition-all ${pathname === link.href ? "bg-blue-50 text-blue-600" : "hover:bg-slate-50 text-slate-600"}`}>
                              <link.icon className="h-5 w-5" />
                              <span className="font-bold">{link.name}</span>
                            </div>
                          </Link>
                        ))}
                        <button 
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-3 p-4 rounded-2xl text-red-500 hover:bg-red-50 transition-all"
                        >
                          <LogOut className="h-5 w-5" />
                          <span className="font-bold">Sign Out</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {!user && (
                    <div className="p-6 border-t border-slate-50 space-y-3">
                      <Link href="/login" className="block" onClick={() => setIsOpen(false)}>
                        <Button variant="outline" className="w-full h-12 rounded-2xl font-bold border-slate-200">Login</Button>
                      </Link>
                      <Link href="/signup" className="block" onClick={() => setIsOpen(false)}>
                        <Button className="w-full h-12 bg-blue-600 hover:bg-blue-700 rounded-2xl font-bold shadow-lg shadow-blue-100">Join Now</Button>
                      </Link>
                    </div>
                  )}

                  <div className="p-8 mt-auto">
                    <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex items-start gap-3">
                      <Sparkles className="h-5 w-5 text-blue-600 shrink-0" />
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">
                        Join the fastest growing flatmate community for Nirma Students.
                      </p>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
}
