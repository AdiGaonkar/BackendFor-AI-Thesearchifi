import projectModel from '../models/project.model.js';
import mongoose from 'mongoose';

/**
 * Create a new project
 */
export const createProject = async ({ name, userId }) => {
    if (!name) {
        throw new Error('Name is required');
    }
    if (!userId) {
        throw new Error('UserId is required');
    }

    let project;
    try {
        project = await projectModel.create({
            name,
            ownerId: userId,          // ✅ Fix: set ownerId
            users: [userId]           // ✅ Owner is also in the users array
        });
    } catch (error) {
        if (error.code === 11000) {
            throw new Error('Project name already exists');
        }
        throw error;
    }

    return project;
};


/**
 * Get all projects for a user
 */
export const getAllProjectByUserId = async ({ userId }) => {
    if (!userId) {
        throw new Error('UserId is required');
    }

    const allUserProjects = await projectModel.find({
        users: userId
    });

    return allUserProjects;
};


/**
 * Add users to a project
 */
export const addUsersToProject = async ({ projectId, users, userId }) => {
    if (!projectId) {
        throw new Error("projectId is required");
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new Error("Invalid projectId");
    }

    if (!users || !Array.isArray(users) || users.some(id => !mongoose.Types.ObjectId.isValid(id))) {
        throw new Error("Invalid userId(s) in users array");
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        throw new Error("Invalid userId");
    }

    // Verify the requesting user is already in the project
    const project = await projectModel.findOne({
        _id: projectId,
        users: userId
    });

    if (!project) {
        throw new Error("User not belong to this project");
    }

    const updatedProject = await projectModel.findOneAndUpdate(
        { _id: projectId },
        { $addToSet: { users: { $each: users } } },
        { new: true }
    );

    return updatedProject;
};


/**
 * Get project by ID
 */
export const getProjectById = async ({ projectId }) => {
    if (!projectId) {
        throw new Error("projectId is required");
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new Error("Invalid projectId");
    }

    const project = await projectModel.findOne({ _id: projectId }).populate('users');

    return project;
};


/**
 * Update the file tree of a project
 */
export const updateFileTree = async ({ projectId, fileTree }) => {
    if (!projectId) {
        throw new Error("projectId is required");
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new Error("Invalid projectId");
    }

    if (!fileTree) {
        throw new Error("fileTree is required");
    }

    const project = await projectModel.findOneAndUpdate(
        { _id: projectId },
        { fileTree },
        { new: true }
    );

    return project;
};


/**
 * Delete a project (only owner can delete)
 */
export const deleteProject = async ({ projectId, userId }) => {
    if (!projectId) {
        throw new Error("projectId is required");
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new Error("Invalid projectId");
    }

    if (!userId) {
        throw new Error("userId is required");
    }

    // Ensure only the owner can delete
    const project = await projectModel.findOne({ _id: projectId, ownerId: userId });
    if (!project) {
        throw new Error("You are not authorized to delete this project");
    }

    await projectModel.deleteOne({ _id: projectId });

    return { success: true, message: "Project deleted successfully" };
};
