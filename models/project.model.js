import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
    name: {
        type: String,
        lowercase: true,
        required: true,
        trim: true,
        unique: [true, 'Project name must be unique'],
    },

    // 👇 Explicitly store the owner of the project
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },

    // 👇 Collaborators (including the owner if you want)
    users: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'user'
        }
    ],

    fileTree: {
        type: Object,
        default: {}
    },
}, { timestamps: true });

const Project = mongoose.model('project', projectSchema);

export default Project;
