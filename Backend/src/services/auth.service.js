
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import ApiError from "../utils/apiError.util.js";
import generateToken from "../utils/generateToken.util.js";

const registerUserService = async (userData) => {
    const { name, email, password } = userData;

    // Check whether user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
        throw new ApiError(409, "Email already registered");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await User.create({
        name,
        email,
        password: hashedPassword
    });

    // Return user without password
    const safeUser = user.toObject();
    delete safeUser.password;

    return safeUser;
};

const loginUserService = async (userData) => {
    const { email, password } = userData;

    if (!email?.trim() || !password) {
        throw new ApiError(400, "Email and password are required");
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user and explicitly include password
    const user = await User.findOne({
        email: normalizedEmail
    }).select("+password");

    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }

    // Compare entered password with stored hash
    const isPasswordCorrect = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordCorrect) {
        throw new ApiError(401, "Invalid email or password");
    }

    // Generate JWT
    const token = generateToken(user._id);

    // Remove password before returning user
    const safeUser = user.toObject();
    delete safeUser.password;

    return {
        user: safeUser,
        token
    };
};



const updateProfileService = async (userId, updateData) => {
    const { name, email } = updateData;

    const updates = {};

    if (name !== undefined) {
        if (!name.trim()) {
            throw new ApiError(400, "Name cannot be empty");
        }

        updates.name = name.trim();
    }

    if (email !== undefined) {
        if (!email.trim()) {
            throw new ApiError(400, "Email cannot be empty");
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: userId }
        });

        if (existingUser) {
            throw new ApiError(409, "Email already registered");
        }

        updates.email = normalizedEmail;
    }

    if (Object.keys(updates).length === 0) {
        throw new ApiError(400, "No valid fields provided");
    }

    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: updates },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedUser) {
        throw new ApiError(404, "User not found");
    }

    return updatedUser;
};



export { registerUserService, loginUserService,updateProfileService };




