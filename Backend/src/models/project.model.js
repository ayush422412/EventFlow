import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      maxlength: 100
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },

    readers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    environment: { type: String, enum: ["Production","Staging","Development"], default: "Production" },
    status: { type: String, enum: ["Active","Draft","Archived"], default: "Active" },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

const Project = mongoose.model("Project", projectSchema);

export default Project;