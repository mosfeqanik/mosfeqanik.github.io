import { profile, services } from '../data/profile'

export function About() {
  return (
    <>
      <section className="section wrap" id="about">
        <p className="eyebrow">(About me)</p>
        <div className="about">
          <p className="about__statement reveal">{profile.statement}</p>
          <div className="about__body reveal">
            {profile.bio.map(p => (
              <p key={p.slice(0, 24)} className="muted">
                {p}
              </p>
            ))}
            <ul className="chips">
              {profile.skills.map(s => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <a className="btn" href={profile.resumeUrl} target="_blank" rel="noopener">
              Download résumé <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      <section className="section wrap" id="services">
        <p className="eyebrow">(What I do)</p>
        <div className="section__head">
          <h2>How I can help</h2>
        </div>
        <div className="services">
          {services.map((s, i) => (
            <div className="service reveal" key={s.title}>
              <span className="service__num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
