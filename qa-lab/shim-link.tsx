import React from 'react';
const Link = React.forwardRef(function Link({ href, children, ...rest }: any, ref: any) {
  const h = typeof href === 'string' ? href : href?.pathname ?? '#';
  return React.createElement('a', { href: h, ref, ...rest }, children);
});
export default Link;
