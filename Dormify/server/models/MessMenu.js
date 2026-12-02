import mongoose from 'mongoose';

const messMenuSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Date is required']
    },
    dateString: {
      type: String,
      unique: true,
      sparse: true,
      trim: true
    },
    dayOfWeek: {
      type: String,
      enum: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday'
      ],
      required: [true, 'Day of the week is required']
    },
    breakfast: {
      type: String,
      required: [true, 'Breakfast menu is required'],
      trim: true
    },
    lunch: {
      type: String,
      required: [true, 'Lunch menu is required'],
      trim: true
    },
    snacks: {
      type: String,
      default: '',
      trim: true
    },
    dinner: {
      type: String,
      required: [true, 'Dinner menu is required'],
      trim: true
    },
    specialNote: {
      type: String,
      default: '',
      trim: true
    },
    isVeg: {
      type: Boolean,
      default: false
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

messMenuSchema.pre('validate', function (next) {
  if (this.date) {
    const d = new Date(this.date);
    this.dateString = d.toISOString().split('T')[0];
  }
  next();
});

const MessMenu = mongoose.model('MessMenu', messMenuSchema);

export { MessMenu };
export default MessMenu;
