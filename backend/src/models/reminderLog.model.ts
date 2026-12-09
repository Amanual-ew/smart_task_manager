import mongoose, { Document, Schema } from 'mongoose';

export type ReminderLogStatus = 'processing' | 'sent';

export interface IReminderLog extends Document {
  _id: mongoose.Types.ObjectId;
  taskId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  deadlineSnapshot: Date;
  status: ReminderLogStatus;
  sentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const reminderLogSchema = new Schema<IReminderLog>(
  {
    taskId: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    deadlineSnapshot: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['processing', 'sent'],
      default: 'processing',
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Guarantees at most one reminder per (taskId, deadlineSnapshot).
// Changing task.deadline produces a new deadlineSnapshot, resetting eligibility automatically.
reminderLogSchema.index({ taskId: 1, deadlineSnapshot: 1 }, { unique: true });

export const ReminderLog = mongoose.model<IReminderLog>('ReminderLog', reminderLogSchema);
