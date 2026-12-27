import { MaterialCommunityIcons } from '@expo/vector-icons';

export interface AppBrandInfo {
  logoUrl?: string;
  bgColor: string;
  fallbackIcon: keyof typeof MaterialCommunityIcons.glyphMap;
  priority: number;
}

interface BrandRule {
  match: RegExp;
  domain?: string;
  bgColor: string;
  fallbackIcon: keyof typeof MaterialCommunityIcons.glyphMap;
  priority: number;
}

const BRAND_RULES: BrandRule[] = [
  { match: /netflix/i, domain: 'netflix.com', bgColor: '#141414', fallbackIcon: 'netflix', priority: 1 },
  { match: /youtube/i, domain: 'youtube.com', bgColor: '#1F1212', fallbackIcon: 'youtube', priority: 2 },
  { match: /prime\s*video|amazon/i, domain: 'primevideo.com', bgColor: '#0F1E2E', fallbackIcon: 'play-box', priority: 3 },
  { match: /disney/i, domain: 'disneyplus.com', bgColor: '#0C1A3A', fallbackIcon: 'star-circle', priority: 4 },
  { match: /spotify/i, domain: 'spotify.com', bgColor: '#0F2418', fallbackIcon: 'spotify', priority: 5 },
  { match: /apple\s*tv|appletv/i, domain: 'tv.apple.com', bgColor: '#1C1C1E', fallbackIcon: 'apple', priority: 6 },
  { match: /showmax/i, domain: 'showmax.com', bgColor: '#121826', fallbackIcon: 'play-circle', priority: 7 },
  { match: /dstv/i, domain: 'dstv.com', bgColor: '#0E2439', fallbackIcon: 'television-classic', priority: 8 },
  { match: /\bmax\b|hbo/i, domain: 'max.com', bgColor: '#121536', fallbackIcon: 'filmstrip', priority: 9 },
  { match: /hulu/i, domain: 'hulu.com', bgColor: '#0E261B', fallbackIcon: 'play-circle', priority: 10 },
  { match: /paramount/i, domain: 'paramountplus.com', bgColor: '#0D1E42', fallbackIcon: 'play-circle', priority: 11 },
  { match: /peacock/i, domain: 'peacocktv.com', bgColor: '#171717', fallbackIcon: 'play-circle', priority: 12 },
  { match: /plex/i, domain: 'plex.tv', bgColor: '#241B0E', fallbackIcon: 'plex', priority: 13 },
  { match: /twitch/i, domain: 'twitch.tv', bgColor: '#1F1433', fallbackIcon: 'twitch', priority: 14 },
  { match: /crunchyroll/i, domain: 'crunchyroll.com', bgColor: '#29170D', fallbackIcon: 'play-circle', priority: 15 },
  { match: /tiktok/i, domain: 'tiktok.com', bgColor: '#141414', fallbackIcon: 'music-note', priority: 16 },
  { match: /dazn/i, domain: 'dazn.com', bgColor: '#181818', fallbackIcon: 'soccer', priority: 17 },
  { match: /bbc|iplayer/i, domain: 'bbc.co.uk', bgColor: '#1E141A', fallbackIcon: 'television', priority: 18 },
  { match: /deezer/i, domain: 'deezer.com', bgColor: '#1D1429', fallbackIcon: 'music', priority: 19 },
  { match: /vimeo/i, domain: 'vimeo.com', bgColor: '#0E222E', fallbackIcon: 'vimeo', priority: 20 },
  { match: /facebook/i, domain: 'facebook.com', bgColor: '#11203B', fallbackIcon: 'facebook', priority: 21 },
  { match: /browser|internet/i, bgColor: '#102438', fallbackIcon: 'web', priority: 25 },
  { match: /live\s*tv|livetv/i, bgColor: '#291E0D', fallbackIcon: 'television-classic', priority: 26 },
  { match: /lg\s*channels/i, bgColor: '#29111A', fallbackIcon: 'television-guide', priority: 27 },
  { match: /music/i, bgColor: '#1E152E', fallbackIcon: 'music-box-multiple', priority: 30 },
  { match: /photo|gallery|video|media/i, bgColor: '#15242B', fallbackIcon: 'image-multiple', priority: 31 },
  { match: /setting/i, bgColor: '#1E222B', fallbackIcon: 'cog-outline', priority: 35 },
  { match: /store|apps|content/i, bgColor: '#261420', fallbackIcon: 'shopping-outline', priority: 36 },
  { match: /game/i, bgColor: '#1A1633', fallbackIcon: 'gamepad-variant-outline', priority: 37 },
];

export function getAppBrandInfo(appId: string, title: string): AppBrandInfo {
  const haystack = `${title} ${appId}`;
  for (const rule of BRAND_RULES) {
    if (rule.match.test(haystack)) {
      return {
        logoUrl: rule.domain
          ? `https://www.google.com/s2/favicons?domain=${rule.domain}&sz=128`
          : undefined,
        bgColor: rule.bgColor,
        fallbackIcon: rule.fallbackIcon,
        priority: rule.priority,
      };
    }
  }

  return {
    bgColor: '#1B202C',
    fallbackIcon: 'apps',
    priority: 99,
  };
}
