
import express from "express";

  import { registerUser,loginUser,getProfile,logoutUser,updateProfile } from "../controllers/auth.controller.js";
import protect from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
} from "../validators/auth.validator.js";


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



export default router;
