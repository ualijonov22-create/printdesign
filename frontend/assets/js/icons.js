/* Chiziqli ikonkalar */
const ICONS = {
  home:'<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>', chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  palette:'<path d="M12 3a9 9 0 100 18c2 0 1-3 2-4s7 1 7-5c0-5-4-9-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="11" cy="7.5" r="1"/><circle cx="16" cy="9" r="1"/>',
  box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>', heart:'<path d="M12 20S3 15 3 8.500C3 4 9 3 12 7c3-4 9-3 9 1.500C21 15 12 20 12 20z"/>',
  chat:'<path d="M4 4h16v12H9l-5 4z"/>', gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  folder:'<path d="M3 5h6l2 3h10v11H3z"/>', calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1M16 16h0"/>',
  factory:'<path d="M3 21V10l6 4v-4l6 4V4h6v17z"/>', calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  star:'<path d="M12 3l3 6 6 1-4.500 4.500 1 6.500-5.500-3-5.500 3 1-6.500L3 10l6-1z"/>', tools:'<path d="M14 6a4 4 0 005 5L9 21l-4-4L15 7M5 3l4 4"/>',
  bell:'<path d="M6 17V10a6 6 0 0112 0v7l2 2H4zM10 21h4"/>', cart:'<path d="M3 4h3l2 12h11l2-9H7"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  theme:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 010 16z" fill="currentColor"/>', brush:'<path d="M20 4L9 15M9 15c-4 0-3 5-6 5 4 2 9 0 8-4z"/>',
  cube:'<path d="M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>', print:'<path d="M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7z"/>',
  users:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-8 14-8 14 0M16 4a4 4 0 010 8M18 14c3 1 4 3 4 7"/>', alert:'<path d="M12 3l10 18H2zM12 10v5M12 18h0"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>', inbox:'<path d="M3 13l3-9h12l3 9v7H3zM3 13h5l2 3h4l2-3h5"/>',
  text:'<path d="M4 6V4h16v2M12 4v16M9 20h6"/>', image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="M21 16l-5-5L6 20"/>',
  shop:'<path d="M4 4h16l2 6H2zM4 10v10h16V10M9 20v-6h6v6"/>', gift:'<path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C7 9 6 3 9 3s3 6 3 6 0-6 3-6 2 6-3 6"/>',
  school:'<path d="M2 9l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5"/>', bag:'<path d="M5 8h14l1 13H4zM8 8a4 4 0 018 0"/>'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.star}</svg>`;
