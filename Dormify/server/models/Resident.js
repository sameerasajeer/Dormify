import mongoose from 'mongoose';

const residentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      required: [true, 'User ID reference is required']
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      default: null
    },
    bedNumber: {
      type: String,
      default: null,
      trim: true
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      default: '',
      trim: true
    },
    emergencyContact: {
      name: {
        type: String,
        default: '',
        trim: true
      },
      phone: {
        type: String,
        default: '',
        trim: true
      },
      relation: {
        type: String,
        default: '',
        trim: true
      }
    },
    address: {
      type: String,
      default: '',
      trim: true
    },
    idType: {
      type: String,
      enum: ['passport', 'nationalId', 'drivingLicense'],
      default: 'nationalId'
    },
    idNumber: {
      type: String,
      default: '',
      trim: true
    },
    checkInDate: {
      type: Date,
      default: Date.now
    },
    checkOutDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['active', 'checkedOut', 'pending'],
      default: 'pending'
    },
    photoUrl: {
      type: String,
      default: ''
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

// Unique compound index: No two active residents can occupy the same bed in the same room
residentSchema.index(
  { roomId: 1, bedNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: 'active'
    }
  }
);

const Resident = mongoose.model('Resident', residentSchema);

export { Resident };
export default Resident;
