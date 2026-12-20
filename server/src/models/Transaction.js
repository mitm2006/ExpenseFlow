import mongoose from 'mongoose';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  TRANSACTION_TYPES,
  isValidCategoryForType,
} from '../utils/constants.js';
import { isValidDateString } from '../utils/date.js';

const ALL_CATEGORIES = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: [1, 'Amount must be greater than zero'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'Amount must be stored as an integer in paise',
      },
    },
    category: {
      type: String,
      enum: ALL_CATEGORIES,
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [1, 'Description is required'],
      maxlength: [140, 'Description cannot exceed 140 characters'],
    },
    date: {
      type: String,
      required: [true, 'Date is required'],
      validate: {
        validator: isValidDateString,
        message: 'Date must be a valid YYYY-MM-DD calendar date',
      },
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

transactionSchema.pre('validate', function validateCategoryMatchesType(next) {
  if (!isValidCategoryForType(this.type, this.category)) {
    this.invalidate('category', `Category "${this.category}" is not valid for type "${this.type}"`);
  }
  next();
});

transactionSchema.index({ userId: 1, date: -1, createdAt: -1 });
transactionSchema.index({ userId: 1, category: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
