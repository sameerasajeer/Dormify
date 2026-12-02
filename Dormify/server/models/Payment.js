import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: ['rent', 'deposit', 'fine', 'mess', 'electricity', 'maintenance', 'other'],
      default: 'rent'
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative']
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required']
    },
    paidDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'overdue'],
      default: 'pending'
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'bankTransfer', 'upi', 'card', 'online', 'netBanking', 'net_banking', 'razorpay', null],
      default: null
    },
    transactionId: {
      type: String,
      default: null,
      trim: true
    },
    razorpayOrderId: {
      type: String,
      default: null,
      trim: true
    },
    razorpayPaymentId: {
      type: String,
      default: null,
      trim: true
    },
    razorpaySignature: {
      type: String,
      default: null,
      trim: true
    },
    month: {
      type: String,
      default: () => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
      }
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    receiptNumber: {
      type: String,
      unique: true
    },
    isSavedReceipt: {
      type: Boolean,
      default: false
    },
    corrections: [
      {
        date: { type: Date, default: Date.now },
        remark: { type: String, required: true },
        originalAmount: Number,
        newAmount: Number,
        adjustedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
      }
    ]
  },
  {
    timestamps: true
  }
);

// Auto-generate receiptNumber before save if not present & normalize paymentMethod
paymentSchema.pre('save', function (next) {
  if (!this.receiptNumber) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    this.receiptNumber = `RCP-${Date.now()}-${randomSuffix}`;
  }
  if (this.paymentMethod === 'bankTransfer' || this.paymentMethod === 'netBanking' || this.paymentMethod === 'net_banking') {
    this.paymentMethod = 'bank_transfer';
  }
  next();
});

// Unique compound index: No duplicate rent payments for the same resident and billing month
paymentSchema.index(
  { residentId: 1, month: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: 'rent'
    }
  }
);

const Payment = mongoose.model('Payment', paymentSchema);

export { Payment };
export default Payment;
