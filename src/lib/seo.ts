import { SITE_URL } from './site';

/** Keeps title and description in step with the page and its language. */
export const updateMetaTags = ({ title, description, path }: { title: string; description: string; path: string }) => {
  document.title = title;
  const set = (selector: string, value: string, attribute = 'content') => document.querySelector(selector)?.setAttribute(attribute, value);
  set('meta[name="description"]', description);
  set('meta[property="og:title"]', title);
  set('meta[property="og:description"]', description);
  set('meta[property="og:url"]', `${SITE_URL}${path}`);
  set('link[rel="canonical"]', `${SITE_URL}${path}`, 'href');
};
