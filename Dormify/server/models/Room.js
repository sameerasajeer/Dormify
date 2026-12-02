import mongoose from 'mongoose';

export const bedSchema = new mongoose.Schema(
  {
    bedNumber: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['available', 'occupied', 'maintenance'],
      default: 'available'
    },
    residentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resident',
      default: null
    }
  },
  { _id: true, timestamps: true }
);

export const Bed = mongoose.model('Bed', bedSchema);

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      unique: true,
      trim: true
    },
    floor: {
      type: Number,
      required: [true, 'Floor number is required']
    },
    type: {
      type: String,
      enum: ['single', 'double', 'triple', 'dormitory'],
      required: [true, 'Room type is required']
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1']
    },
    rentPerBed: {
      type: Number,
      required: [true, 'Rent per bed is required'],
      min: [0, 'Rent per bed cannot be negative']
    },
    amenities: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['available', 'occupied', 'maintenance'],
      default: 'available'
    },
    beds: {
      type: [bedSchema],
      default: []
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    images: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual: occupiedBeds count computed from beds array or Resident collection
roomSchema.virtual('occupiedBeds').get(function () {
  if (this.beds && this.beds.length > 0) {
    return this.beds.filter((b) => b.status === 'occupied').length;
  }
  return 0;
});

roomSchema.virtual('occupiedCount').get(function () {
  return this.occupiedBeds;
});

// Auto-initialize beds on create if not provided
roomSchema.pre('save', function (next) {
  if (!this.beds || this.beds.length === 0) {
    const initialBeds = [];
    for (let i = 1; i <= this.capacity; i++) {
      initialBeds.push({
        bedNumber: `${this.roomNumber}-${String.fromCharCode(64 + i)}`,
        status: 'available',
        residentId: null
      });
    }
    this.beds = initialBeds;
  }

  // Synchronize room status if not maintenance
  if (this.status !== 'maintenance') {
    const occupiedCount = this.beds.filter((b) => b.status === 'occupied').length;
    this.status = occupiedCount >= this.capacity ? 'occupied' : 'available';
  }
  next();
});

export const Room = mongoose.model('Room', roomSchema);
export default Room;
