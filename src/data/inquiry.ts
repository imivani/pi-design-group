import { githubPages } from './hosting';

// Optional choices on the contact form; the sending function accepts only these.
export const stages = ['Early planning', 'Concept design', 'Development permit', 'Construction drawings', 'Under construction'];
export const timelines = ['As soon as possible', 'Within 3 months', '3 to 6 months', '6 to 12 months', 'Not sure yet'];

export const inquiryTypes = [
  { id: 'multifamily', label: 'Multifamily Communities', project:'crestmont-west' },
  { id: 'commercial', label: 'Commercial', project:'seton-crossing' },
  { id: 'industrial', label: 'Industrial', project:'berkland-exchange' },
  { id: 'hospitality', label: 'Hospitality', project:'william-street' },
  { id: 'single-homes', label: 'Private Homes', project:'ryan-residence' },
  { id: 'infrastructure', label: 'Infrastructure', project:'sora-lift-station' },
  { id: 'parks', label: 'Play & Open Spaces', project:'evanston' },
  { id: 'other', label: 'Something Else', project:'darcy' },
] as const;

// Static builds have no server-side delivery. Never infer success from a
// generic HTML response (for example a host's catch-all homepage).
export const directDelivery = import.meta.env.PUBLIC_CONTACT_DELIVERY === 'direct' &&
  !githubPages && import.meta.env.BASE_URL === '/';
