import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, Music, FileAudio, Zap } from "lucide-react";

const UploadSection = () => {
  return (
    <div className="py-20 px-6 bg-gradient-hero">
      <div className="max-w-4xl mx-auto text-center">
        {/* Header */}
        <div className="mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-music-text mb-4">
            Share Your <span className="text-gradient">Sound</span>
          </h2>
          <p className="text-xl text-music-text-muted max-w-2xl mx-auto">
            Upload your tracks and reach millions of listeners worldwide. 
            Join thousands of artists already growing their fanbase on StreamFlow.
          </p>
        </div>

        {/* Upload Card */}
        <Card className="bg-music-card/50 backdrop-blur-sm border-border shadow-card p-8 mb-8">
          <div className="border-2 border-dashed border-border rounded-lg p-12 transition-smooth hover:border-primary hover:bg-music-card-hover/30">
            <div className="flex flex-col items-center space-y-4">
              <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center">
                <Upload className="h-8 w-8 text-white" />
              </div>
              <div className="text-center">
                <h3 className="text-xl font-semibold text-music-text mb-2">
                  Drag & Drop Your Music
                </h3>
                <p className="text-music-text-muted mb-4">
                  or click to browse your files
                </p>
                <Button className="bg-gradient-primary hover:shadow-primary transition-smooth">
                  <FileAudio className="mr-2 h-4 w-4" />
                  Choose Files
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-gradient-secondary rounded-lg flex items-center justify-center mx-auto mb-4">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <h4 className="font-semibold text-music-text mb-2">Instant Upload</h4>
            <p className="text-music-text-muted text-sm">
              Upload and share your tracks in seconds with our fast processing
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center mx-auto mb-4">
              <Music className="h-6 w-6 text-white" />
            </div>
            <h4 className="font-semibold text-music-text mb-2">High Quality</h4>
            <p className="text-music-text-muted text-sm">
              Preserve your audio quality with lossless streaming technology
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-gradient-secondary rounded-lg flex items-center justify-center mx-auto mb-4">
              <FileAudio className="h-6 w-6 text-white" />
            </div>
            <h4 className="font-semibold text-music-text mb-2">All Formats</h4>
            <p className="text-music-text-muted text-sm">
              Support for MP3, WAV, FLAC, and other popular audio formats
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadSection;