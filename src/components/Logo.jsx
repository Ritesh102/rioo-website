export default function Logo({ className = '' }) {
  return (
    <img
      className={`logo ${className}`.trim()}
      src="/media/rioo-logo.png"
      alt="RIOO"
      width={872}
      height={329}
      draggable={false}
    />
  )
}
