import ApiError from "../utils/apiError.util.js";

const errorMiddleware = (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const statusCode = err.statusCode || err.status || 500;
    let message = "Internal Server Error";
    if (statusCode >= 400 && statusCode < 500) {
        message = err instanceof ApiError ? err.message : "Invalid request";
        if (err.type === "entity.parse.failed") message = "Invalid JSON body";
    }

    res.status(statusCode).json({
        success: false,
        message
    });
};

export default errorMiddleware;
