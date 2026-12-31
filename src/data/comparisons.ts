import { projects } from './projects.ts';
import { projectDetails } from './project-details.ts';

// Each crop is left, top, width and height as fractions of the printed sheet.
// The two focal points are measured from the left edge of their own image.
export const comparisons = [
  { id: 'crestmont-west', area: [.000, .035, .78, .965], planFocus: .142, focus: .44 },
  { id: 'darcy',          area: [.056, .031, .71, .367], planFocus: .205, focus: .50 },
  { id: 'evanston',       area: [.396, .122, .419, .275], planFocus: .484, focus: .49 },
  { id: 'seton-crossing', area: [.011, .076, .542, .527], planFocus: .125, focus: .62 },
].map(({id, area, planFocus, focus}) => {
  const project = projects.find(item => item.id === id)!;
  const { gallery, editorial } = projectDetails(project);
  const detail = editorial!.detail!;
  const plan = gallery[detail.drawingIndex];
  const built = gallery[detail.photoIndex!];
  if (plan.medium !== 'drawing' || built.medium !== 'photograph') {
    throw new Error('Invalid plan and photograph for ' + project.name);
  }
  return { project, area, planFocus, focus, title: detail.title, copy: detail.copy, plan, built, drawingIndex:detail.drawingIndex, photoIndex:detail.photoIndex! };
});

export type Comparison = typeof comparisons[number];
