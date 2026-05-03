"use client";

import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Mail, Calendar, BookOpen } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <ProtectedRoute>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-3xl font-bold text-slate-900 mb-8">Dashboard</h1>
        
        <div className="grid md:grid-cols-3 gap-8">
          <Card className="md:col-span-1">
            <CardHeader>
              <CardTitle className="text-xl">Profile Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-slate-600">
                <User className="h-5 w-5 text-blue-600" />
                <span>{user?.displayName || "N/A"}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Mail className="h-5 w-5 text-blue-600" />
                <span className="truncate">{user?.email}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Calendar className="h-5 w-5 text-blue-600" />
                <span>Joined: {user?.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : "N/A"}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-xl">Your Listings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 font-medium">You haven't posted any listings yet.</p>
                <button className="mt-4 text-blue-600 font-semibold hover:underline">
                  Create your first listing
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ProtectedRoute>
  );
}
