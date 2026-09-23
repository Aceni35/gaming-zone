const env = import.meta.env;

export const config = {
  apiUrl: env.VITE_API_URL || '',
  pollSeconds: Number(env.VITE_POLL_SECONDS) || 60,
  instagram: (env.VITE_INSTAGRAM || 'molotov.gamingzone').replace(/^@/, ''),
  longSessionHours: 3,
  // Show the site as offline / closed when no data has arrived for this many minutes.
  offlineAfterMinutes: 3,
  neonGlow: true,
};
