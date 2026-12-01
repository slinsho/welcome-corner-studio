const Footer = () => {
  return (
    <footer className="py-8 px-6 bg-music-card border-t border-border">
      <div className="max-w-7xl mx-auto text-center">
        <h2 className="text-4xl font-bold text-primary mb-8">Footer</h2>
        
        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="text-center">
            <div className="text-3xl font-bold text-primary mb-2">10M+</div>
            <div className="text-music-text-muted">Active Users</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-primary mb-2">500K+</div>
            <div className="text-music-text-muted">Artists</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-primary mb-2">2M+</div>
            <div className="text-music-text-muted">Tracks</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-primary mb-2">50M+</div>
            <div className="text-music-text-muted">Streams</div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;