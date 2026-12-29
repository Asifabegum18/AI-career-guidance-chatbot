import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'model'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  meta: {
    source: { type: String, default: '' },
    model: { type: String, default: '' },
    promptVersion: { type: String, default: '' },
  },
}, { timestamps: true });

const ConversationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    default: 'New Conversation',
    trim: true,
    maxlength: 120,
  },
  messages: [MessageSchema],
}, { timestamps: true });

ConversationSchema.index({ user: 1, updatedAt: -1 });

export default mongoose.model('Conversation', ConversationSchema);
