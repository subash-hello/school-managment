import { useState } from "react";
import Navbar from "@/components/home/Navbar";
import Footer from "@/components/home/Footer";
import {
  ShieldCheck,
  GraduationCap,
  Users,
  Banknote,
  Settings2,
  BrainCircuit,
  Calendar,
  BookOpen,
  ClipboardCheck,
  BarChart3,
  MessageSquare,
  Clock,
  Bus,
  Bell,
  Heart,
  Library,
  Trophy,
  Utensils,
  Home,
  FileText,
  UserCheck,
  Megaphone,
  Star,
  CheckCircle2,
} from "lucide-react";

const allFeatures = [
  {
    category: "Academic Management",
    tag: "academic",
    color: "emerald",
    gradient: "from-emerald-500/20 to-emerald-500/5",
    border: "border-emerald-500/30",
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-500",
    icon: <GraduationCap className="w-6 h-6" />,
    items: [
      { title: "Class Scheduling", desc: "Dynamic timetable management with conflict detection and auto-assignment.", icon: <Clock className="w-5 h-5" /> },
      { title: "Subject Tracking", desc: "Comprehensive subject and curriculum management across all classes.", icon: <BookOpen className="w-5 h-5" /> },
      { title: "Attendance", desc: "Real-time attendance tracking with automated parent notifications.", icon: <ClipboardCheck className="w-5 h-5" /> },
      { title: "Report Cards", desc: "Automated progress reports and grade cards with custom templates.", icon: <FileText className="w-5 h-5" /> },
    ],
  },
  {
    category: "Learning Management (LMS)",
    tag: "lms",
    color: "blue",
    gradient: "from-blue-500/20 to-blue-500/5",
    border: "border-blue-500/30",
    iconBg: "bg-blue-500/10",
    iconColor: "text-blue-500",
    icon: <BookOpen className="w-6 h-6" />,
    items: [
      { title: "Online Exams", desc: "Secure digital examinations with automated grading and anti-cheat tools.", icon: <ClipboardCheck className="w-5 h-5" /> },
      { title: "Study Materials", desc: "Centralized repository for course resources, PDFs, and videos.", icon: <BookOpen className="w-5 h-5" /> },
      { title: "Assignments", desc: "Digital submission and feedback system for all coursework.", icon: <MessageSquare className="w-5 h-5" /> },
      { title: "Homework Portal", desc: "Track and manage homework assignments with due-date reminders.", icon: <FileText className="w-5 h-5" /> },
    ],
  },
  {
    category: "Administrative Control",
    tag: "admin",
    color: "purple",
    gradient: "from-purple-500/20 to-purple-500/5",
    border: "border-purple-500/30",
    iconBg: "bg-purple-500/10",
    iconColor: "text-purple-500",
    icon: <ShieldCheck className="w-6 h-6" />,
    items: [
      { title: "User Management", desc: "Granular control over students, teachers, parents, and admins.", icon: <Users className="w-5 h-5" /> },
      { title: "Finance & Fees", desc: "Automated fee collection, invoicing, and expense tracking.", icon: <Banknote className="w-5 h-5" /> },
      { title: "System Configuration", desc: "Fine-tune school settings, academic years, and permissions.", icon: <Settings2 className="w-5 h-5" /> },
      { title: "Staff Management", desc: "Manage staff profiles, roles, leaves, and payroll in one place.", icon: <UserCheck className="w-5 h-5" /> },
    ],
  },
  {
    category: "AI & Intelligence",
    tag: "ai",
    color: "amber",
    gradient: "from-amber-500/20 to-amber-500/5",
    border: "border-amber-500/30",
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-500",
    icon: <BrainCircuit className="w-6 h-6" />,
    items: [
      { title: "AI Exam Generator", desc: "Generate custom exams from syllabus content using AI instantly.", icon: <BrainCircuit className="w-5 h-5" /> },
      { title: "Analytics Dashboard", desc: "Data-driven decision making with visual performance reports.", icon: <BarChart3 className="w-5 h-5" /> },
      { title: "Smart Timetable", desc: "AI-powered scheduling that avoids conflicts and optimises rooms.", icon: <Calendar className="w-5 h-5" /> },
      { title: "Performance Insights", desc: "Personalised academic analysis and improvement recommendations.", icon: <Star className="w-5 h-5" /> },
    ],
  },
  {
    category: "Parent & Communication",
    tag: "communication",
    color: "pink",
    gradient: "from-pink-500/20 to-pink-500/5",
    border: "border-pink-500/30",
    iconBg: "bg-pink-500/10",
    iconColor: "text-pink-500",
    icon: <MessageSquare className="w-6 h-6" />,
    items: [
      { title: "Parent Portal", desc: "Dedicated portal for parents to monitor progress, attendance, and fees.", icon: <Home className="w-5 h-5" /> },
      { title: "Smart Notifications", desc: "Instant alerts via app, SMS, and email for important events.", icon: <Bell className="w-5 h-5" /> },
      { title: "Announcements", desc: "Broadcast notices to specific classes, parents, or all users.", icon: <Megaphone className="w-5 h-5" /> },
      { title: "Teacher-Parent Chat", desc: "Secure messaging between teachers and parents within the platform.", icon: <MessageSquare className="w-5 h-5" /> },
    ],
  },
  {
    category: "School Operations",
    tag: "operations",
    color: "cyan",
    gradient: "from-cyan-500/20 to-cyan-500/5",
    border: "border-cyan-500/30",
    iconBg: "bg-cyan-500/10",
    iconColor: "text-cyan-500",
    icon: <Settings2 className="w-6 h-6" />,
    items: [
      { title: "Transport Tracking", desc: "Live GPS tracking of school buses with route management.", icon: <Bus className="w-5 h-5" /> },
      { title: "Library Management", desc: "Book inventory, issue/return tracking, and digital catalogue.", icon: <Library className="w-5 h-5" /> },
      { title: "Canteen Management", desc: "Digital menu, pre-orders, and meal tracking for students.", icon: <Utensils className="w-5 h-5" /> },
      { title: "Hostel Management", desc: "Room allocation, warden records, and boarding fee management.", icon: <Home className="w-5 h-5" /> },
    ],
  },
  {
    category: "Health & Wellness",
    tag: "health",
    color: "rose",
    gradient: "from-rose-500/20 to-rose-500/5",
    border: "border-rose-500/30",
    iconBg: "bg-rose-500/10",
    iconColor: "text-rose-500",
    icon: <Heart className="w-6 h-6" />,
    items: [
      { title: "Health Records", desc: "Maintain medical histories, vaccinations, and health checkups.", icon: <Heart className="w-5 h-5" /> },
      { title: "Incident Reports", desc: "Log and track student health incidents with nurse notes.", icon: <FileText className="w-5 h-5" /> },
      { title: "Mental Wellness", desc: "Counselling session scheduling and student well-being tracking.", icon: <UserCheck className="w-5 h-5" /> },
      { title: "Allergy Alerts", desc: "Critical allergy and medication alerts visible to all staff.", icon: <Bell className="w-5 h-5" /> },
    ],
  },
  {
    category: "Events & Activities",
    tag: "events",
    color: "orange",
    gradient: "from-orange-500/20 to-orange-500/5",
    border: "border-orange-500/30",
    iconBg: "bg-orange-500/10",
    iconColor: "text-orange-500",
    icon: <Trophy className="w-6 h-6" />,
    items: [
      { title: "Event Management", desc: "Plan, schedule, and manage school events, sports days, and fairs.", icon: <Calendar className="w-5 h-5" /> },
      { title: "Sports & Clubs", desc: "Track extracurricular activities, team rosters, and achievements.", icon: <Trophy className="w-5 h-5" /> },
      { title: "Certificates", desc: "Auto-generate participation and achievement certificates.", icon: <Star className="w-5 h-5" /> },
      { title: "Gallery", desc: "Shared media gallery for school events accessible to all.", icon: <BookOpen className="w-5 h-5" /> },
    ],
  },
];

const tabs = [
  { label: "All", value: "all" },
  { label: "Academic", value: "academic" },
  { label: "LMS", value: "lms" },
  { label: "Admin", value: "admin" },
  { label: "AI", value: "ai" },
  { label: "Communication", value: "communication" },
  { label: "Operations", value: "operations" },
  { label: "Health", value: "health" },
  { label: "Events", value: "events" },
];

const stats = [
  { value: "40+", label: "Powerful Features" },
  { value: "8", label: "Core Modules" },
  { value: "99.9%", label: "Uptime SLA" },
  { value: "24/7", label: "Support" },
];

const colorMap: Record<string, string> = {
  emerald: "text-emerald-500",
  blue: "text-blue-500",
  purple: "text-purple-500",
  amber: "text-amber-500",
  pink: "text-pink-500",
  cyan: "text-cyan-500",
  rose: "text-rose-500",
  orange: "text-orange-500",
};

const Features = () => {
  const [activeTab, setActiveTab] = useState("all");

  const filtered =
    activeTab === "all"
      ? allFeatures
      : allFeatures.filter((f) => f.tag === activeTab);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0a]">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="pt-36 pb-20 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-[#3ecf8e]/10 blur-[120px] rounded-full" />
          </div>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
            <span className="inline-flex items-center gap-2 bg-[#3ecf8e]/10 text-[#3ecf8e] text-sm font-semibold px-4 py-1.5 rounded-full border border-[#3ecf8e]/20 mb-6">
              <CheckCircle2 className="w-4 h-4" />
              Everything your school needs
            </span>
            <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight">
              Explore{" "}
              <span className="text-[#3ecf8e]">Edunexus</span>
              <br />Features
            </h1>
            <p className="mt-6 text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
              A complete school management ecosystem — from academics and AI to
              health, transport, and parent communication.
            </p>
          </div>
        </section>

        {/* Stats Banner */}
        <section className="py-10 border-y border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-[#111]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              {stats.map((s, i) => (
                <div key={i}>
                  <p className="text-4xl font-extrabold text-[#3ecf8e]">{s.value}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Filter Tabs */}
        <section className="pt-16 pb-4">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap gap-2 justify-center">
              {tabs.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={`px-5 py-2 rounded-full text-sm font-semibold border transition-all duration-200 ${
                    activeTab === tab.value
                      ? "bg-[#3ecf8e] text-black border-[#3ecf8e] shadow-lg shadow-[#3ecf8e]/20"
                      : "bg-transparent text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-[#3ecf8e]/50 hover:text-[#3ecf8e]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {filtered.map((section, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl border ${section.border} bg-gradient-to-br ${section.gradient} p-6 hover:shadow-xl transition-all duration-300 group`}
                >
                  {/* Category Header */}
                  <div className="flex items-center gap-3 mb-6">
                    <div className={`p-2.5 rounded-xl ${section.iconBg} ${colorMap[section.color]}`}>
                      {section.icon}
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      {section.category}
                    </h2>
                  </div>

                  {/* Items */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {section.items.map((item, iIdx) => (
                      <div
                        key={iIdx}
                        className="flex items-start gap-3 bg-white/60 dark:bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/40 dark:border-white/10 hover:border-[#3ecf8e]/40 transition-all duration-200 group/item"
                      >
                        <div className={`mt-0.5 shrink-0 ${colorMap[section.color]}`}>
                          {item.icon}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white text-sm group-hover/item:text-[#3ecf8e] transition-colors">
                            {item.title}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#3ecf8e]/20 via-[#3ecf8e]/5 to-transparent border border-[#3ecf8e]/20 p-12 md:p-16 text-center">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#3ecf8e] to-transparent" />
              <h3 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-4">
                Ready to transform your school?
              </h3>
              <p className="text-lg text-gray-500 dark:text-gray-400 mb-8 max-w-xl mx-auto">
                Join schools already using Edunexus to streamline operations and
                elevate every student's learning experience.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <a
                  href="/login"
                  className="bg-[#3ecf8e] text-black px-8 py-3.5 rounded-xl font-bold hover:bg-[#34b27b] transition-all hover:scale-105 shadow-lg shadow-[#3ecf8e]/20"
                >
                  Get Started Free
                </a>
                <a
                  href="mailto:admissions@edunexus.edu"
                  className="bg-transparent border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white px-8 py-3.5 rounded-xl font-bold hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
                >
                  Contact Sales
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Features;
