// Stable keys preserve the original category links.
export const archiveCategories = [
  { id: 'multifamily', label: 'Multifamily' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'industrial', label: 'Industrial' },
  { id: 'hospitality', label: 'Hospitality' },
  { id: 'single-homes', label: 'Private Homes' },
  { id: 'infrastructure', label: 'Infrastructure' },
] as const;

export type ProjectCategory = (typeof archiveCategories)[number]['id'];
export const experienceCategories = ['Multifamily', 'Commercial', 'Hospitality', 'Industrial', 'Infrastructure', 'Institutional'] as const;
