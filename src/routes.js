// Route paths live here so any page URL can be renamed in one place.
export const PATHS = {
  home: '/',
  updates: '/updates',
  works: '/works',
  collab: '/collab',
  services: '/services',
  delivered: '/delivered',
  contact: '/contact',
  admin: '/admin',
  api: '/developer-api',
  login: '/login',
  register: '/register',
  forgot: '/forgot',
  profile: (username) => `/u/${username}`,
  sso: '/sso'
};
