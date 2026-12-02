import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navigation from "@/components/Navigation";
import MainContent from "@/components/MainContent";
import MobileBottomNav from "@/components/MobileBottomNav";
import BrowseSidebar from "@/components/BrowseSidebar";
import { useAuth } from "@/contexts/AuthContext";

const Index = () => {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();

  // Send first-time logged-in users through onboarding.
  // Strict false check — undefined/null means "still loading or unknown", don't redirect.
  useEffect(() => {
    if (loading) return;
    if (user && profile && profile.onboarding_completed === false) {
      navigate('/onboarding', { replace: true });
    }
  }, [user, profile, loading, navigate]);

  return (
    <div className="min-h-screen bg-background pb-40 lg:pb-0">
      <Navigation showSearch />
      <div className="flex flex-col lg:flex-row">
        {/* Sidebar only on desktop */}
        <div className="hidden lg:block">
          <BrowseSidebar />
        </div>
        <MainContent />
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default Index;
