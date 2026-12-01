export type Language = 'en' | 'fr' | 'sw' | 'kol';

export interface CountryConfig {
  code: string;
  name: string;
  languages: Language[];
  defaultLanguage: Language;
}

export const africanCountries: CountryConfig[] = [
  { code: 'LR', name: 'Liberia', languages: ['en', 'kol'], defaultLanguage: 'en' },
];

export const languageNames: Record<Language, string> = {
  en: 'English',
  fr: 'Français',
  sw: 'Kiswahili',
  kol: 'Koloqua',
};

type TranslationKeys = {
  // Navigation
  'nav.home': string;
  'nav.browse': string;
  'nav.charts': string;
  'nav.search': string;
  'nav.profile': string;
  'nav.login': string;
  'nav.signup': string;
  'nav.signout': string;
  'nav.upload': string;
  'nav.creatorStudio': string;
  'nav.adminPortal': string;
  'nav.notifications': string;
  // Creator
  'creator.dashboard': string;
  'creator.mySongs': string;
  'creator.myAlbums': string;
  'creator.myPlaylists': string;
  'creator.supporters': string;
  'creator.coins': string;
  'creator.promotions': string;
  'creator.analytics': string;
  'creator.manageContent': string;
  'creator.totalSongs': string;
  'creator.totalStreams': string;
  'creator.totalAlbums': string;
  'creator.playlists': string;
  'creator.xencoCoins': string;
  'creator.topPerforming': string;
  'creator.quickActions': string;
  'creator.manageSongs': string;
  'creator.viewCoinHistory': string;
  'creator.trackEarnings': string;
  // Analytics
  'analytics.title': string;
  'analytics.streamsOverTime': string;
  'analytics.revenueBreakdown': string;
  'analytics.engagement': string;
  'analytics.streams': string;
  'analytics.likes': string;
  'analytics.comments': string;
  'analytics.support': string;
  'analytics.promotionRevenue': string;
  'analytics.streamRevenue': string;
  'analytics.noData': string;
  'analytics.daily': string;
  'analytics.weekly': string;
  'analytics.monthly': string;
  'analytics.engagementRate': string;
  'analytics.totalRevenue': string;
  'analytics.geographic': string;
  'analytics.topLocations': string;
  'analytics.noGeoData': string;
  'analytics.listeners': string;
  'analytics.deepInsights': string;
  'analytics.engagementBreakdown': string;
  'analytics.streamEarnings': string;
  // General
  'general.settings': string;
  'general.language': string;
  'general.country': string;
  'general.backToSite': string;
  'general.logout': string;
  'general.viewAll': string;
  'general.noResults': string;
};

export type TranslationKey = keyof TranslationKeys;

const translations: Record<Language, TranslationKeys> = {
  en: {
    'nav.home': 'Home',
    'nav.browse': 'Browse',
    'nav.charts': 'Charts',
    'nav.search': 'Search',
    'nav.profile': 'Profile',
    'nav.login': 'Login',
    'nav.signup': 'Sign-up',
    'nav.signout': 'Sign out',
    'nav.upload': 'Upload',
    'nav.creatorStudio': 'Creator Studio',
    'nav.adminPortal': 'Admin Portal',
    'nav.notifications': 'Notifications',
    'creator.dashboard': 'Dashboard',
    'creator.mySongs': 'My Songs',
    'creator.myAlbums': 'My Albums',
    'creator.myPlaylists': 'My Playlists',
    'creator.supporters': 'Supporters',
    'creator.coins': 'Xenco Coins',
    'creator.promotions': 'Promotions',
    'creator.analytics': 'Analytics',
    'creator.manageContent': 'Manage your content and earnings',
    'creator.totalSongs': 'Total Songs',
    'creator.totalStreams': 'Total Streams',
    'creator.totalAlbums': 'Total Albums',
    'creator.playlists': 'Playlists',
    'creator.xencoCoins': 'Xenco Coins',
    'creator.topPerforming': 'Top Performing',
    'creator.quickActions': 'Quick Actions',
    'creator.manageSongs': 'Manage My Songs',
    'creator.viewCoinHistory': 'View Coin History',
    'creator.trackEarnings': 'Track your earnings',
    'analytics.title': 'Advanced Analytics',
    'analytics.streamsOverTime': 'Streams Over Time',
    'analytics.revenueBreakdown': 'Revenue Breakdown',
    'analytics.engagement': 'Engagement',
    'analytics.streams': 'Streams',
    'analytics.likes': 'Likes',
    'analytics.comments': 'Comments',
    'analytics.support': 'Fan Support',
    'analytics.promotionRevenue': 'Promotions',
    'analytics.streamRevenue': 'Streams',
    'analytics.noData': 'No data available yet.',
    'analytics.daily': 'Daily',
    'analytics.weekly': 'Weekly',
    'analytics.monthly': 'Monthly',
    'analytics.engagementRate': 'Engagement Rate',
    'analytics.totalRevenue': 'Total Revenue',
    'analytics.geographic': 'Where Your Fans Are',
    'analytics.topLocations': 'Top Locations',
    'analytics.noGeoData': 'No location data available yet. Fans need to set their hometown in their profiles.',
    'analytics.listeners': 'listeners',
    'analytics.deepInsights': 'Deep insights into your music performance',
    'analytics.engagementBreakdown': 'Engagement Breakdown',
    'analytics.streamEarnings': 'Stream Earnings',
    'general.settings': 'Settings',
    'general.language': 'Language',
    'general.country': 'Country',
    'general.backToSite': 'Back to Site',
    'general.logout': 'Logout',
    'general.viewAll': 'View All',
    'general.noResults': 'No results found.',
  },
  fr: {
    'nav.home': 'Accueil',
    'nav.browse': 'Explorer',
    'nav.charts': 'Classements',
    'nav.search': 'Rechercher',
    'nav.profile': 'Profil',
    'nav.login': 'Connexion',
    'nav.signup': "S'inscrire",
    'nav.signout': 'Déconnexion',
    'nav.upload': 'Téléverser',
    'nav.creatorStudio': 'Studio Créateur',
    'nav.adminPortal': "Portail d'admin",
    'nav.notifications': 'Notifications',
    'creator.dashboard': 'Tableau de bord',
    'creator.mySongs': 'Mes Chansons',
    'creator.myAlbums': 'Mes Albums',
    'creator.myPlaylists': 'Mes Playlists',
    'creator.supporters': 'Supporters',
    'creator.coins': 'Xenco Coins',
    'creator.promotions': 'Promotions',
    'creator.analytics': 'Analytique',
    'creator.manageContent': 'Gérez votre contenu et vos revenus',
    'creator.totalSongs': 'Total Chansons',
    'creator.totalStreams': 'Total Écoutes',
    'creator.totalAlbums': 'Total Albums',
    'creator.playlists': 'Playlists',
    'creator.xencoCoins': 'Xenco Coins',
    'creator.topPerforming': 'Meilleure Performance',
    'creator.quickActions': 'Actions Rapides',
    'creator.manageSongs': 'Gérer Mes Chansons',
    'creator.viewCoinHistory': "Historique des Coins",
    'creator.trackEarnings': 'Suivre vos revenus',
    'analytics.title': 'Analytique Avancée',
    'analytics.streamsOverTime': 'Écoutes au fil du temps',
    'analytics.revenueBreakdown': 'Répartition des revenus',
    'analytics.engagement': 'Engagement',
    'analytics.streams': 'Écoutes',
    'analytics.likes': "J'aime",
    'analytics.comments': 'Commentaires',
    'analytics.support': 'Soutien des fans',
    'analytics.promotionRevenue': 'Promotions',
    'analytics.streamRevenue': 'Écoutes',
    'analytics.noData': 'Aucune donnée disponible.',
    'analytics.daily': 'Quotidien',
    'analytics.weekly': 'Hebdomadaire',
    'analytics.monthly': 'Mensuel',
    'analytics.engagementRate': "Taux d'engagement",
    'analytics.totalRevenue': 'Revenu Total',
    'analytics.geographic': 'Où sont vos fans',
    'analytics.topLocations': 'Top Emplacements',
    'analytics.noGeoData': 'Aucune donnée géographique disponible. Les fans doivent définir leur ville natale.',
    'analytics.listeners': 'auditeurs',
    'analytics.deepInsights': 'Aperçus approfondis de votre musique',
    'analytics.engagementBreakdown': "Répartition de l'engagement",
    'analytics.streamEarnings': 'Revenus de diffusion',
    'general.settings': 'Paramètres',
    'general.language': 'Langue',
    'general.country': 'Pays',
    'general.backToSite': 'Retour au site',
    'general.logout': 'Déconnexion',
    'general.viewAll': 'Voir tout',
    'general.noResults': 'Aucun résultat trouvé.',
  },
  sw: {
    'nav.home': 'Nyumbani',
    'nav.browse': 'Vinjari',
    'nav.charts': 'Chati',
    'nav.search': 'Tafuta',
    'nav.profile': 'Wasifu',
    'nav.login': 'Ingia',
    'nav.signup': 'Jisajili',
    'nav.signout': 'Toka',
    'nav.upload': 'Pakia',
    'nav.creatorStudio': 'Studio ya Muundaji',
    'nav.adminPortal': 'Mlango wa Msimamizi',
    'nav.notifications': 'Arifa',
    'creator.dashboard': 'Dashibodi',
    'creator.mySongs': 'Nyimbo Zangu',
    'creator.myAlbums': 'Albamu Zangu',
    'creator.myPlaylists': 'Orodha Zangu',
    'creator.supporters': 'Wafuasi',
    'creator.coins': 'Xenco Coins',
    'creator.promotions': 'Matangazo',
    'creator.analytics': 'Takwimu',
    'creator.manageContent': 'Simamia maudhui na mapato yako',
    'creator.totalSongs': 'Jumla ya Nyimbo',
    'creator.totalStreams': 'Jumla ya Kusikiliza',
    'creator.totalAlbums': 'Jumla ya Albamu',
    'creator.playlists': 'Orodha',
    'creator.xencoCoins': 'Xenco Coins',
    'creator.topPerforming': 'Bora Zaidi',
    'creator.quickActions': 'Vitendo vya Haraka',
    'creator.manageSongs': 'Simamia Nyimbo',
    'creator.viewCoinHistory': 'Tazama Historia ya Coins',
    'creator.trackEarnings': 'Fuatilia mapato yako',
    'analytics.title': 'Takwimu za Kina',
    'analytics.streamsOverTime': 'Kusikiliza kwa Wakati',
    'analytics.revenueBreakdown': 'Mgawanyo wa Mapato',
    'analytics.engagement': 'Ushiriki',
    'analytics.streams': 'Kusikiliza',
    'analytics.likes': 'Kupenda',
    'analytics.comments': 'Maoni',
    'analytics.support': 'Msaada wa Mashabiki',
    'analytics.promotionRevenue': 'Matangazo',
    'analytics.streamRevenue': 'Kusikiliza',
    'analytics.noData': 'Hakuna data bado.',
    'analytics.daily': 'Kila siku',
    'analytics.weekly': 'Kila wiki',
    'analytics.monthly': 'Kila mwezi',
    'analytics.engagementRate': 'Kiwango cha Ushiriki',
    'analytics.totalRevenue': 'Mapato Yote',
    'analytics.geographic': 'Wafuasi Wako Wapi',
    'analytics.topLocations': 'Maeneo ya Juu',
    'analytics.noGeoData': 'Hakuna data ya eneo bado. Wafuasi wanahitaji kuweka mji wao.',
    'analytics.listeners': 'wasikilizaji',
    'analytics.deepInsights': 'Takwimu za kina kuhusu muziki wako',
    'analytics.engagementBreakdown': 'Mgawanyo wa Ushiriki',
    'analytics.streamEarnings': 'Mapato ya Kusikiliza',
    'general.settings': 'Mipangilio',
    'general.language': 'Lugha',
    'general.country': 'Nchi',
    'general.backToSite': 'Rudi kwenye Tovuti',
    'general.logout': 'Toka',
    'general.viewAll': 'Tazama Yote',
    'general.noResults': 'Hakuna matokeo.',
  },
  kol: {
    // Liberian Koloqua (Liberian English Creole)
    'nav.home': 'Home',
    'nav.browse': 'Look-round',
    'nav.charts': 'Top Music',
    'nav.search': 'Find',
    'nav.profile': 'My Page',
    'nav.login': 'Come In',
    'nav.signup': 'Join',
    'nav.signout': 'Go Out',
    'nav.upload': 'Put Music',
    'nav.creatorStudio': 'My Music Shop',
    'nav.adminPortal': 'Big Man Place',
    'nav.notifications': 'New Tings',
    'creator.dashboard': 'My Board',
    'creator.mySongs': 'My Music Dem',
    'creator.myAlbums': 'My Album Dem',
    'creator.myPlaylists': 'My List Dem',
    'creator.supporters': 'People Weh Help Me',
    'creator.coins': 'Xenco Coins',
    'creator.promotions': 'Push My Music',
    'creator.analytics': 'How Tings Going',
    'creator.manageContent': 'Handle your music and money bizniz',
    'creator.totalSongs': 'All My Songs',
    'creator.totalStreams': 'People Play Am',
    'creator.totalAlbums': 'All My Albums',
    'creator.playlists': 'My Lists',
    'creator.xencoCoins': 'Xenco Coins',
    'creator.topPerforming': 'De One Playing Plenty',
    'creator.quickActions': 'Quick Quick Tings',
    'creator.manageSongs': 'Handle My Songs',
    'creator.viewCoinHistory': 'Check My Coins',
    'creator.trackEarnings': 'See how your money moving',
    'analytics.title': 'Deep Deep Numbers',
    'analytics.streamsOverTime': 'How People Dey Play Over Time',
    'analytics.revenueBreakdown': 'Where De Money Coming From',
    'analytics.engagement': 'How People Dey React',
    'analytics.streams': 'Plays',
    'analytics.likes': 'Love Dem',
    'analytics.comments': 'Talk Dem',
    'analytics.support': 'People Weh Send Coins',
    'analytics.promotionRevenue': 'Push Money',
    'analytics.streamRevenue': 'Play Money',
    'analytics.noData': 'Nothing dey here yet oh.',
    'analytics.daily': 'Every Day',
    'analytics.weekly': 'Every Week',
    'analytics.monthly': 'Every Month',
    'analytics.engagementRate': 'How People Dey Vibe',
    'analytics.totalRevenue': 'All De Money',
    'analytics.geographic': 'Where Your People Dem Dey',
    'analytics.topLocations': 'Top Places',
    'analytics.noGeoData': 'Nothing dey here yet oh. Your fans dem na set where dey from.',
    'analytics.listeners': 'people',
    'analytics.deepInsights': 'Deep deep look at how your music moving',
    'analytics.engagementBreakdown': 'How People Dey React Breakdown',
    'analytics.streamEarnings': 'Play Money Coming',
    'general.settings': 'Fix Tings',
    'general.language': 'Language',
    'general.country': 'Country',
    'general.backToSite': 'Go Back Home',
    'general.logout': 'Go Out',
    'general.viewAll': 'See All',
    'general.noResults': 'Nothing dey here.',
  },
};

export default translations;
