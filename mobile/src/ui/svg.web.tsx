import React from 'react';

/** The same names as react-native-svg, as plain elements. Saves the browser a library it does not need. */
type Props = React.PropsWithChildren<Record<string, unknown>>;

const element = (tag: string) =>
  function SvgElement({ children, ...props }: Props) {
    return React.createElement(tag, props, children);
  };

export const Svg = ({ children, ...props }: Props) => (
  <svg aria-hidden="true" focusable="false" style={{ display: 'block', flexShrink: 0 }} {...props}>
    {children}
  </svg>
);
export const Circle = element('circle');
export const Defs = element('defs');
export const G = element('g');
export const Path = element('path');
export const RadialGradient = element('radialGradient');
export const Rect = element('rect');
export const Stop = element('stop');
