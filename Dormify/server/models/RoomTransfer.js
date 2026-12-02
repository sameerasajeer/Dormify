import mongoose from 'mongoose';

const roomTransferSchema = new mongoose.Schema(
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
    fromRoomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: [true, 'Current room ID is required']
    },
    fromBedNumber: {
      type: String,
      required: [true, 'Current bed number is required'],
      trim: true
    },
    toRoomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: [true, 'Destination room ID is required']
    },
    toBedNumber: {
      type: String,
      required: [true, 'Destination bed number is required'],
      trim: true
    },
    reason: {
      type: String,
      required: [true, 'Reason for room exchange is required'],
      trim: true,
      maxlength: [1000, 'Reason cannot exceed 1000 characters']
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending'
    },
    adminNotes: {
      type: String,
      default: '',
      trim: true
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const RoomTransfer = mongoose.model('RoomTransfer', roomTransferSchema);

export { RoomTransfer };
export default RoomTransfer;

