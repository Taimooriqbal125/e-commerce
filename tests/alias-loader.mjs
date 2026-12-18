export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@/features/auth/auth-service') {
    return {
      url: new URL('./mocks/auth-service.mjs', import.meta.url).href,
      shortCircuit: true,
    };
  }

  if (specifier.startsWith('@/')) {
    const relativePath = `${specifier.slice(2)}.js`;
    return {
      url: new URL(`../src/${relativePath}`, import.meta.url).href,
      shortCircuit: true,
    };
  }

  return nextResolve(specifier, context);
}
