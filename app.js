// app.js - Complete Express Server (All-in-One Version)
// =======================================================
// This is a complete, self-contained version of the API

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// =====================
// MongoDB Connection
// =====================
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

// =====================
// Mongoose Schema
// =====================
const courseSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Please provide a course title'],
            trim: true,
            maxlength: [100, 'Title cannot exceed 100 characters']
        },
        description: {
            type: String,
            required: [true, 'Please provide a course description'],
            trim: true,
            maxlength: [1000, 'Description cannot exceed 1000 characters']
        },
        instructor: {
            type: String,
            required: [true, 'Please provide instructor name'],
            trim: true
        },
        price: {
            type: Number,
            required: [true, 'Please provide course price'],
            min: [0, 'Price cannot be negative'],
            max: [10000, 'Price cannot exceed 10000']
        },
        category: {
            type: String,
            required: [true, 'Please provide course category'],
            trim: true,
            enum: {
                values: ['Programming', 'Design', 'Business', 'Language', 'Lifestyle', 'Other'],
                message: 'Category must be one of: Programming, Design, Business, Language, Lifestyle, Other'
            }
        },
        enrolledStudents: {
            type: Number,
            default: 0,
            min: [0, 'Enrolled students cannot be negative']
        },
        rating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },
        reviews: {
            type: Number,
            default: 0
        },
        isPublished: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

courseSchema.index({ title: 'text', description: 'text', category: 1 });

const Course = mongoose.model('Course', courseSchema);

// =====================
// Root Endpoint
// =====================
app.get('/', (req, res) => {
    res.json({
        message: 'Online Courses REST API',
        version: '1.0.0',
        author: 'Mohamed Haitham (22p0156)',
        endpoints: {
            'POST /courses': 'Create a new course',
            'GET /courses': 'Get all courses (with filtering)',
            'GET /courses/:id': 'Get a specific course by ID',
            'PUT /courses/:id': 'Update a course',
            'DELETE /courses/:id': 'Delete a course'
        }
    });
});

// =====================
// 1. CREATE COURSE
// =====================
app.post('/courses', async (req, res) => {
    try {
        const { title, description, instructor, price, category, enrolledStudents } = req.body;

        if (!title || !description || !instructor || price === undefined || !category) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['title', 'description', 'instructor', 'price', 'category']
            });
        }

        const course = new Course({
            title,
            description,
            instructor,
            price,
            category,
            enrolledStudents: enrolledStudents || 0
        });

        await course.save();

        res.status(201).json({
            success: true,
            message: 'Course created successfully',
            data: course
        });

    } catch (error) {
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ error: 'Validation Error', details: messages });
        }
        res.status(500).json({ error: 'Failed to create course', message: error.message });
    }
});

// =====================
// 2. GET ALL COURSES
// =====================
app.get('/courses', async (req, res) => {
    try {
        const { category, minPrice, maxPrice, instructor, sort } = req.query;
        
        let query = {};

        if (category) query.category = category;

        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = parseFloat(minPrice);
            if (maxPrice) query.price.$lte = parseFloat(maxPrice);
        }

        if (instructor) {
            query.instructor = new RegExp(instructor, 'i');
        }

        let courses = Course.find(query);
        courses = sort ? courses.sort(sort) : courses.sort({ createdAt: -1 });

        const allCourses = await courses.exec();

        res.status(200).json({
            success: true,
            count: allCourses.length,
            data: allCourses
        });

    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch courses', message: error.message });
    }
});

// =====================
// 3. GET SINGLE COURSE
// =====================
app.get('/courses/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: 'Invalid course ID format',
                message: 'Please provide a valid MongoDB ObjectId'
            });
        }

        const course = await Course.findById(id);

        if (!course) {
            return res.status(404).json({
                error: 'Course not found',
                message: `No course found with ID: ${id}`
            });
        }

        res.status(200).json({ success: true, data: course });

    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch course', message: error.message });
    }
});

// =====================
// 4. UPDATE COURSE
// =====================
app.put('/courses/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: 'Invalid course ID format',
                message: 'Please provide a valid MongoDB ObjectId'
            });
        }

        delete updateData.createdAt;
        delete updateData._id;

        const allowedFields = ['title', 'description', 'instructor', 'price', 'category', 'enrolledStudents', 'rating', 'reviews', 'isPublished'];
        const providedFields = Object.keys(updateData);
        const invalidFields = providedFields.filter(field => !allowedFields.includes(field));

        if (invalidFields.length > 0) {
            return res.status(400).json({
                error: 'Invalid fields',
                message: `Cannot update fields: ${invalidFields.join(', ')}`
            });
        }

        const course = await Course.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!course) {
            return res.status(404).json({
                error: 'Course not found',
                message: `No course found with ID: ${id}`
            });
        }

        res.status(200).json({
            success: true,
            message: 'Course updated successfully',
            data: course
        });

    } catch (error) {
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ error: 'Validation Error', details: messages });
        }
        res.status(500).json({ error: 'Failed to update course', message: error.message });
    }
});

// =====================
// 5. DELETE COURSE
// =====================
app.delete('/courses/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: 'Invalid course ID format',
                message: 'Please provide a valid MongoDB ObjectId'
            });
        }

        const course = await Course.findByIdAndDelete(id);

        if (!course) {
            return res.status(404).json({
                error: 'Course not found',
                message: `No course found with ID: ${id}`
            });
        }

        res.status(200).json({
            success: true,
            message: 'Course deleted successfully',
            data: { deletedId: id }
        });

    } catch (error) {
        res.status(500).json({ error: 'Failed to delete course', message: error.message });
    }
});

// =====================
// Error Handling
// =====================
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

// =====================
// Start Server
// =====================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ API Documentation: http://localhost:${PORT}`);
    console.log(`✓ Ready for testing with Postman`);
});

module.exports = app;
