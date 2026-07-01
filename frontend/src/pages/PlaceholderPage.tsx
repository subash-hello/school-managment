import { useLocation, Link } from "react-router";
import { Hammer, ArrowLeft, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown for sidebar links that do not have a full screen built yet (avoids blank outlet). */
export default function PlaceholderPage() {
  const { pathname } = useLocation();
  const label = pathname.replace(/^\//, "").replace(/\//g, " → ") || "Page";

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] p-8 text-center animate-in fade-in zoom-in duration-500">
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-[#3ecf8e] opacity-20 blur-3xl rounded-full"></div>
        <div className="relative bg-white dark:bg-[#1c1c1c] p-6 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-2xl">
          <Hammer className="w-16 h-16 text-[#3ecf8e] animate-bounce-slow" />
        </div>
        <Rocket className="absolute -top-2 -right-2 w-8 h-8 text-amber-500 animate-pulse" />
      </div>

      <h1 className="text-4xl font-extrabold tracking-tight capitalize mb-4">
        {label}
      </h1>
      
      <div className="max-w-md mx-auto space-y-6">
        <p className="text-xl text-muted-foreground">
          We're currently building something amazing here. This module is part of our upcoming feature rollout.
        </p>
        
        <div className="bg-gray-50 dark:bg-[#1c1c1c] p-4 rounded-xl border border-dashed border-gray-200 dark:border-gray-800">
          <p className="text-sm font-medium text-gray-500 uppercase tracking-widest mb-2">Roadmap Status</p>
          <div className="w-full bg-gray-200 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
            <div className="bg-[#3ecf8e] h-full w-2/3 animate-pulse"></div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">65% Complete • Expected Q3 2025</p>
        </div>

        <div className="flex items-center justify-center gap-4">
          <Button variant="outline" asChild>
            <Link to="/dashboard">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
            </Link>
          </Button>
          <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" asChild>
            <Link to="/features">
              Explore Features
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
