const Task = require('../models/Task');
const asyncHandler = require('../middleware/asyncHandler');
const emailService = require('../services/emailService');
// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
const getTasks = asyncHandler(async(req, res) => {
    const { status, priority, sortBy, tags } = req.query;

    // Build query - only get tasks for logged-in user
    let query = { user: req.user.id };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (tags) {
        // Handle multiple tags separated by comma
        const tagArray = tags.split(',').map(tag => tag.trim().toLowerCase());
        query.tags = { $in: tagArray };
    }

    // Sort options
    let sortOptions = {};
    if (sortBy === 'priority') {
        sortOptions = { priority: -1, order: 1, createdAt: -1 };
    } else if (sortBy === 'dueDate') {
        sortOptions = { dueDate: 1, order: 1 };
    } else if (sortBy === 'order') {
        sortOptions = { order: 1, createdAt: -1 };
    } else {
        sortOptions = { order: 1, createdAt: -1 };
    }

    const tasks = await Task.find(query).sort(sortOptions);

    res.status(200).json({
        success: true,
        count: tasks.length,
        data: tasks,
    });
});

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
const getTask = asyncHandler(async(req, res) => {
    const task = await Task.findOne({
        _id: req.params.id,
        user: req.user.id
    });

    if (!task) {
        res.status(404);
        throw new Error('Task not found');
    }

    res.status(200).json({
        success: true,
        data: task,
    });
});

// @desc    Create new task
// @route   POST /api/tasks
// @access  Private
const createTask = asyncHandler(async(req, res) => {
    const { title, description, status, priority, dueDate, tags } = req.body;

    if (!title) {
        res.status(400);
        throw new Error('Please provide a task title');
    }

    const task = await Task.create({
        user: req.user.id,
        title,
        description,
        status,
        priority,
        dueDate,
        tags,
        order: 0,
    });

    // DEBUG: Check email configuration
    console.log('=== EMAIL DEBUG ===');
    console.log('EMAIL_NOTIFICATIONS_ENABLED:', process.env.EMAIL_NOTIFICATIONS_ENABLED);
    console.log('EMAIL_USER:', process.env.EMAIL_USER);
    console.log('EMAIL_PASSWORD exists:', !!process.env.EMAIL_PASSWORD);

    // Send email notification
    if (process.env.EMAIL_NOTIFICATIONS_ENABLED === 'true') {
        console.log('✅ Email notifications are enabled');
        try {
            const User = require('../models/User');
            const emailService = require('../services/emailService');

            const user = await User.findById(req.user.id);

            if (!user) {
                console.log('❌ User not found');
            } else {
                console.log('📧 Attempting to send email to:', user.email);
                await emailService.sendTaskCreatedEmail(user, task);
                console.log('✅ Email sent successfully!');
            }

        } catch (emailError) {
            console.error('❌ Email error:', emailError.message);
        }
    } else {
        console.log('❌ Email notifications are disabled');
    }

    res.status(201).json({
        success: true,
        data: task,
    });
});

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = asyncHandler(async(req, res) => {
    let task = await Task.findOne({
        _id: req.params.id,
        user: req.user.id
    });

    if (!task) {
        res.status(404);
        throw new Error('Task not found or you do not have permission to update it');
    }

    task = await Task.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
    });

    res.status(200).json({
        success: true,
        data: task,
    });
});

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = asyncHandler(async(req, res) => {
    const task = await Task.findOne({
        _id: req.params.id,
        user: req.user.id
    });

    if (!task) {
        res.status(404);
        throw new Error('Task not found or you do not have permission to delete it');
    }

    await task.deleteOne();

    res.status(200).json({
        success: true,
        data: {},
        message: 'Task deleted successfully',
    });
});

// @desc    Get task statistics
// @route   GET /api/tasks/stats/summary
// @access  Private
const getTaskStats = asyncHandler(async(req, res) => {
    const stats = await Task.aggregate([
        { $match: { user: req.user._id } },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
            },
        },
    ]);

    const priorityStats = await Task.aggregate([
        { $match: { user: req.user._id } },
        {
            $group: {
                _id: '$priority',
                count: { $sum: 1 },
            },
        },
    ]);

    res.status(200).json({
        success: true,
        data: {
            statusStats: stats,
            priorityStats: priorityStats,
        },
    });
});

// @desc    Reorder tasks (for drag and drop)
// @route   PUT /api/tasks/reorder
// @access  Private
const reorderTasks = asyncHandler(async(req, res) => {
    const { taskOrders } = req.body; // Array of { id, order }

    if (!taskOrders || !Array.isArray(taskOrders)) {
        res.status(400);
        throw new Error('Please provide taskOrders array');
    }

    // Update all task orders
    const updatePromises = taskOrders.map(({ id, order }) =>
        Task.findOneAndUpdate({ _id: id, user: req.user.id }, { order }, { new: true })
    );

    await Promise.all(updatePromises);

    res.status(200).json({
        success: true,
        message: 'Tasks reordered successfully',
    });
});

// @desc    Get all unique tags for user
// @route   GET /api/tasks/tags
// @access  Private
const getUserTags = asyncHandler(async(req, res) => {
    const tasks = await Task.find({ user: req.user.id });

    // Extract all unique tags
    const tagsSet = new Set();
    tasks.forEach(task => {
        if (task.tags && task.tags.length > 0) {
            task.tags.forEach(tag => tagsSet.add(tag));
        }
    });

    const tags = Array.from(tagsSet).sort();

    res.status(200).json({
        success: true,
        data: tags,
    });
});

module.exports = {
    getTasks,
    getTask,
    createTask,
    updateTask,
    deleteTask,
    getTaskStats,
    reorderTasks,
    getUserTags,
};