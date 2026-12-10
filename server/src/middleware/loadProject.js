import mongoose from 'mongoose';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';

/**
 * Loads :projectId and enforces ownership. Another user's project is reported
 * as 404 (not 403) so that project ids cannot be probed.
 */
export async function loadProject(req, _res, next) {
  const { projectId } = req.params;
  if (!mongoose.isValidObjectId(projectId)) throw AppError.notFound('Project');
  const project = await Project.findOne({ _id: projectId, owner: req.user._id });
  if (!project) throw AppError.notFound('Project');
  req.project = project;
  next();
}
