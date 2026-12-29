import Project from "../models/project.model.js";
import ApiError from "../utils/apiError.util.js";

function metadata({ status, environment }) {
  if (status !== undefined && !["Active","Draft","Archived"].includes(status)) throw new ApiError(400,"Invalid status");
  if (environment !== undefined && !["Production","Staging","Development"].includes(environment)) throw new ApiError(400,"Invalid environment");
  return { ...(status && {status}), ...(environment && {environment}) };
}

export const createProjectService = async (userId, projectData) => {
  const { name, description } = projectData;

  if (!name || !name.trim()) {
    throw new ApiError(400, "Project name is required");
  }

  const project = await Project.create({
    name: name.trim(),
    description: description?.trim() || "",
    ...metadata(projectData), owner: userId
  });

  return project;
};


export const getUserProjectsService = async (userId) => {
  const projects = await Project.find({
    owner: userId
  }).sort({ createdAt: -1 });

  return projects;
};



export const getSingleProjectService = async (projectId, userId) => {
  const project = await Project.findOne({
    _id: projectId,
    owner: userId
  });

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  return project;
};



export const updateProjectService = async (
  projectId,
  userId,
  updateData
) => {
  const { name, description } = updateData;

  const updates = metadata(updateData);

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      throw new ApiError(400, "Project name cannot be empty");
    }

    updates.name = name.trim();
  }

  if (description !== undefined) {
    if (typeof description !== "string") {
      throw new ApiError(400, "Description must be a string");
    }

    updates.description = description.trim();
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "No valid fields provided");
  }

  const updatedProject = await Project.findOneAndUpdate(
    {
      _id: projectId,
      owner: userId
    },
    {
      $set: updates
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!updatedProject) {
    throw new ApiError(404, "Project not found");
  }

  return updatedProject;
};


export const deleteProjectService = async (projectId, userId) => {
  const deletedProject = await Project.findOneAndDelete({
    _id: projectId,
    owner: userId
  });

  if (!deletedProject) {
    throw new ApiError(404, "Project not found");
  }

  return deletedProject;
};