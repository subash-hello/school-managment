import { createBrowserRouter } from "react-router"; // Keeping your requested import
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import AdminLogin from "@/pages/AdminLogin";
import TeacherLogin from "@/pages/TeacherLogin";
import StudentLogin from "@/pages/StudentLogin";
import Features from "@/pages/Features";
import PrivateRoutes from "@/pages/routes/PrivateRoutes";
import Dashboard from "@/pages/Dashboard";
import ActivitiesLog from "@/pages/ActivitiesLog";
import AcademicYear from "@/pages/settings/academic-year";
import UserManagementPage from "@/pages/users";
import Classes from "@/pages/academics/Classes";
import { Subjects } from "@/pages/academics/Subjects";
import Timetable from "@/pages/academics/Timetable";
import Exams from "@/pages/lms/Exams";
import Exam from "../lms/Exam";
import GeneralSettings from "@/pages/settings/general";
import PlaceholderPage from "@/pages/PlaceholderPage";
import Attendance from "@/pages/academics/Attendance";
import Books from "@/pages/library/Books";
import IssuedBooks from "@/pages/library/IssuedBooks";
import Assignments from "@/pages/lms/Assignments";
import Assignment from "@/pages/lms/Assignment";
import Materials from "@/pages/lms/Materials";
import Fees from "@/pages/finance/Fees";
import Expenses from "@/pages/finance/Expenses";
import SalaryPage from "@/pages/finance/Salary";
import Announcements from "@/pages/communication/Announcements";
import EventCalendar from "@/pages/calendar/EventCalendar";
import Grades from "@/pages/academics/Grades";
import Transport from "@/pages/transport/Transport";
import Hostel from "@/pages/hostel/Hostel";
import Behavior from "@/pages/behavior/Behavior";
import Visitors from "@/pages/security/Visitors";
import Inventory from "@/pages/inventory/Inventory";
import Certificates from "@/pages/academics/Certificates";
import PTM from "@/pages/ptm/PTM";

export const router = createBrowserRouter([
  {
    children: [
      // public routes
      { index: true, element: <Home /> },
      { path: "login", element: <Login /> },
      { path: "login/admin", element: <AdminLogin /> },
      { path: "login/teacher", element: <TeacherLogin /> },
      { path: "login/student", element: <StudentLogin /> },
      { path: "features", element: <Features /> },
      // protected routes would go here
      {
        element: <PrivateRoutes />, // Assuming PrivateRoutes is imported
        children: [
          { path: "dashboard", element: <Dashboard /> },
          { path: "activities-log", element: <ActivitiesLog /> },
          { path: "settings/academic-years", element: <AcademicYear /> },
          {
            path: "users/students",
            element: (
              <UserManagementPage
                role="student"
                title="Students"
                description="Manage student directory and class assignments."
              />
            ),
          },
          {
            path: "users/teachers",
            element: (
              <UserManagementPage
                role="teacher"
                title="Teachers"
                description="Manage teaching staff."
              />
            ),
          },
          {
            path: "users/parents",
            element: (
              <UserManagementPage
                role="parent"
                title="Parents"
                description="Manage Parents."
              />
            ),
          },
          {
            path: "users/admins",
            element: (
              <UserManagementPage
                role="admin"
                title="Admins"
                description="Manage Admins."
              />
            ),
          },
          {
            path: "classes",
            element: <Classes />,
          },
          {
            path: "subjects",
            element: <Subjects />,
          },
          {
            path: "timetable",
            element: <Timetable />,
          },
          {
            path: "lms/exams",
            element: <Exams />,
          },
          {
            path: "lms/exams/:id",
            element: <Exam />,
          },
          { path: "lms/assignments", element: <Assignments /> },
          { path: "lms/assignments/:id", element: <Assignment /> },
          { path: "lms/materials", element: <Materials /> },
          { path: "attendance", element: <Attendance /> },
          { path: "finance/fees", element: <Fees /> },
          { path: "finance/expenses", element: <Expenses /> },
          { path: "finance/salary", element: <SalaryPage /> },
          { path: "library/books", element: <Books /> },
          { path: "library/issued", element: <IssuedBooks /> },
          { path: "communication/announcements", element: <Announcements /> },
          { path: "calendar", element: <EventCalendar /> },
          { path: "academics/report-cards", element: <Grades /> },
          { path: "transport", element: <Transport /> },
          { path: "hostel", element: <Hostel /> },
          { path: "behavior", element: <Behavior /> },
          { path: "security/visitors", element: <Visitors /> },
          { path: "inventory", element: <Inventory /> },
          { path: "academics/certificates", element: <Certificates /> },
          { path: "ptm", element: <PTM /> },
          { path: "settings/general", element: <GeneralSettings /> },
          { path: "settings/roles", element: <PlaceholderPage /> },
        ],
      },
    ],
  },
]);
