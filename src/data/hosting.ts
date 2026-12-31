// Both the original Pages preview and the practice domain are static.
const hostname = new URL(import.meta.env.SITE || 'http://localhost').hostname;
export const githubPages = hostname.endsWith('.github.io') || hostname === 'pidesigngroup.ca';
