// Campus staff get their role automatically from their email domain at signup —
// nobody can self-assign a privileged role through the registration form.
const DOMAIN_ROLES = {
  'security.com': 'security',
  'admin.com': 'admin',
};

const getRoleFromEmail = (email) => {
  const domain = String(email || '').split('@')[1]?.toLowerCase();
  return DOMAIN_ROLES[domain] || 'student';
};

module.exports = { getRoleFromEmail };
