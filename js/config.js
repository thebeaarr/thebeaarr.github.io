/**
 * Site configuration — the single place for personal information.
 *
 * Edit values here; the terminal interpreter never needs to change.
 * Anything set to `null` (or an empty array) is rendered as a clear
 * "not configured yet" placeholder instead of invented content.
 */
export const config = {
  site: {
    domain: 'lakhdar.me',
    url: 'https://lakhdar.me/',
    prompt: { user: 'visitor', host: 'lakhdar.me' },
  },

  profile: {
    name: 'Mohamed Lakhdar',
    // One-line summary shown by `whoami` and in the welcome screen.
    tagline: 'Student at 1337. Building, learning, and documenting along the way.',
    // Path to your photo, e.g. 'assets/images/profile.jpg'. null → placeholder frame.
    photo: 'assets/images/profile.jpg',
    photoAlt: 'Portrait of Mohamed Lakhdar',
    // Biography paragraphs shown by `about`. Empty → placeholder.
    bio: [
      "I'm a student at 1337 (42 Network) and I like working close to the system and the network: C and C++ from the 42 curriculum, a raycasting engine, x86 assembly, and network labs built with GNS3, Docker, pfSense and FRRouting.",
      "On the application side I build backends and small full-stack apps: a Discord-like chat with a Go backend, a Java MQTT client, an Express/MongoDB + React task app, and a FastAPI hackathon project. I also contributed to Guild Chat, a team-built real-time chat platform.",
      "I document what I learn along the way: lab write-ups, notes and project breakdowns."
    ],
    location: null,
  },

  // Both GitHub identities. `role` is an optional short label (e.g. "main", "school work").
  github: {
    accounts: [
      { username: 'l4khd4r', role: null },
      { username: 'thebeaarr', role: null },
    ],
  },

  // null → shown as "not configured". Only fill in what you want public.
  contact: {
    email: 'mohamedlakhdar.sec@gmail.com',
    phone: null,         // '+212 …' — leave null to keep private
    // Add `url: 'https://discord.com/users/<numeric id>'` to make it a clickable link.
    discord: { username: 'thebeaaar', displayName: 'b34r' },
    twitter: 'https://x.com/rigbylhacker',
    linkedin: 'https://linkedin.com/in/thebearrrr/',
  },

  resume: {
    // Drop your PDF at this path; `load_resume` detects it automatically.
    path: 'assets/resume/resume.pdf',
    downloadName: 'Mohamed-Lakhdar-CV.pdf',
  },

  // Long-form articles hosted on this site.
  writing: [
    {
      title: 'pfSense Firewall Lab (GNS3 + Docker): Segmented WAN/DMZ/Admin/Internal',
      url: 'writing/gns3-pfsense-firewall-lab.html',
      tags: ['networking', 'pfsense', 'gns3', 'docker'],
    },
  ],

  data: {
    projects: 'data/projects.json',
    experience: 'data/experience.json',
    skills: 'data/skills.json',
  },
};
