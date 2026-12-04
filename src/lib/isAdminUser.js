export function isAdminUser(user) {
  if (!user) return false;
  const adminId = String(process.env.ADMIN_USER_ID || "").trim();
  if (adminId && user.id === adminId) return true;
  return user.user_metadata?.is_admin === true;
}
