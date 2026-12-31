import type { Project } from './projects';
import { services } from './services';
import { archiveCategories } from './categories';

// Both search interfaces compile the same terms from the actual service links.
export function projectTerms(project: Project) {
  const serviceNames = services.filter(service => service.related.includes(project.id))
    .map(service => service.name + (service.id === 'parks' ? ' park parks playground playgrounds play area play areas open space' : ''));
  const label = archiveCategories.find(category => category.id === project.category)?.label;
  const keywords = project.category === 'single-homes' ? 'residential private homes garden houses' :
    project.category === 'multifamily' ? 'residential communities multi family' :
    project.category === 'hospitality' ? 'hotel hotels lodging accommodation' : '';
  return [project.name,project.aliases,project.location,label,project.type,keywords,project.credit,...serviceNames]
    .filter(Boolean).join(' ');
}
