import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES } from '../utils/constants.js';
import { MAX_SUPPORTED_YEAR, MIN_SUPPORTED_YEAR } from '../utils/date.js';

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: [1, 'Budget amount must be greater than zero'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'Budget amount must be stored as an integer in paise',
      },
    },
    month: {
      type: Number,
      required: true,
      min: [1, 'Month must be between 1 and 12'],
      max: [12, 'Month must be between 1 and 12'],
      validate: {
        validator: Number.isInteger,
        message: 'Month must be an integer',
      },
    },
    year: {
      type: Number,
      required: true,
      min: [MIN_SUPPORTED_YEAR, `Year must be >= ${MIN_SUPPORTED_YEAR}`],
      max: [MAX_SUPPORTED_YEAR, `Year must be <= ${MAX_SUPPORTED_YEAR}`],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be an integer',
      },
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

budgetSchema.index({ userId: 1, year: 1, month: 1, category: 1 }, { unique: true });

export const Budget = mongoose.model('Budget', budgetSchema);
