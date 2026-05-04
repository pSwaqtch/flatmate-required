"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Search, PlusCircle, LayoutDashboard, LogOut, Menu, ChevronDown } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";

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
    { name: "Add Listing", href: "/post", icon: PlusCircle },
  ];

  const isActive = (href: string) => pathname === href;

  return (
    <nav className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <Link href="/" className="font-bold text-lg tracking-tight text-foreground hover:opacity-80 transition-opacity">
            FlatMate Required
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <Button
                  variant="ghost"
                  className={`rounded-xl px-4 gap-2 font-semibold text-sm transition-colors ${
                    isActive(link.href)
                      ? "text-primary bg-transparent border-b-2 border-primary rounded-none pb-0"
                      : "text-muted-foreground hover:text-foreground hover:bg-transparent"
                  }`}
                >
                  <link.icon className="h-4 w-4" />
                  {link.name}
                </Button>
              </Link>
            ))}

            <div className="w-px h-5 bg-border mx-2" />

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger render={<button className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-muted transition-colors" />} >
                    <div className="h-8 w-8 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm border border-border">
                      {user.photoURL ? (
                        <Image src={user.photoURL} alt={user.displayName || "User"} width={32} height={32} className="object-cover" />
                      ) : (
                        user.email?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 rounded-xl">
                  <DropdownMenuItem className="cursor-pointer" onClick={() => router.push("/dashboard")}>
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={handleSignOut} className="cursor-pointer">
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/auth">
                  <Button variant="ghost" className="font-semibold text-muted-foreground hover:text-foreground rounded-xl">
                    Sign In
                  </Button>
                </Link>
                <Link href="/auth?mode=signup">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold px-5 shadow-sm">
                    Join Now
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Hamburger */}
          <div className="md:hidden">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger render={<Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground" />}>
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] border-none p-0">
                <div className="flex flex-col h-full bg-white">
                  <SheetHeader className="p-6 border-b border-border text-left">
                    <SheetTitle className="font-bold tracking-tight text-foreground">FlatMate Required</SheetTitle>
                  </SheetHeader>

                  <div className="flex-1 overflow-y-auto p-4 space-y-1 pt-4">
                    {navLinks.map((link) => (
                      <Link key={link.href} href={link.href} onClick={() => setIsOpen(false)}>
                        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-semibold ${
                          isActive(link.href)
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}>
                          <link.icon className="h-4 w-4" />
                          {link.name}
                        </div>
                      </Link>
                    ))}

                    {user && (
                      <>
                        <div className="border-t border-border my-3" />
                        <Link href="/dashboard" onClick={() => setIsOpen(false)}>
                          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-semibold ${
                            isActive("/dashboard")
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          }`}>
                            <LayoutDashboard className="h-4 w-4" />
                            Dashboard
                          </div>
                        </Link>
                        <button
                          onClick={() => { handleSignOut(); setIsOpen(false); }}
                          className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-destructive hover:bg-red-50 transition-all text-sm font-semibold"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </button>
                      </>
                    )}
                  </div>

                  {!user && (
                    <div className="p-4 border-t border-border space-y-2">
                      <Link href="/auth" className="block" onClick={() => setIsOpen(false)}>
                        <Button variant="outline" className="w-full h-11 rounded-xl font-semibold border-border">Sign In</Button>
                      </Link>
                      <Link href="/auth?mode=signup" className="block" onClick={() => setIsOpen(false)}>
                        <Button className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold shadow-sm">
                          Join Now
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
}
