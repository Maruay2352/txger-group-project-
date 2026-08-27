// backend/models/Booking.js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    roomNumber: { type: String, required: true },
    tenantName: { type: String, required: true },
    tenantPhone: { type: String, required: true },
    checkInDate: { type: Date, required: true },
    status: { 
        type: String, 
        enum: ['pending_payment', 'pending_verification', 'confirmed', 'rejected'], 
        default: 'pending_payment' 
    },
    slipImage: { type: String, default: '' }, // เก็บชื่อไฟล์รูปภาพสลิป เช่น "slip-17182569.png"
    amountPaid: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);