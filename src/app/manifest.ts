import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'X Frameza',
    short_name: 'Frameza',
    description: 'Capture. Share. Inspire. A curated media-sharing platform.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0f1a',
    theme_color: '#0ea5e9',
    icons: [],
  };
}
