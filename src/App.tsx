import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import RequireAuth from "@/components/RequireAuth";
import Index from "./pages/Index.tsx";
import Register from "./pages/Register.tsx";
import NotFound from "./pages/NotFound.tsx";
import Attendance from "./pages/Attendance.tsx";
import Lesson from "./pages/Lesson.tsx";
import Grades from "./pages/Grades.tsx";
import Admin from "./pages/Admin.tsx";
import ReportCard from "./pages/ReportCard.tsx";
import Login from "./pages/Login.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/cadastro" element={<Register />} />
            <Route path="/ponto" element={<Attendance />} />
            <Route path="/aula" element={<RequireAuth roles={["school_admin", "professor"]}><Lesson /></RequireAuth>} />
            <Route path="/notas" element={<RequireAuth roles={["school_admin", "professor"]}><Grades /></RequireAuth>} />
            <Route path="/boletim" element={<RequireAuth roles={["school_admin", "professor"]}><ReportCard /></RequireAuth>} />
            <Route path="/admin" element={<RequireAuth roles={["school_admin"]}><Admin /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
