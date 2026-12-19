import { useState, type FormEvent } from 'react'
import { profile } from '../data/profile'

type Field = 'name' | 'email' | 'message'
type Errors = Partial<Record<Field, string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validate(values: Record<Field, string>): Errors {
  const errors: Errors = {}
  if (!values.name.trim()) errors.name = 'Please enter your name.'
  if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Please enter a valid email.'
  if (!values.message.trim()) errors.message = 'Please enter a message.'
  return errors
}

export function Contact() {
  const [errors, setErrors] = useState<Errors>({})

  // Validate in the browser, then let the form post to Formspree as before.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    const data = new FormData(e.currentTarget)
    const values = {
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      message: String(data.get('message') ?? ''),
    }
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) e.preventDefault()
  }

  return (
    <section className="section wrap" id="contact">
      <p className="eyebrow">(Contact)</p>
      <div className="contact">
        <div className="contact__intro reveal">
          <h2 className="contact__title">Let’s build something good together.</h2>
          <a className="contact__email" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <p className="muted">
            Also available for freelance work on{' '}
            {profile.freelance.map((f, i) => (
              <span key={f.url}>
                <a href={f.url} target="_blank" rel="noopener">
                  {f.label}
                </a>
                {i < profile.freelance.length - 1 ? ' and ' : '.'}
              </span>
            ))}
          </p>
        </div>

        <form className="form reveal" action={profile.formspreeUrl} method="POST" noValidate onSubmit={onSubmit}>
          <div className="form__row">
            <label>
              <span>Name</span>
              <input type="text" name="name" autoComplete="name" aria-invalid={!!errors.name} />
              {errors.name && <small className="form__error">{errors.name}</small>}
            </label>
            <label>
              <span>Email</span>
              <input type="email" name="email" autoComplete="email" aria-invalid={!!errors.email} />
              {errors.email && <small className="form__error">{errors.email}</small>}
            </label>
          </div>
          <label>
            <span>Message</span>
            <textarea name="message" rows={5} aria-invalid={!!errors.message} />
            {errors.message && <small className="form__error">{errors.message}</small>}
          </label>
          <button className="btn btn--primary" type="submit">
            Send message <span aria-hidden="true">↗</span>
          </button>
        </form>
      </div>
    </section>
  )
}
