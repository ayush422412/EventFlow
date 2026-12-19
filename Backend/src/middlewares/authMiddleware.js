
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

const protect = async (req, res, next) => {
    try {
        // Get authorization header
        const authHeader = req.headers.authorization;

        // Check whether token exists
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            throw new ApiError(401, "Not authorized, token missing");
        }

        // Extract token
        const token = authHeader.split(" ")[1];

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
