/**
 * Creates the demo login accounts for the data already in the database (MONGODB_URI from .env):
 *  - one administrator (ADMIN_EMAIL, default admin@devinci.fr);
 *  - one president per association: president.<association>@devinci.fr;
 *  - one account per existing student, with the student's email.
 * Every account gets the same demo password (SEED_PASSWORD, default "DeVinci2026!").
 * Existing accounts are never modified: the script can be run several times.
 *
 * Usage: npm run seed:accounts
 */
import Account from '../src/models/account.model.js'
import Association from '../src/models/association.model.js'
import Student from '../src/models/student.model.js'
import { connectToDb, disconnectFromDb } from '../src/db/mongo.js'
import { hashPassword, isValidPassword } from '../src/utils/password.js'

const PASSWORD = process.env.SEED_PASSWORD || 'DeVinci2026!'
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@devinci.fr').toLowerCase()

// "Bureau des Élèves" → "bureau-des-eleves"
const slugify = (text) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

async function main () {
  if (!isValidPassword(PASSWORD)) throw new Error('SEED_PASSWORD must contain at least 8 characters')
  await connectToDb()

  const passwordHash = await hashPassword(PASSWORD)
  const wanted = [{ email: ADMIN_EMAIL, role: 'admin', name: 'Administration' }]

  for (const association of await Association.find({ id: { $ne: null } }).sort({ id: 1 }).lean()) {
    wanted.push({ email: `president.${slugify(association.name)}@devinci.fr`, role: 'president', name: `Présidence ${association.name}`, associationId: association.id })
  }
  for (const student of await Student.find({ deletedAt: null, id: { $ne: null } }).sort({ id: 1 }).lean()) {
    wanted.push({ email: student.email, role: 'student', name: `${student.firstName} ${student.lastName}`, studentId: student.id })
  }

  const created = []
  for (const account of wanted) {
    if (await Account.exists({ email: account.email })) continue
    // An association already led by someone does not get a second demo president
    if (account.role === 'president' && await Account.exists({ associationId: account.associationId, role: 'president' })) continue
    if (account.role === 'student' && await Account.exists({ studentId: account.studentId })) continue
    await Account.create({ ...account, passwordHash })
    created.push(account)
  }

  console.log(`${created.length} account(s) created, ${wanted.length - created.length} already present.`)
  if (created.length > 0) {
    console.table(created.map(({ role, email, name }) => ({ role, email, name })))
    console.log(`Password for these accounts: ${PASSWORD}`)
  }
}

main()
  .catch((err) => {
    console.error(err.message)
    process.exitCode = 1
  })
  .finally(disconnectFromDb)
