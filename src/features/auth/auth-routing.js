/**
 * Single place for deciding where an authenticated user lands.
 *
 * The API currently returns a `customer` object with no role field, so every
 * signed-in user goes to the customer home. When roles are introduced, add the
 * mapping here (from `user.role`) instead of scattering checks across screens.
 */
export const CUSTOMER_HOME_ROUTE = '/customer';

export function resolvePostAuthRoute(user) {
  const role = user?.role;

  // Reserved for role-based routing. All roles use the customer home today.
  if (role) return CUSTOMER_HOME_ROUTE;

  return CUSTOMER_HOME_ROUTE;
}
