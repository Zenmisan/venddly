import type { SVGProps } from 'react';

/**
 * Tab bar icons from Figma Design System > Tab bar (node 2:146). Path data is the exported
 * Figma vectors, drawn with currentColor (instead of the baked #52635D / #00664E) so they
 * follow the light and dark themes. 20 px box, 1.41667 stroke as designed.
 */
export type IconProps = Omit<SVGProps<SVGSVGElement>, 'strokeWidth'> & { strokeWidth?: number | string };
export type IconComponent = (props: IconProps) => React.JSX.Element;

function makeIcon(d: string, stroke = 1.41667): IconComponent {
  // strokeWidth from callers (Lucide's 1.5) is ignored: these keep the Figma stroke.
  return function TabIcon({ strokeWidth: _ignored, ...props }: IconProps) {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" {...props}>
        <path
          d={d}
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };
}

export const HomeIcon = makeIcon('M2.5 8.33333L10 2.5L17.5 8.33333V16.6667H12.5V11.6667H7.5V16.6667H2.5V8.33333Z');
export const InboxIcon = makeIcon('M3.33333 4.16667H16.6667V13.3333H7.5L3.33333 16.6667V4.16667Z');
export const OrdersIcon = makeIcon(
  'M7.5 6.66667H12.5M7.5 10H12.5M5 2.5H15V17.5L12.5 15.8333L10 17.5L7.5 15.8333L5 17.5V2.5Z',
);
export const CatalogIcon = makeIcon(
  'M10 17.5L16.6667 14.1667V6.66667L10 3.33333L3.33333 6.66667V14.1667L10 17.5ZM3.33333 6.66667L10 10M16.6667 6.66667L10 10M10 17.5V10',
);
export const MoreIcon = makeIcon('M4.16667 10H4.175M10 10H10.0083M15.8333 10H15.8417', 2.83333);

/** Row chevron from the Figma list rows ("Right icon", 16 px). */
export function ChevronRightIcon({ strokeWidth: _ignored, ...props }: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" {...props}>
      <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth={1.13333} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
