import { Link } from 'react-router-dom'

export default function Chip({ children, count, active = false, onClick, className = '', to, target, rel }) {
  const classes = `chip ${active ? 'chip-active' : ''} ${className}`.trim()
  const content = (
    <>
      {children}
      {count != null ? (
        <span className="ml-1 text-[10px] font-semibold text-midnight/60">({count})</span>
      ) : null}
    </>
  )
  if (to) {
    return (
      <Link to={to} className={classes} onClick={onClick} target={target} rel={rel}>
        {content}
      </Link>
    )
  }
  if (typeof onClick === 'function') {
    return (
      <button type="button" className={classes} onClick={onClick}>
        {content}
      </button>
    )
  }
  return <span className={classes}>{content}</span>
}