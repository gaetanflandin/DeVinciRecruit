
import express from "express";

const router = express.Router();

// Available rooms
const rooms = [
    { id: 1, name: "A101", capacity: 4 },
    { id: 2, name: "A102", capacity: 6 },
    { id: 3, name: "B201", capacity: 4 },
    { id: 4, name: "B202", capacity: 8 }
];

// Interviews
let interviews = [
    {
        id: 1,
        associationId: 1,
        roomId: 1,
        date: "2026-12-10",
        startTime: "10:00",
        endTime: "10:30",
        studentId: null,
        status: "available"
    }
];

// Check if a room is already occupied
function hasConflict(roomId, date, startTime, endTime, excludedId = null) {
    return interviews.some(interview =>
        interview.roomId === Number(roomId) &&
        interview.date === date &&
        interview.id !== excludedId &&
        interview.status !== "cancelled" &&
        startTime < interview.endTime &&
        endTime > interview.startTime
    );
}

// GET all available rooms
router.get("/rooms", (req, res) => {
    res.status(200).json(rooms);
});

// GET rooms available for a specific date and time
router.get("/rooms/available", (req, res) => {
    const { date, startTime, endTime } = req.query;

    if (!date || !startTime || !endTime || startTime >= endTime) {
        return res.status(400).json({
            error: "Missing or invalid date and time"
        });
    }

    const availableRooms = rooms.filter(room =>
        !hasConflict(room.id, date, startTime, endTime)
    );

    res.status(200).json(availableRooms);
});

// GET all interviews
router.get("/", (req, res) => {
    res.status(200).json(interviews);
});

// GET available interviews
router.get("/available", (req, res) => {
    const available = interviews.filter(
        interview => interview.status === "available"
    );

    res.status(200).json(available);
});

// GET interview by ID
router.get("/:id", (req, res) => {
    const interview = interviews.find(
        i => i.id === Number(req.params.id)
    );

    if (!interview) {
        return res.status(404).json({
            error: "Interview not found"
        });
    }

    res.status(200).json(interview);
});

// POST create a new interview
router.post("/", (req, res) => {
    const {
        associationId,
        roomId,
        date,
        startTime,
        endTime
    } = req.body;

    if (!associationId || !roomId || !date ||
        !startTime || !endTime || startTime >= endTime) {
        return res.status(400).json({
            error: "Missing or invalid fields"
        });
    }

    const room = rooms.find(r => r.id === Number(roomId));

    if (!room) {
        return res.status(404).json({
            error: "Room not found"
        });
    }

    if (hasConflict(roomId, date, startTime, endTime)) {
        return res.status(409).json({
            error: "Room already occupied"
        });
    }

    const newInterview = {
        id: interviews.length
            ? Math.max(...interviews.map(i => i.id)) + 1
            : 1,
        associationId: Number(associationId),
        roomId: Number(roomId),
        date,
        startTime,
        endTime,
        studentId: null,
        status: "available"
    };

    interviews.push(newInterview);

    res.status(201).json(newInterview);
});

// POST book an interview
router.post("/:id/book", (req, res) => {
    const interview = interviews.find(
        i => i.id === Number(req.params.id)
    );

    const { studentId } = req.body;

    if (!interview) {
        return res.status(404).json({
            error: "Interview not found"
        });
    }

    if (!studentId) {
        return res.status(400).json({
            error: "Student ID required"
        });
    }

    if (interview.status !== "available") {
        return res.status(409).json({
            error: "Interview not available"
        });
    }

    interview.studentId = studentId;
    interview.status = "booked";

    res.status(200).json(interview);
});

// PUT update an interview
router.put("/:id", (req, res) => {
    const id = Number(req.params.id);

    const index = interviews.findIndex(i => i.id === id);

    if (index === -1) {
        return res.status(404).json({
            error: "Interview not found"
        });
    }

    const updated = {
        ...interviews[index],
        ...req.body,
        id
    };

    if (
        !updated.associationId ||
        !rooms.some(r => r.id === Number(updated.roomId)) ||
        !updated.date ||
        !updated.startTime ||
        !updated.endTime ||
        updated.startTime >= updated.endTime
    ) {
        return res.status(400).json({
            error: "Invalid interview information"
        });
    }

    if (updated.status !== "cancelled" &&
        hasConflict(
            updated.roomId,
            updated.date,
            updated.startTime,
            updated.endTime,
            id
        )) {
        return res.status(409).json({
            error: "Room already occupied"
        });
    }

    interviews[index] = {
        ...updated,
        roomId: Number(updated.roomId),
        associationId: Number(updated.associationId)
    };

    res.status(200).json(interviews[index]);
});

// DELETE an interview
router.delete("/:id", (req, res) => {
    const id = Number(req.params.id);

    const initialLength = interviews.length;

    interviews = interviews.filter(i => i.id !== id);

    if (interviews.length === initialLength) {
        return res.status(404).json({
            error: "Interview not found"
        });
    }

    res.status(204).end();
});

export default router;
