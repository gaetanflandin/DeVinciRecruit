import Association from '../models/association.model.js'
import { isValidAssociation } from '../utils/associationValidation.js'

export async function listAssociations (req, res, next) {
  try {
    const associations = await Association.find().lean()
    res.status(200).json(associations)
  } catch (err) {
    next(err)
  }
}

export async function createAssociation (req, res, next) {
  try {
    if (!isValidAssociation(req.body)) {
      return res.status(400).json({
        error: 'name, description, category and logoUrl are required'
      })
    }
    const { name, description, category, logoUrl } = req.body
    const created = await Association.create({ name, description, category, logoUrl })
    res.status(201).json(created)
  } catch (err) {
    next(err)
  }
}
