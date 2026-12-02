import mongoose from 'mongoose';

const messSubscriptionSchema = new mongoose.Schema(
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
    plan: {
      type: String,
      enum: ['fullDay', 'lunchOnly', 'dinnerOnly', 'breakfastDinner'],
      required: [true, 'Subscription plan is required']
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
      default: Date.now
    },
    endDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['active', 'paused', 'cancelled'],
      default: 'active'
    },
    monthlyFee: {
      type: Number,
      required: [true, 'Monthly fee is required'],
      min: [0, 'Monthly fee cannot be negative']
    }
  },
  {
    timestamps: true
  }
);

const MessSubscription = mongoose.model('MessSubscription', messSubscriptionSchema);

export { MessSubscription };
export default MessSubscription;
