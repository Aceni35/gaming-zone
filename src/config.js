const env = import.meta.env;

export const config = {
  pollSeconds: Number(env.VITE_POLL_SECONDS) || 60,
  instagram: (env.VITE_INSTAGRAM || 'molotov.gamingzone').replace(/^@/, ''),
  longSessionHours: 3,
  // Show the site as offline / closed when no data has arrived for this many minutes.
  offlineAfterMinutes: 3,
  neonGlow: true,
  // Numbers people can call to reserve a station.
  phones: ['+38269454055', '+38269633263'],
};
