import express from "express";

import { createProject ,getUserProjects, getSingleProject,deleteProject,updateProject} from "../controllers/project.controller.js";
import protect from "../middlewares/auth.middleware.js";
import { listEventsController, getEventController } from "../controllers/eventHistory.controller.js";

const router = express.Router();

router.get("/:projectId/events", protect, listEventsController);
router.get("/:projectId/events/:eventId", protect, getEventController);

router.post("/", protect, createProject);
router.get('/',protect,getUserProjects)
router.get("/:id", protect, getSingleProject);
router.patch("/:id", protect, updateProject);
router.delete("/:id", protect, deleteProject);

export default router;
