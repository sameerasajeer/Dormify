import mongoose from 'mongoose';

const foodFeedbackSchema = new mongoose.Schema(
  {
    residentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resident',
      required: [true, 'Resident ID is required']
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required']
    },
    messMenuId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MessMenu',
      default: null
    },
    date: {
      type: Date,
      default: Date.now
    },
    meal: {
      type: String,
      enum: ['breakfast', 'lunch', 'snacks', 'dinner'],
      required: [true, 'Meal type is required']
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5']
    },
    comment: {
      type: String,
      default: '',
      trim: true
    }
  },
  {
    timestamps: true
  }
);

const FoodFeedback = mongoose.model('FoodFeedback', foodFeedbackSchema);

export { FoodFeedback };
export default FoodFeedback;
