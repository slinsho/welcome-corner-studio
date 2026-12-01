import TrackCard from "./TrackCard";
import { Button } from "@/components/ui/button";
import { TrendingUp, Star, Zap } from "lucide-react";

const FeaturedSection = () => {
  const trendingTracks = [
    { title: "Midnight Vibes", artist: "Alex Rivera", duration: "3:45", plays: "2.1M" },
    { title: "Neon Dreams", artist: "Luna Park", duration: "4:12", plays: "1.8M" },
    { title: "City Lights", artist: "Metro Sound", duration: "3:28", plays: "1.5M" },
    { title: "Digital Love", artist: "Cyber Soul", duration: "4:03", plays: "1.2M" },
    { title: "Ocean Waves", artist: "Calm Collective", duration: "5:15", plays: "980K" },
    { title: "Thunder Storm", artist: "Electric Minds", duration: "3:52", plays: "890K" },
  ];

  const newReleases = [
    { title: "Fresh Start", artist: "Morning Glory", duration: "3:33", plays: "245K" },
    { title: "Sunset Boulevard", artist: "Golden Hour", duration: "4:21", plays: "189K" },
    { title: "Midnight Express", artist: "Night Rider", duration: "3:47", plays: "156K" },
    { title: "Crystal Clear", artist: "Pure Sounds", duration: "4:08", plays: "134K" },
  ];

  return (
    <div className="py-20 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Trending Section */}
        <div className="mb-16">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-primary rounded-lg flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-music-text">Trending Now</h2>
                <p className="text-music-text-muted">The hottest tracks everyone's listening to</p>
              </div>
            </div>
            <Button variant="outline" className="border-music-text-muted text-music-text hover:bg-music-card hover:border-primary transition-smooth">
              View All
            </Button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
            {trendingTracks.map((track, index) => (
              <TrackCard key={index} {...track} />
            ))}
          </div>
        </div>

        {/* New Releases Section */}
        <div className="mb-16">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-secondary rounded-lg flex items-center justify-center">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-music-text">New Releases</h2>
                <p className="text-music-text-muted">Fresh tracks from upcoming artists</p>
              </div>
            </div>
            <Button variant="outline" className="border-music-text-muted text-music-text hover:bg-music-card hover:border-primary transition-smooth">
              View All
            </Button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newReleases.map((track, index) => (
              <TrackCard key={index} {...track} />
            ))}
          </div>
        </div>

        {/* Featured Artists Section */}
        <div>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-primary rounded-lg flex items-center justify-center">
                <Star className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-music-text">Featured Artists</h2>
                <p className="text-music-text-muted">Discover the artists shaping the future of music</p>
              </div>
            </div>
            <Button variant="outline" className="border-music-text-muted text-music-text hover:bg-music-card hover:border-primary transition-smooth">
              View All
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {["Alex Rivera", "Luna Park", "Metro Sound", "Cyber Soul"].map((artist, index) => (
              <div key={index} className="bg-music-card hover:bg-music-card-hover border border-border rounded-lg p-6 text-center transition-smooth shadow-card group cursor-pointer">
                <div className="w-20 h-20 bg-gradient-secondary rounded-full mx-auto mb-4 flex items-center justify-center text-2xl font-bold text-white">
                  {artist.split(' ').map(n => n[0]).join('')}
                </div>
                <h3 className="font-semibold text-music-text mb-2">{artist}</h3>
                <p className="text-music-text-muted text-sm mb-4">Electronic • Hip-Hop</p>
                <Button size="sm" className="bg-gradient-primary hover:shadow-primary transition-smooth opacity-0 group-hover:opacity-100">
                  Follow
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeaturedSection;