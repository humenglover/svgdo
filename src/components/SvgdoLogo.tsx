export function SvgdoLogo({ className = '' }: { className?: string }) {
  return (
    <span className={'brand ' + className}>
      <img src="/logo.svg?v=bird" width="48" height="38" alt="" />
      <b>SVGDO</b>
    </span>
  )
}
