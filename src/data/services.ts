// The three areas of work. Each page only names projects whose photographs,
// captions or plans show that kind of work.
import { media } from './projects.ts';

export type Service = {
  id: 'multifamily' | 'commercial' | 'parks';
  slug: string;
  name: string;
  menuCopy: string;
  homeCopy: string;
  intro: string;
  image: string;
  alt: string;
  summary: string;
  study: { project: string; detail: number; opening?: { index: number; x: number; y: number }; example: string; scope: string };
  related: string[];
  contactType: string;
};

export const services: Service[] = [
  {
    id: 'multifamily', slug: 'multifamily', name: 'Multifamily Communities',
    menuCopy: 'Front gardens, shared courtyards and walks between homes.',
    homeCopy: 'Front walks connect homes to the street. Planting gives each entrance a little privacy and defines the edges of shared courtyards.',
    intro: 'We design the spaces between homes, from private front gardens to shared courtyards.',
    image: media.services.multifamily, alt: 'A planted courtyard framed by residences at Crestmont West',
    summary: 'Front gardens and shared courtyards connect homes to the street.',
    study: {
      project:'skyview', detail:3,
      example:'A pergola marks the shared walk between homes. A bench tucked beneath its beams faces the path.',
      scope:'We plan entrances, signs, gardens and shared paths together, including the connections to parking and the street.',
    },
    related: ['darcy', 'crestmont-west', 'redstone', 'central', 'keystone-creek', 'monocle-mahogany'],
    contactType: 'multifamily',
  },
  {
    id: 'commercial', slug: 'commercial', name: 'Commercial Plazas',
    menuCopy: 'Walks, planting and seating around shops and offices.',
    homeCopy: 'We plan the walk from the sidewalk to the door, with planting and places to sit along shopfronts and at entrances.',
    intro: 'We connect shopfronts, sidewalks and parking with planted walks and places to sit.',
    image: media.services.commercial, alt: 'Outdoor seating and landscaped pedestrian areas at Seton Crossing',
    summary: 'Planted walks link shopfronts with places to sit.',
    study: {
      project:'seton-crossing', detail:11,
      example:'Benches sit beneath the pergola, just off the main route to the shops.',
      scope:'We lay out pedestrian routes, outdoor seating, planting and shade structures in relation to the building entrances.',
    },
    related: ['seton-crossing', 'seton-mixed-use', 'bassano-plaza', 'partners-headquarters'],
    contactType: 'commercial',
  },
  {
    id: 'parks', slug: 'play-open-spaces', name: 'Play & Open Spaces',
    menuCopy: 'Play areas along the paths people already use.',
    homeCopy: 'A path can widen into a play area or a small clearing. We locate seating where adults can see the children at play.',
    intro: 'We design places to play and gather along the paths people use every day.',
    image: media.services.parks, alt: 'A play space and planted pedestrian path at Crestmont West',
    summary: 'Paths lead to play areas with seating close by.',
    study: {
      project:'evanston', detail:10, opening:{index:1,x:32,y:54},
      example:'A curved path wraps around the play area, keeping it in sight from the sheltered benches.',
      scope:'We plan play areas, shelters, seating and paths, using planting and stone to define the edges of each space.',
    },
    related: ['crestmont-west', 'evanston', 'skyview', 'drake-towns'],
    contactType: 'parks',
  },
];

export const servicePath = (service: Service, base = '/') => `${base}services/${service.slug}/`;
