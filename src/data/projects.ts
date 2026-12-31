import records from './project-list.json' with { type: 'json' };
import type { ProjectCategory } from './categories';

type Medium = 'photograph' | 'rendering' | 'drawing';
export type Project = {
  id: string;
  name: string;
  path: string;
  category: ProjectCategory;
  type: string;
  location?: string;
  image: string;
  alt: string;
  credit?: string;
  imageKind: Medium;
  originalKind?: Medium; // Original gallery default, independent of a change of cover.
  aliases: string;
  role?: string;
  openingNote: string;
  introduction: string;
};

// A path never depends on the current display name.
export const projects = records as Project[];
export const projectPath = (project: Project, base = '/') => base + project.path + '/';
export const archivePath = (base = '/', category = 'all') =>
  base + 'projects/' + (category === 'all' ? '' : '?category=' + encodeURIComponent(category));

export const media = {
  "heroPoster": "/media/hero-poster.webp",
  "heroPosterPhone": "/media/hero-phone-poster.webp",
  "heroVideo": "/media/hero.mp4",
  "heroVideoPhone": "/media/hero-phone.mp4",
  "services": {
    "multifamily": "/media/service-multifamily.webp",
    "commercial": "/media/service-commercial.webp",
    "parks": "/media/img_2301.webp"
  },
  "featured": "/media/featured-crestmont.webp",
  "detail": "/media/material-detail.webp",
  "why": "/media/why-evening.webp",
  "featuredDetail": "/media/img_2304.webp",
  "pathDetail": "/media/gallery/evanston/6.webp",
  "drawing": "/media/gallery/crestmont-west/landscape-plan-2026.webp",
  "contact": "/media/gallery/darcy/5.webp"
} as const;
