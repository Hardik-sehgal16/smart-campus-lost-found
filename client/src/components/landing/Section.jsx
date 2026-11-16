import useInView from '../../hooks/useInView';

/** Scroll-revealed section with an optional centered heading block. */
export default function Section({ id, kicker, title, subtitle, children, className = '' }) {
  const [ref, inView] = useInView();
  return (
    <section
      id={id}
      ref={ref}
      className={`section section-anchor reveal ${inView ? 'in' : ''} ${className}`}
    >
      {(kicker || title) && (
        <div className="section-head">
          {kicker && <span className="kicker">{kicker}</span>}
          {title && <h2>{title}</h2>}
          {subtitle && <p>{subtitle}</p>}
        </div>
      )}
      {children}
    </section>
  );
}
