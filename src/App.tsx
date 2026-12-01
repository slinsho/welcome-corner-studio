import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { AudioProvider } from "@/contexts/AudioContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import NowPlayingBar from "@/components/NowPlayingBar";
import InstallPromptBanner from "@/components/InstallPromptBanner";
import PWAUpdatePrompt from "@/components/PWAUpdatePrompt";
import SplashScreen from "@/components/SplashScreen";
import { useState, lazy, Suspense } from "react";
import Index from "./pages/Index";

// Lazy-load all non-critical routes to dramatically shrink initial bundle
const Profile = lazy(() => import("./pages/Profile"));
const SongPlay = lazy(() => import("./pages/SongPlay"));
const Downloads = lazy(() => import("./pages/Downloads"));
const Browse = lazy(() => import("./pages/Browse"));
const Charts = lazy(() => import("./pages/Charts"));
const TopSongs = lazy(() => import("./pages/TopSongs"));
const NewReleases = lazy(() => import("./pages/NewReleases"));
const TopAlbums = lazy(() => import("./pages/TopAlbums"));
const TopPlaylists = lazy(() => import("./pages/TopPlaylists"));
const TopArtists = lazy(() => import("./pages/TopArtists"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const PlaylistDetail = lazy(() => import("./pages/PlaylistDetail"));
const AlbumDetail = lazy(() => import("./pages/AlbumDetail"));
const Notifications = lazy(() => import("./pages/Notifications"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminSongs = lazy(() => import("./pages/admin/AdminSongs"));
const AdminAlbums = lazy(() => import("./pages/admin/AdminAlbums"));
const AdminPlaylists = lazy(() => import("./pages/admin/AdminPlaylists"));
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminCoins = lazy(() => import("./pages/admin/AdminCoins"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminPromotions = lazy(() => import("./pages/admin/AdminPromotions"));
const AdminHeroBanner = lazy(() => import("./pages/admin/AdminHeroBanner"));
const AdminDiscover = lazy(() => import("./pages/admin/AdminDiscover"));
const AdminBattles = lazy(() => import("./pages/admin/AdminBattles"));
const CreatorLayout = lazy(() => import("./pages/creator/CreatorLayout"));
const CreatorDashboard = lazy(() => import("./pages/creator/CreatorDashboard"));
const CreatorSongs = lazy(() => import("./pages/creator/CreatorSongs"));
const CreatorCoins = lazy(() => import("./pages/creator/CreatorCoins"));
const CreatorAlbums = lazy(() => import("./pages/creator/CreatorAlbums"));
const CreatorPlaylists = lazy(() => import("./pages/creator/CreatorPlaylists"));
const CreatorPromotions = lazy(() => import("./pages/creator/CreatorPromotions"));
const CreatorPromoteSong = lazy(() => import("./pages/creator/CreatorPromoteSong"));
const CreatorSupporters = lazy(() => import("./pages/creator/CreatorSupporters"));
const CreatorAnalytics = lazy(() => import("./pages/creator/CreatorAnalytics"));
const CreatorSocial = lazy(() => import("./pages/creator/CreatorSocial"));
const ListenHistory = lazy(() => import("./pages/ListenHistory"));
const DailyMixes = lazy(() => import("./pages/DailyMixes"));
const Settings = lazy(() => import("./pages/Settings"));
const Login = lazy(() => import("./pages/Login"));
const Followers = lazy(() => import("./pages/Followers"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Battles = lazy(() => import("./pages/Battles"));
const ActivityFeed = lazy(() => import("./pages/ActivityFeed"));
const Collaborations = lazy(() => import("./pages/Collaborations"));
const FanClub = lazy(() => import("./pages/FanClub"));
const ListeningRooms = lazy(() => import("./pages/ListeningRooms"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Wallet = lazy(() => import("./pages/Wallet"));
const CreatorVerify = lazy(() => import("./pages/creator/CreatorVerify"));
const LibTube = lazy(() => import("./pages/LibTube"));
const LibTubeUpload = lazy(() => import("./pages/LibTubeUpload"));
const LibTubeVideo = lazy(() => import("./pages/LibTubeVideo"));
const LibTubeShorts = lazy(() => import("./pages/LibTubeShorts"));
const AdminVerifications = lazy(() => import("./pages/admin/AdminVerifications"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const WatchLater = lazy(() => import("./pages/WatchLater"));
const CollabPlaylists = lazy(() => import("./pages/CollabPlaylists"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-screen w-full flex items-center justify-center bg-background">
    <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
  </div>
);

const App = () => {
  const [showSplash, setShowSplash] = useState(!sessionStorage.getItem('splash_shown'));

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
        <AuthProvider>
          <AudioProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <InstallPromptBanner />
              <PWAUpdatePrompt />
              {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}
              <BrowserRouter>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/onboarding" element={<Onboarding />} />
                    <Route path="/wallet" element={<Wallet />} />
                    <Route path="/winner-54" element={<AdminLoginPage />} />
                    <Route path="/winner-54/login" element={<AdminLoginPage />} />
                    <Route path="/browse" element={<Browse />} />
                    <Route path="/charts" element={<Charts />} />
                    <Route path="/charts/songs" element={<TopSongs />} />
                    <Route path="/new-releases" element={<NewReleases />} />
                    <Route path="/charts/albums" element={<TopAlbums />} />
                    <Route path="/charts/playlists" element={<TopPlaylists />} />
                    <Route path="/charts/artists" element={<TopArtists />} />
                    <Route path="/search" element={<SearchPage />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/profile/:userId" element={<Profile />} />
                    <Route path="/profile/:userId/:type" element={<Followers />} />
                    <Route path="/song/:songId" element={<SongPlay />} />
                    <Route path="/downloads" element={<Downloads />} />
                    <Route path="/history" element={<ListenHistory />} />
                    <Route path="/daily-mixes" element={<DailyMixes />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/playlist/:playlistId" element={<PlaylistDetail />} />
                    <Route path="/battles" element={<Battles />} />
                    <Route path="/feed" element={<ActivityFeed />} />
                    <Route path="/collabs" element={<Collaborations />} />
                    <Route path="/fan-club/:artistId" element={<FanClub />} />
                    <Route path="/rooms" element={<ListeningRooms />} />
                    <Route path="/album/:albumId" element={<AlbumDetail />} />
                    <Route path="/libtube" element={<LibTube />} />
                    <Route path="/libtube/upload" element={<LibTubeUpload />} />
                    <Route path="/libtube/shorts" element={<LibTubeShorts />} />
                    <Route path="/libtube/:videoId" element={<LibTubeVideo />} />
                    <Route path="/leaderboard" element={<Leaderboard />} />
                    <Route path="/watch-later" element={<WatchLater />} />
                    <Route path="/collab-playlists" element={<CollabPlaylists />} />
                    <Route path="/creator" element={<CreatorLayout />}>
                      <Route index element={<CreatorDashboard />} />
                      <Route path="verify" element={<CreatorVerify />} />
                      <Route path="songs" element={<CreatorSongs />} />
                      <Route path="coins" element={<CreatorCoins />} />
                      <Route path="albums" element={<CreatorAlbums />} />
                      <Route path="playlists" element={<CreatorPlaylists />} />
                      <Route path="supporters" element={<CreatorSupporters />} />
                      <Route path="promotions" element={<CreatorPromotions />} />
                      <Route path="promote-song" element={<CreatorPromoteSong />} />
                      <Route path="analytics" element={<CreatorAnalytics />} />
                      <Route path="social" element={<CreatorSocial />} />
                    </Route>
                    <Route path="/winner-54/dashboard" element={<AdminLayout />}>
                      <Route index element={<AdminDashboard />} />
                      <Route path="users" element={<AdminUsers />} />
                      <Route path="songs" element={<AdminSongs />} />
                      <Route path="albums" element={<AdminAlbums />} />
                      <Route path="playlists" element={<AdminPlaylists />} />
                      <Route path="promotions" element={<AdminPromotions />} />
                      <Route path="reports" element={<AdminReports />} />
                      <Route path="coins" element={<AdminCoins />} />
                      <Route path="hero" element={<AdminHeroBanner />} />
                      <Route path="discover" element={<AdminDiscover />} />
                      <Route path="battles" element={<AdminBattles />} />
                      <Route path="verifications" element={<AdminVerifications />} />
                      <Route path="settings" element={<AdminSettings />} />
                    </Route>
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
                <NowPlayingBar />
              </BrowserRouter>
            </TooltipProvider>
          </AudioProvider>
        </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
