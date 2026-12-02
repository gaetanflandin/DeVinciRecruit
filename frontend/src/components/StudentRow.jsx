// components/StudentRow.jsx
import PropTypes from 'prop-types'

export default function StudentRow({ student, onDelete, onNextYear }) {
  return (
    <li>
      <strong>{student.firstName} {student.lastName}</strong> : {student.program} (année {student.year}){' '}
      <button onClick={() => onNextYear(student.id, student.year + 1)} disabled={student.year >= 5}>
        Année suivante
      </button>{' '}
      <button onClick={() => onDelete(student.id)}>Supprimer</button>
    </li>
  )
}

StudentRow.propTypes = {
  student: PropTypes.shape({
    id: PropTypes.number.isRequired,
    firstName: PropTypes.string.isRequired,
    lastName: PropTypes.string.isRequired,
    program: PropTypes.string.isRequired,
    year: PropTypes.number.isRequired,
  }).isRequired,
  onDelete: PropTypes.func.isRequired,
  onNextYear: PropTypes.func.isRequired,
}