
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import ApiError from "../utils/apiError.util.js";

const protect = async (req, res, next) => {
    try {
        const header = req.headers.authorization;
        const token = header?.startsWith("Bearer ")
            ? header.slice(7)
            : req.cookies?.eventflow_token;

        if (!token) {
            throw new ApiError(401, "Not authorized, token missing");
        }

        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Find user from token ID
        const user = await User.findById(decoded.id);

        if (!user) {
            throw new ApiError(401, "User no longer exists");
        }

        // Attach user to request
        req.user = user;

        // Allow next middleware/controller
        next();

    } catch (error) {
        if (error instanceof ApiError) {
            return next(error);
        }

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return next(new ApiError(401, "Invalid or expired token"));
        }

        next(error);
    }
};

export default protect;
