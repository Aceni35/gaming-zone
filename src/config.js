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
  // Nightly closing, in Podgorica time: closed from closedFromHour:00 until openAtHour:00.
  timeZone: 'Europe/Podgorica',
  closedFromHour: 1,
  openAtHour: 10,
  // People who answer the chat; picked on /admin and shown to visitors ("Aco is online").
  staff: ['Ildiar', 'Aco', 'Duli'],
};
