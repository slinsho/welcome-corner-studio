import { Button } from "@/components/ui/button";
import { Home, TrendingUp, Music, Compass, BarChart3, Clock, Shuffle, Swords, Activity, Handshake, Radio } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const BrowseSidebar = () => {
  const location = useLocation();
  
  const menuItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Compass, label: "Browse", path: "/browse" },
    { icon: BarChart3, label: "Top Charts", path: "/charts" },
    { icon: Clock, label: "Recently Played", path: "/history" },
    { icon: Shuffle, label: "Daily Mixes", path: "/daily-mixes" },
    { icon: Swords, label: "Battle Arena", path: "/battles" },
    { icon: Activity, label: "Activity Feed", path: "/feed" },
    { icon: Handshake, label: "Collaborations", path: "/collabs" },
    { icon: Radio, label: "Listening Rooms", path: "/rooms" },
    { icon: Music, label: "Your Library", path: "/profile" },
  ];

  return (
    <div className="w-64 lg:w-72 min-h-screen bg-music-card border-r border-border p-4 lg:p-6 hidden lg:block">
      <h2 className="text-xl lg:text-2xl font-bold text-primary mb-6 lg:mb-8 px-2">Browse</h2>
      
      <div className="space-y-1">
        {menuItems.map((item, index) => {
          const isActive = location.pathname === item.path;
          return (
            <Link key={index} to={item.path}>
              <Button
                variant="ghost"
                className={`w-full justify-start text-left px-3 lg:px-4 py-2.5 lg:py-3 rounded-lg transition-smooth text-sm lg:text-base ${
                  isActive
                    ? 'bg-gradient-primary text-white hover:opacity-90' 
                    : 'text-music-text hover:bg-music-card-hover hover:text-primary'
                }`}
              >
                <item.icon className="h-4 w-4 lg:h-5 lg:w-5 mr-2 lg:mr-3" />
                {item.label}
              </Button>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default BrowseSidebar;