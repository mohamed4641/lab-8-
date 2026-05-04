// Course.js - Mongoose Course Schema
// ===================================
// Defines the Course model for MongoDB

const mongoose = require('mongoose');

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
    {
        timestamps: true  // Automatically adds createdAt and updatedAt
    }
);

// Create index for better query performance
courseSchema.index({ title: 'text', description: 'text', category: 1 });

module.exports = mongoose.model('Course', courseSchema);
