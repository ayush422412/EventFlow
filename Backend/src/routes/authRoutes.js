
import express from "express";

  import { registerUser,loginUser,getProfile,logoutUser,updateProfile ,updateProject} from "../controllers/authController.js";
import protect from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validate.js";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
} from "../validators/authValidator.js";


const router = express.Router();

router.post(
  "/register",
  validate(registerSchema),
  registerUser
);

router.post(
  "/login",
  validate(loginSchema),
  loginUser
);
router.get("/profile", protect, getProfile);
router.post("/logout", logoutUser);
router.patch(
  "/profile",
  protect,
  validate(updateProfileSchema),
  updateProfile
);
router.patch("/:id", protect, updateProject);


export default router;
