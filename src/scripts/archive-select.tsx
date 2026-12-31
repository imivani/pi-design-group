import { useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

// The server-rendered <select> holds the current choice, including changes
// made by the category tabs, history navigation and empty-result shortcuts.
function ProjectFilter({field}: {field: HTMLSelectElement}) {
  const [value,setValue] = useState(field.value);
  useLayoutEffect(() => {
    const sync = () => setValue(field.value);
    sync();
    field.addEventListener('pi:sync', sync);
    field.parentElement!.dataset.enhanced = '';
    return () => {
      field.removeEventListener('pi:sync', sync);
      delete field.parentElement!.dataset.enhanced;
    };
  }, [field]);

  return (
    <Select value={value} onValueChange={choice => {
      field.value = choice;
      field.dispatchEvent(new Event('change', {bubbles:true}));
    }}>
      <SelectTrigger id={field.id + '-trigger'} aria-label={field.labels?.[0]?.textContent || undefined}>
        <SelectValue/>
      </SelectTrigger>
      <SelectContent>
        {Array.from(field.options, option => (
          <SelectItem value={option.value} key={option.value}>{option.text}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function enhanceFilter(field: HTMLSelectElement) {
  // Leave a menu that was already open on a slow connection alone.
  if (field === document.activeElement) {
    field.addEventListener('blur', () => enhanceFilter(field), {once:true});
    return;
  }
  const container = document.createElement('div');
  container.className = 'archive-select';
  field.parentElement!.append(container);
  createRoot(container).render(<ProjectFilter field={field}/>);
}
