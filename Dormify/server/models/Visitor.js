import mongoose from 'mongoose';

const visitorSchema = new mongoose.Schema(
  {
    residentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resident',
      required: [true, 'Resident reference is required']
    },
    residentUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Resident User reference is required']
    },
    visitorName: {
      type: String,
      required: [true, 'Visitor name is required'],
      trim: true
    },
    visitorPhone: {
      type: String,
      required: [true, 'Visitor phone is required'],
      trim: true
    },
    purpose: {
      type: String,
      required: [true, 'Purpose of visit is required'],
      trim: true
    },
    entryTime: {
      type: Date,
      default: Date.now
    },
    exitTime: {
      type: Date,
      default: null
    },
    idProof: {
      type: String,
      default: '',
      trim: true
    },
    idProofType: {
      type: String,
      default: 'Aadhaar Card',
      enum: ['Aadhaar Card', 'Driving Licence', 'PAN Card', 'Passport', 'Voter ID', 'Govt/College ID', 'Other']
    },
    idProofNumber: {
      type: String,
      default: '',
      trim: true
    },
    idProofDocument: {
      type: String,
      default: '',
      trim: true
    },
    expectedDeparture: {
      type: Date,
      default: null
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    gatePassCode: {
      type: String,
      default: null,
      trim: true
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true
    },
    remarks: {
      type: String,
      default: '',
      trim: true
    }
  },
  {
    timestamps: true
  }
);

const Visitor = mongoose.model('Visitor', visitorSchema);

export { Visitor };
export default Visitor;
