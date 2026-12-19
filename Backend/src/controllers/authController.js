import {registerUserService, loginUserService,updateProfileService} from "../services/authService.js";

const registerUser = async (req, res, next) => {
  try {
    const user = await registerUserService(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req, res, next) => {
    try {
        const result = await loginUserService(req.body);

        const { user, token } = result;

        res.cookie("eventflow_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production"
                ? "none"
                : "lax",
            maxAge: 15 * 60 * 1000,
            path: "/"
        });

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                user
            }
        });

    } catch (error) {
        next(error);
    }
};


const getProfile = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            message: "Profile fetched successfully",
            data: {
                user: req.user
            }
        });
    } catch (error) {
        next(error);
    }
};


const logoutUser = async (req, res) => {
    res.clearCookie("eventflow_token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production"
            ? "none"
            : "lax",
        path: "/"
    });

    res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
};

import {
    updateProfileService
} from "../services/authService.js";

const updateProfile = async (req, res, next) => {
    try {
        const updatedUser = await updateProfileService(
            req.user._id,
            req.body
        );

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: {
                user: updatedUser
            }
        });

    } catch (error) {
        next(error);
    }
};




export { registerUser, loginUser ,getProfile,logoutUser, updateProfile};
