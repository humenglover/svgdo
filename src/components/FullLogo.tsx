import { SvgdoLogo } from './SvgdoLogo'

export function LogoIcon({ className }: { className?: string }) {
  return <img className={className} src="/logo.svg?v=bird" alt="SVGDO" />
}

export function FullLogo({ className }: { className?: string }) {
  return <SvgdoLogo className={className} />
}
