export default function Pill({ children, className = '', sweep = false, onClick }) {
  return (
    <div className={`pill ${sweep ? 'sweep' : ''} ${className}`.trim()} onClick={onClick}>
      <span className="rim" aria-hidden="true" />
      {children}
    </div>
  )
}
