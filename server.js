// server.js - Main Express Application File
// ==========================================
// This is the main entry point for the backend REST API

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// MongoDB Connection
const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/courses_db';
        
        await mongoose.connect(mongoURI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        
        console.log('✓ MongoDB Connected Successfully');
    } catch (error) {
        console.error('✗ MongoDB Connection Failed:', error.message);
        process.exit(1);
    }
};

connectDB();

// Routes
const coursesRouter = require('./routes/courses');
app.use('/courses', coursesRouter);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Online Courses API',
        version: '1.0.0',
        endpoints: {
            'POST /courses': 'Create a new course',
            'GET /courses': 'Get all courses',
            'GET /courses/:id': 'Get a specific course',
            'PUT /courses/:id': 'Update a course',
            'DELETE /courses/:id': 'Delete a course'
        }
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    
    if (err.name === 'ValidationError') {
        return res.status(400).json({ 
            error: 'Validation Error', 
            message: err.message 
        });
    }
    
    if (err.name === 'CastError') {
        return res.status(400).json({ 
            error: 'Invalid ID format',
            message: 'The provided ID is not a valid MongoDB ObjectId'
        });
    }
    
    res.status(500).json({ 
        error: 'Internal Server Error',
        message: err.message 
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ 
        error: 'Not Found',
        message: `Cannot ${req.method} ${req.path}` 
    });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ API Documentation: http://localhost:${PORT}`);
});

module.exports = app;
