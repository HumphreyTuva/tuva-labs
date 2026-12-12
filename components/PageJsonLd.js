import JsonLd from './JsonLd';
import { webPageSchema } from '@/lib/seo';

export default function PageJsonLd({ path, name, description, breadcrumbs }) {
  return <JsonLd data={webPageSchema(path, name, description, breadcrumbs)} />;
}
