import { Router } from 'express';
import * as bugs from '../controllers/bugController.js';
import { exportCsv } from '../controllers/exportController.js';
import * as projects from '../controllers/projectController.js';
import * as testCases from '../controllers/testCaseController.js';
import { requireAuth } from '../middleware/auth.js';
import { loadProject } from '../middleware/loadProject.js';
import { validate } from '../middleware/validate.js';
import {
  bugQuerySchema, bugSchema, bugUpdateSchema, projectSchema, projectUpdateSchema,
  runSchema, testCaseQuerySchema, testCaseSchema, testCaseUpdateSchema,
} from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);

router.get('/', projects.listProjects);
router.post('/', validate(projectSchema), projects.createProject);

router.use('/:projectId', loadProject);
router.get('/:projectId', projects.getProject);
router.patch('/:projectId', validate(projectUpdateSchema), projects.updateProject);
router.delete('/:projectId', projects.deleteProject);
router.get('/:projectId/summary', projects.getSummary);
router.get('/:projectId/export/:type', exportCsv);

router.get('/:projectId/test-cases', validate(testCaseQuerySchema, 'query'), testCases.listTestCases);
router.post('/:projectId/test-cases', validate(testCaseSchema), testCases.createTestCase);
router.get('/:projectId/test-cases/:id', testCases.getTestCase);
router.patch('/:projectId/test-cases/:id', validate(testCaseUpdateSchema), testCases.updateTestCase);
router.delete('/:projectId/test-cases/:id', testCases.deleteTestCase);
router.post('/:projectId/test-cases/:id/runs', validate(runSchema), testCases.recordRun);

router.get('/:projectId/bugs', validate(bugQuerySchema, 'query'), bugs.listBugs);
router.post('/:projectId/bugs', validate(bugSchema), bugs.createBug);
router.get('/:projectId/bugs/:id', bugs.getBug);
router.patch('/:projectId/bugs/:id', validate(bugUpdateSchema), bugs.updateBug);
router.delete('/:projectId/bugs/:id', bugs.deleteBug);

export default router;
