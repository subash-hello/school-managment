import { useAuth } from "@/hooks/AuthProvider";
import { GraduationCap, BookOpenText, ShieldCheck, School } from "lucide-react";
import { Link, Navigate } from "react-router";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const Login = () => {
  const { user, loading } = useAuth();
  if (user && !loading) {
    return <Navigate to="/dashboard" />;
  }

  const portals = [
    {
      title: "Student",
      description: "Access your courses, exams, and grades",
      icon: <GraduationCap className="h-8 w-8 text-blue-500" />,
      link: "/login/student",
      color: "hover:border-blue-500/50 hover:bg-blue-50/50 dark:hover:bg-blue-900/10",
    },
    {
      title: "Teacher",
      description: "Manage classes, subjects, and students",
      icon: <BookOpenText className="h-8 w-8 text-green-500" />,
      link: "/login/teacher",
      color: "hover:border-green-500/50 hover:bg-green-50/50 dark:hover:bg-green-900/10",
    },
    {
      title: "Administrator",
      description: "Full system control and configuration",
      icon: <ShieldCheck className="h-8 w-8 text-purple-500" />,
      link: "/login/admin",
      color: "hover:border-purple-500/50 hover:bg-purple-50/50 dark:hover:bg-purple-900/10",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-zinc-950 p-6">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-2xl mb-4">
            <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
              <School className="size-6" />
            </div>
            Edunexus.
          </Link>
          <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">
            Welcome to Edunexus
          </h1>
          <p className="text-xl text-muted-foreground">
            Select your portal to continue
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {portals.map((portal) => (
            <Link key={portal.title} to={portal.link} className="block transition-all duration-300 transform hover:-translate-y-1">
              <Card className={`h-full border-2 transition-colors duration-300 ${portal.color}`}>
                <CardHeader className="text-center">
                  <div className="mx-auto mb-4 p-3 bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800">
                    {portal.icon}
                  </div>
                  <CardTitle className="text-2xl">{portal.title}</CardTitle>
                  <CardDescription className="text-sm mt-2">
                    {portal.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                  <div className="inline-flex items-center text-sm font-semibold text-primary">
                    Login as {portal.title} →
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="text-center text-sm text-muted-foreground mt-8">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </div>
      </div>
    </div>
  );
};

export default Login;
