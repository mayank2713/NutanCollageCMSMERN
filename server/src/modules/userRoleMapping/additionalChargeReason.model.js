import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    reason_name: { type: String, default: '' },
    status: { type: Number, default: 1 },
  },
  {
    collection: 'm_additional_charge_reason',
    timestamps: false,
    strict: false,
  }
);

export default mongoose.model(
  'AdditionalChargeReason',
  schema,
  'm_additional_charge_reason'
);