export function leaves(href: string, home: string) {
  const { origin, pathname } = new URL(href, home);
  return origin !== new URL(home).origin || /\.(?!html$)\w+$/.test(pathname);
}
