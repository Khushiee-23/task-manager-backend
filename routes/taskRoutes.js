const express = require('express');
const router = express.Router();
const {
    getTasks,
    getTask,
    createTask,
    updateTask,
    deleteTask,
    getTaskStats,
    reorderTasks,
    getUserTags,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

// Protect all routes
router.use(protect);

// Statistics route (should be before /:id to avoid conflicts)
router.get('/stats/summary', getTaskStats);

// Tags route
router.get('/tags', getUserTags);

// Reorder route
router.put('/reorder', reorderTasks);

// Main CRUD routes
router.route('/').get(getTasks).post(createTask);

router.route('/:id').get(getTask).put(updateTask).delete(deleteTask);

module.exports = router;