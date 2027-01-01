import { index, route, type RouteConfig } from '@react-router/dev/routes';

// A new page also needs its path in react-router.config.ts, or it is not exported.
export default [
  index('routes/home.tsx'),
  route('about', 'routes/about.tsx'),
  route('equipment', 'routes/equipment.tsx'),
  // The star also catches wrong addresses further down, which get the same 404 page.
  route('equipment/:slug/*', 'routes/machine.tsx'),
  route('services', 'routes/services.tsx'),
  route('team', 'routes/team.tsx'),
  route('contact', 'routes/contact.tsx'),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
