import * as projectService from '../services/project.service.js';
import userModel from '../models/user.model.js';
import { validationResult } from 'express-validator';

// ✅ Create Project
export const createProject = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
        const { name } = req.body;
        const loggedInUser = await userModel.findOne({ email: req.user.email });

        if (!loggedInUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const newProject = await projectService.createProject({
            name,
            userId: loggedInUser._id
        });

        return res.status(201).json({ success: true, project: newProject });
    } catch (err) {
        console.error('Create Project Error:', err);
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ✅ Get All Projects
export const getAllProject = async (req, res) => {
    try {
        const loggedInUser = await userModel.findOne({ email: req.user.email });

        if (!loggedInUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const allUserProjects = await projectService.getAllProjectByUserId({
            userId: loggedInUser._id
        });

        return res.status(200).json({ success: true, projects: allUserProjects });
    } catch (err) {
        console.error('Get All Projects Error:', err);
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ✅ Add User to Project
export const addUserToProject = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
        const { projectId, users } = req.body;
        const loggedInUser = await userModel.findOne({ email: req.user.email });

        if (!loggedInUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const project = await projectService.addUsersToProject({
            projectId,
            users,
            userId: loggedInUser._id
        });

        return res.status(200).json({ success: true, project });
    } catch (err) {
        console.error('Add User Error:', err);
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ✅ Get Project by ID
export const getProjectById = async (req, res) => {
    const { projectId } = req.params;

    try {
        const project = await projectService.getProjectById({ projectId });

        if (!project) {
            return res.status(404).json({ success: false, message: 'Project not found' });
        }

        return res.status(200).json({ success: true, project });
    } catch (err) {
        console.error('Get Project By ID Error:', err);
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ✅ Update File Tree
export const updateFileTree = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
        const { projectId, fileTree } = req.body;

        const project = await projectService.updateFileTree({ projectId, fileTree });

        if (!project) {
            return res.status(404).json({ success: false, message: 'Project not found' });
        }

        return res.status(200).json({ success: true, project });
    } catch (err) {
        console.error('Update File Tree Error:', err);
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ✅ Delete Project
export const deleteProject = async (req, res) => {
    const { projectId } = req.params;

    try {
        const loggedInUser = await userModel.findOne({ email: req.user.email });

        if (!loggedInUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const deleted = await projectService.deleteProject({
            projectId,
            userId: loggedInUser._id
        });

        if (!deleted) {
            return res.status(404).json({ success: false, message: 'Project not found or not authorized' });
        }

        return res.status(200).json({ success: true, message: 'Project deleted successfully' });
    } catch (err) {
        console.error('Delete Project Error:', err);
        return res.status(500).json({ success: false, message: err.message });
    }
};
