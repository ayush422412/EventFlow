import express from "express";

import { createProject ,getUserProjects, getSingleProject} from "../controllers/projectController.js";
import protect from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createProject);
router.get('/',protect,getUserProjects)
router.get("/:id", protect, getSingleProject);

export default router;