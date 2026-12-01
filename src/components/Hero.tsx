import { Button } from "@/components/ui/button";
import { Play, Upload, Headphones } from "lucide-react";
import { useState } from "react";
import UploadModal from "./UploadModal";
import streamingImage from "@/assets/streaming-platform.jpg";

const Hero = () => {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-hero overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,hsl(var(--primary))_0%,transparent_50%),radial-gradient(circle_at_80%_20%,hsl(var(--accent))_0%,transparent_50%)] opacity-20"></div>
      
      {/* Main Content */}
      <div className="relative z-10 text-center max-w-6xl mx-auto px-6">
        <div className="mb-8">
          <h1 className="text-6xl md:text-8xl font-black mb-6 tracking-tight">
            <span className="text-gradient">Stream.</span>
            <br />
            <span className="text-music-text">Create.</span>
            <br />
            <span className="text-gradient">Connect.</span>
          </h1>
          <p className="text-xl md:text-2xl text-music-text-muted max-w-2xl mx-auto leading-relaxed">
            Stream unlimited music, discover emerging artists, and connect with creators worldwide. 
            Join the revolution in digital music streaming and artist discovery.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
          <Button size="lg" className="bg-gradient-primary hover:shadow-primary transition-smooth text-lg px-8 py-6 rounded-full">
            <Play className="mr-2 h-5 w-5" />
            Start Listening
          </Button>
          <Button 
            onClick={() => setIsUploadModalOpen(true)}
            variant="outline" 
            size="lg" 
            className="border-music-text-muted text-music-text hover:bg-music-card hover:border-primary transition-smooth text-lg px-8 py-6 rounded-full"
          >
            <Upload className="mr-2 h-5 w-5" />
            Upload Music
          </Button>
        </div>

        {/* Streaming Platform Image Box */}
        <div className="max-w-md mx-auto bg-music-card border border-border rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center justify-center mb-4">
            <img 
              src={streamingImage} 
              alt="Streaming Platform" 
              className="w-16 h-16 object-cover rounded-lg"
            />
          </div>
          <h3 className="text-lg font-semibold text-music-text mb-2 text-center">
            Your Music, Your Platform
          </h3>
          <p className="text-sm text-music-text-muted text-center mb-4">
            Join thousands of artists sharing their music with the world
          </p>
          <Button 
            onClick={() => setIsUploadModalOpen(true)}
            className="w-full bg-primary hover:bg-primary/80 transition-smooth"
          >
            <Upload className="mr-2 h-4 w-4" />
            Upload Now
          </Button>
        </div>
      </div>

      {/* Upload Modal */}
      <UploadModal 
        isOpen={isUploadModalOpen} 
        onClose={() => setIsUploadModalOpen(false)} 
      />

      {/* Floating Music Icons */}
      <div className="absolute inset-0 pointer-events-none">
        <Headphones className="absolute top-20 left-10 h-8 w-8 text-primary opacity-30 animate-pulse" />
        <Play className="absolute top-40 right-20 h-6 w-6 text-accent opacity-40 animate-bounce" />
        <Upload className="absolute bottom-32 left-20 h-7 w-7 text-primary opacity-25 animate-pulse" />
      </div>
    </div>
  );
};

export default Hero;