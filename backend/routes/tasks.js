
const express = require("express");
const db = require("../db");
const authenticateToken = require("../middleware/authMiddleware");

const router = express.Router();

const allowedStatuses = ["Pending", "In Progress", "Completed"];

// CREATE TASK
router.post("/", authenticateToken, async (req, res) => {
    try {
        const { title, description, due_date, status } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: "Task title is required."
            });
        }

        const taskStatus = status || "Pending";

        if (!allowedStatuses.includes(taskStatus)) {
            return res.status(400).json({
                message: "Invalid task status."
            });
        }

        const [result] = await db.query(
            `INSERT INTO tasks
            (user_id, title, description, due_date, status)
            VALUES (?, ?, ?, ?, ?)`,
            [
                req.user.id,
                title.trim(),
                description || null,
                due_date || null,
                taskStatus
            ]
        );

        res.status(201).json({
            message: "Task created successfully!",
            taskId: result.insertId
        });

    } catch (error) {
        console.error("Create task error:", error);
        res.status(500).json({
            message: "Could not create task."
        });
    }
});

// VIEW ALL TASKS
router.get("/", authenticateToken, async (req, res) => {
    try {
        const [tasks] = await db.query(
            `SELECT id, title, description,
             DATE_FORMAT(due_date, '%Y-%m-%d') AS due_date,
             status, created_at, updated_at
             FROM tasks
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        res.json({ tasks });

    } catch (error) {
        console.error("Get tasks error:", error);
        res.status(500).json({
            message: "Could not retrieve tasks."
        });
    }
});

// UPDATE TASK
router.put("/:id", authenticateToken, async (req, res) => {
    try {
        const { title, description, due_date, status } = req.body;
        const taskId = req.params.id;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: "Task title is required."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid task status."
            });
        }

        const [result] = await db.query(
            `UPDATE tasks
             SET title = ?, description = ?, due_date = ?, status = ?
             WHERE id = ? AND user_id = ?`,
            [
                title.trim(),
                description || null,
                due_date || null,
                status,
                taskId,
                req.user.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Task not found."
            });
        }

        res.json({
            message: "Task updated successfully!"
        });

    } catch (error) {
        console.error("Update task error:", error);
        res.status(500).json({
            message: "Could not update task."
        });
    }
});

// DELETE TASK
router.delete("/:id", authenticateToken, async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM tasks WHERE id = ? AND user_id = ?",
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Task not found."
            });
        }

        res.json({
            message: "Task deleted successfully!"
        });

    } catch (error) {
        console.error("Delete task error:", error);
        res.status(500).json({
            message: "Could not delete task."
        });
    }
});

module.exports = router;
