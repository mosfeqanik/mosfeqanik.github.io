import { education, jobs, type TimelineItem } from '../data/profile'

export function Experience() {
  return (
    <section className="section wrap" id="experience">
      <p className="eyebrow">(Experience)</p>
      <div className="section__head">
        <h2>Where I’ve worked</h2>
      </div>

      <Timeline items={jobs} />

      <h3 className="xp__sub">Education</h3>
      <Timeline items={education} />
    </section>
  )
}

function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="xp reveal">
      {items.map(item => (
        <li className="xp__row" key={`${item.years}-${item.title}`}>
          <span className="xp__years muted">{item.years}</span>
          <span className="xp__title">
            {item.link ? (
              <a href={item.link} target="_blank" rel="noopener">
                {item.title} ↗
              </a>
            ) : (
              item.title
            )}
          </span>
          <span className="xp__company muted">{item.company}</span>
        </li>
      ))}
    </ol>
  )
}
