import { createProjectService , getUserProjectsService,getSingleProjectService
  ,updateProjectService , deleteProjectService} from "../services/project.service.js";

export const createProject = async (req, res, next) => {
  try {
    const project = await createProjectService(
      req.user._id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: project
    });

  } catch (error) {
    next(error);
  }
};

export const getUserProjects = async (req, res, next) => {
  try {
    const projects = await getUserProjectsService(
      req.user._id
    );

    res.status(200).json({
      success: true,
      count: projects.length,
      data: projects
    });

  } catch (error) {
    next(error);
  }
};


export const getSingleProject = async (req, res, next) => {
  try {
    const project = await getSingleProjectService(
      req.params.id,
      req.user._id
    );

    res.status(200).json({
      success: true,
      data: project
    });

  } catch (error) {
    next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const updatedProject = await updateProjectService(
      req.params.id,
      req.user._id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Project updated successfully",
      data: updatedProject
    });

  } catch (error) {
    next(error);
  }
};

  
export const deleteProject = async (req, res, next) => {
  try {
    await deleteProjectService(
      req.params.id,
      req.user._id
    );

    res.status(200).json({
      success: true,
      message: "Project deleted successfully"
    });

  } catch (error) {
    next(error);
  }
};