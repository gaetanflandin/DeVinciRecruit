import PropTypes from 'prop-types'
import { useState } from 'react'
import Button from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Fields'
import { Alert } from '../../components/ui/States'
import { errorMessage } from '../../lib/errors'
import { SCHOOL_EMAIL_DOMAIN, schoolEmail, studentRules, validate, validatePasswordPair } from '../../lib/validation'

const EMPTY = { firstName: '', lastName: '', email: '', studentId: '', program: '', year: '', password: '', passwordConfirm: '' }

const YEAR_OPTIONS = [1, 2, 3, 4, 5].map((year) => ({ value: year, label: `${year}${year === 1 ? 're' : 'e'} année` }))

// Messages propres aux étudiants, selon le code renvoyé par l'API
const API_MESSAGES = {
  400: 'Certaines informations sont invalides. Vérifiez les champs.',
  409: 'Un compte avec cet email ou ce numéro étudiant existe déjà.',
}

// À l'inscription, l'email doit être celui de l'école
const SIGNUP_RULES = { ...studentRules, email: schoolEmail }

/**
 * Formulaire étudiant contrôlé.
 * - mode « signup » : email de l'école + mot de passe (envoyés à /api/auth/register/student) ;
 * - mode « profile » : l'email, qui sert d'identifiant, n'est pas modifiable.
 * `onSubmit` reçoit les valeurs nettoyées et doit renvoyer une promesse.
 */
export default function StudentForm({ initialValues, submitLabel, onSubmit, mode = 'profile' }) {
  const isSignup = mode === 'signup'
  const rules = isSignup ? SIGNUP_RULES : studentRules
  const [values, setValues] = useState({ ...EMPTY, ...initialValues })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((previous) => ({ ...previous, [name]: value }))
    // L'erreur d'un champ disparaît dès qu'on le corrige
    if (errors[name] && rules[name]) setErrors((previous) => ({ ...previous, [name]: rules[name](value) ?? undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = { ...validate(values, rules), ...(isSignup ? validatePasswordPair(values) : {}) }
    setErrors(nextErrors)
    setApiError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await onSubmit({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        studentId: values.studentId.trim(),
        program: values.program.trim(),
        year: Number(values.year),
        ...(isSignup ? { password: values.password } : {}),
      })
    } catch (error) {
      setApiError(errorMessage(error, API_MESSAGES))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {apiError && <Alert>{apiError}</Alert>}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Prénom" name="firstName" autoComplete="given-name" required value={values.firstName} onChange={handleChange} error={errors.firstName} />
        <TextField label="Nom" name="lastName" autoComplete="family-name" required value={values.lastName} onChange={handleChange} error={errors.lastName} />
      </div>

      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        readOnly={!isSignup}
        hint={isSignup ? `Votre adresse de l'école (@${SCHOOL_EMAIL_DOMAIN}) : elle servira d'identifiant.` : "L'email sert d'identifiant de connexion : seule l'administration peut le modifier."}
        value={values.email}
        onChange={handleChange}
        error={errors.email}
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <TextField label="Numéro étudiant" name="studentId" placeholder="E2024001" required value={values.studentId} onChange={handleChange} error={errors.studentId} />
        <TextField label="Programme" name="program" placeholder="Data & IA" required value={values.program} onChange={handleChange} error={errors.program} />
        <SelectField label="Année" name="year" required placeholder="Choisir…" options={YEAR_OPTIONS} value={values.year} onChange={handleChange} error={errors.year} />
      </div>

      {isSignup && (
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Mot de passe"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            hint="Au moins 8 caractères."
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
          <TextField
            label="Confirmer le mot de passe"
            name="passwordConfirm"
            type="password"
            autoComplete="new-password"
            required
            value={values.passwordConfirm}
            onChange={handleChange}
            error={errors.passwordConfirm}
          />
        </div>
      )}

      <div>
        <Button type="submit" size="lg" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

StudentForm.propTypes = {
  initialValues: PropTypes.shape({
    firstName: PropTypes.string,
    lastName: PropTypes.string,
    email: PropTypes.string,
    studentId: PropTypes.string,
    program: PropTypes.string,
    year: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  }),
  submitLabel: PropTypes.string.isRequired,
  onSubmit: PropTypes.func.isRequired,
  mode: PropTypes.oneOf(['signup', 'profile']),
}
