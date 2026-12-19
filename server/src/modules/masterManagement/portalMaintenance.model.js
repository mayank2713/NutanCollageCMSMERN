import mongoose from "mongoose";

export const PORTAL_MAINTENANCE_COLLECTION = "m_portal_maintenance";

const portalMaintenanceSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    maintenance_status: { type: Number, required: true, enum: [0, 1] },
    remarks: { type: String, default: null, maxlength: 255 },
    created_date: { type: String, default: null },
    created_by: { type: Number, required: true, default: 0 },
    updated_date: { type: String, default: null },
    updated_by: { type: Number, default: 0 },
  },
  {
    timestamps: false,
    versionKey: false,
    collection: PORTAL_MAINTENANCE_COLLECTION,
    autoCreate: false,
    autoIndex: false,
  }
);

const PortalMaintenance =
  mongoose.models.PortalMaintenance ||
  mongoose.model("PortalMaintenance", portalMaintenanceSchema);

export default PortalMaintenance;
