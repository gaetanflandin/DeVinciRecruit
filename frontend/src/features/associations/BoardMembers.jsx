import PropTypes from 'prop-types'
import { useState } from 'react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import ConfirmButton from '../../components/ui/ConfirmButton'
import { SelectField, TextField } from '../../components/ui/Fields'
import { Alert, EmptyState, QueryState } from '../../components/ui/States'
import { errorMessage } from '../../lib/errors'
import { email as emailRule, password, required, validate } from '../../lib/validation'
import { useAddMember, useMembers, useRemoveMember } from './hooks'

const ROLE_LABELS = { president: 'Présidence', member: 'Membre du bureau' }
const EMPTY = { name: '', email: '', password: '', role: 'member' }
const RULES = { name: required, email: emailRule, password }
const ADD_MESSAGES = { 403: "Vous n'avez pas le droit d'ajouter ce rôle.", 409: 'Un compte existe déjà avec cet email.' }
const REMOVE_MESSAGES = { 403: "Seule l'administration peut retirer une présidence.", 409: 'Vous ne pouvez pas retirer votre propre compte.' }

function MemberRow({ member, removable, isSelf, associationId }) {
  const removeMember = useRemoveMember(associationId)
  const [error, setError] = useState(null)

  async function handleRemove() {
    setError(null)
    try {
      await removeMember.mutateAsync(member.id)
    } catch (err) {
      setError(errorMessage(err, REMOVE_MESSAGES))
    }
  }

  return (
    <li className="flex flex-col gap-2 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">
            {member.name}
            {isSelf && <span className="ml-2 text-sm font-normal text-muted">(vous)</span>}
          </p>
          <p className="truncate text-sm text-muted">{member.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={member.role === 'president' ? 'brand' : 'neutral'}>{ROLE_LABELS[member.role]}</Badge>
          {removable && (
            <ConfirmButton
              variant="danger"
              size="sm"
              title={`Retirer ${member.name} du bureau ?`}
              description="Son compte sera supprimé : il ou elle ne pourra plus se connecter."
              confirmLabel="Retirer"
              loading={removeMember.isPending}
              onConfirm={handleRemove}
            >
              Retirer
            </ConfirmButton>
          )}
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
    </li>
  )
}

MemberRow.propTypes = {
  member: PropTypes.shape({ id: PropTypes.number.isRequired, name: PropTypes.string.isRequired, email: PropTypes.string.isRequired, role: PropTypes.string.isRequired }).isRequired,
  removable: PropTypes.bool.isRequired,
  isSelf: PropTypes.bool.isRequired,
  associationId: PropTypes.number.isRequired,
}

function AddMemberForm({ associationId, canAppointPresident }) {
  const addMember = useAddMember(associationId)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)

  const setValue = (name) => (event) => setValues((previous) => ({ ...previous, [name]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(values, RULES)
    setErrors(nextErrors)
    setMessage(null)
    if (Object.keys(nextErrors).length > 0) return
    try {
      const added = await addMember.mutateAsync({ name: values.name.trim(), email: values.email.trim(), password: values.password, role: values.role })
      setMessage({ tone: 'success', text: `${added.name} peut maintenant se connecter avec ${added.email} et le mot de passe provisoire.` })
      setValues(EMPTY)
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err, ADD_MESSAGES) })
    }
  }

  return (
    <Card as="form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6" aria-labelledby="ajouter-membre">
      <h3 id="ajouter-membre" className="text-xl font-semibold text-ink">
        Ajouter un membre
      </h3>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Nom" required value={values.name} onChange={setValue('name')} error={errors.name} />
        <TextField label="Email" type="email" required value={values.email} onChange={setValue('email')} error={errors.email} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Mot de passe provisoire"
          type="text"
          autoComplete="off"
          required
          hint="Transmettez-le à la personne : elle le changera depuis « Mon compte »."
          value={values.password}
          onChange={setValue('password')}
          error={errors.password}
        />
        {canAppointPresident && (
          <SelectField
            label="Rôle"
            options={Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))}
            value={values.role}
            onChange={setValue('role')}
          />
        )}
      </div>
      <div>
        <Button type="submit" loading={addMember.isPending}>
          Ajouter au bureau
        </Button>
      </div>
    </Card>
  )
}

AddMemberForm.propTypes = { associationId: PropTypes.number.isRequired, canAppointPresident: PropTypes.bool.isRequired }

/**
 * Membres du bureau d'une association (comptes de connexion).
 * `canManage` : le président (ou l'admin) ajoute et retire des membres ;
 * `canAppointPresident` : seul l'admin nomme ou retire une présidence.
 */
export default function BoardMembers({ associationId, canManage, canAppointPresident = false, currentAccountId }) {
  const members = useMembers(associationId)

  return (
    <div className="flex flex-col gap-6">
      <QueryState
        query={members}
        isEmpty={(list) => list.length === 0}
        empty={<EmptyState title="Aucun compte pour cette association" description={canAppointPresident ? 'Ajoutez un compte de présidence pour que le bureau puisse se connecter.' : undefined} />}
      >
        {(list) => (
          <Card as="ul" className="divide-y divide-line">
            {list.map((member) => (
              <MemberRow
                key={member.id}
                member={member}
                associationId={associationId}
                isSelf={member.id === currentAccountId}
                removable={canManage && member.id !== currentAccountId && (member.role !== 'president' || canAppointPresident)}
              />
            ))}
          </Card>
        )}
      </QueryState>
      {canManage && <AddMemberForm associationId={associationId} canAppointPresident={canAppointPresident} />}
    </div>
  )
}

BoardMembers.propTypes = {
  associationId: PropTypes.number.isRequired,
  canManage: PropTypes.bool.isRequired,
  canAppointPresident: PropTypes.bool,
  currentAccountId: PropTypes.number,
}
