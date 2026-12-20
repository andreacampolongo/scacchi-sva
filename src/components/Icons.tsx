// Minimal line icons (24px grid, currentColor) so the UI follows the club palette instead of emoji colours.
import type { ReactNode } from 'react'

function Icon({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  )
}

export const IconHome = () => <Icon><path d="M12 3v3M10.5 4.5h3M8 21h8M9 21l1-6h4l1 6M8 15h8M9.5 15 8 9h8l-1.5 6" /></Icon>
export const IconCalendar = () => <Icon><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" /></Icon>
export const IconBook = () => <Icon><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /></Icon>
export const IconTrophy = () => <Icon><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 21h7M9.5 17h5v4h-5z" /></Icon>
export const IconGear = () => <Icon><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></Icon>
export const IconFirst = () => <Icon><path d="M6 5v14M18 6l-7 6 7 6z" /></Icon>
export const IconPrev = () => <Icon><path d="M15 6l-7 6 7 6z" /></Icon>
export const IconNext = () => <Icon><path d="M9 6l7 6-7 6z" /></Icon>
export const IconLast = () => <Icon><path d="M18 5v14M6 6l7 6-7 6z" /></Icon>
export const IconFlip = () => <Icon><path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" /></Icon>
export const IconFolder = () => <Icon><path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></Icon>
export const IconFile = () => <Icon><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6" /></Icon>
export const IconBoard = () => <Icon><rect x="3.5" y="3.5" width="17" height="17" rx="1.5" /><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17" /></Icon>
export const IconSearch = () => <Icon><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></Icon>
