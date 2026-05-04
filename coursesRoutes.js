// coursesRoutes.js - Course API Routes
// ====================================
// Handles all CRUD operations for courses

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Import Course model - adjust path if in different folder
const courseSchema = new (require('mongoose')).Schema(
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

const Course = mongoose.model('Course', courseSchema);

// ============================================
// 1. CREATE COURSE - POST /courses
// ============================================
router.post('/', async (req, res) => {
    try {
        const { title, description, instructor, price, category, enrolledStudents } = req.body;

        // Validation
        if (!title || !description || !instructor || price === undefined || !category) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['title', 'description', 'instructor', 'price', 'category']
            });
        }

        // Create course
        const course = new Course({
            title,
            description,
            instructor,
            price,
            category,
            enrolledStudents: enrolledStudents || 0
        });

        // Save to database
        await course.save();

        res.status(201).json({
            success: true,
            message: 'Course created successfully',
            data: course
        });

    } catch (error) {
        console.error('Error creating course:', error);
        
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                error: 'Validation Error',
                details: messages
            });
        }

        res.status(500).json({
            error: 'Failed to create course',
            message: error.message
        });
    }
});

// ============================================
// 2. GET ALL COURSES - GET /courses
// ============================================
router.get('/', async (req, res) => {
    try {
        // Query parameters for filtering
        const { category, minPrice, maxPrice, instructor, sort } = req.query;
        
        let query = {};

        // Build query filters
        if (category) {
            query.category = category;
        }

        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = parseFloat(minPrice);
            if (maxPrice) query.price.$lte = parseFloat(maxPrice);
        }

        if (instructor) {
            query.instructor = new RegExp(instructor, 'i');
        }

        // Execute query
        let courses = Course.find(query);

        // Sorting
        if (sort) {
            courses = courses.sort(sort);
        } else {
            courses = courses.sort({ createdAt: -1 });
        }

        // Execute and get results
        const allCourses = await courses.exec();

        res.status(200).json({
            success: true,
            count: allCourses.length,
            data: allCourses
        });

    } catch (error) {
        console.error('Error fetching courses:', error);
        res.status(500).json({
            error: 'Failed to fetch courses',
            message: error.message
        });
    }
});

// ============================================
// 3. GET SINGLE COURSE - GET /courses/:id
// ============================================
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: 'Invalid course ID format',
                message: 'Please provide a valid MongoDB ObjectId'
            });
        }

        // Find course
        const course = await Course.findById(id);

        if (!course) {
            return res.status(404).json({
                error: 'Course not found',
                message: `No course found with ID: ${id}`
            });
        }

        res.status(200).json({
            success: true,
            data: course
        });

    } catch (error) {
        console.error('Error fetching course:', error);
        res.status(500).json({
            error: 'Failed to fetch course',
            message: error.message
        });
    }
});

// ============================================
// 4. UPDATE COURSE - PUT /courses/:id
// ============================================
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: 'Invalid course ID format',
                message: 'Please provide a valid MongoDB ObjectId'
            });
        }

        // Don't allow updating timestamps manually
        delete updateData.createdAt;
        delete updateData._id;

        // Validate fields if provided
        const allowedFields = ['title', 'description', 'instructor', 'price', 'category', 'enrolledStudents', 'rating', 'reviews', 'isPublished'];
        const providedFields = Object.keys(updateData);
        const invalidFields = providedFields.filter(field => !allowedFields.includes(field));

        if (invalidFields.length > 0) {
            return res.status(400).json({
                error: 'Invalid fields',
                message: `Cannot update fields: ${invalidFields.join(', ')}`
            });
        }

        // Update course
        const course = await Course.findByIdAndUpdate(
            id,
            updateData,
            {
                new: true,
                runValidators: true
            }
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
        console.error('Error updating course:', error);
        
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                error: 'Validation Error',
                details: messages
            });
        }

        res.status(500).json({
            error: 'Failed to update course',
            message: error.message
        });
    }
});

// ============================================
// 5. DELETE COURSE - DELETE /courses/:id
// ============================================
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: 'Invalid course ID format',
                message: 'Please provide a valid MongoDB ObjectId'
            });
        }

        // Delete course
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
        console.error('Error deleting course:', error);
        res.status(500).json({
            error: 'Failed to delete course',
            message: error.message
        });
    }
});

module.exports = router;
