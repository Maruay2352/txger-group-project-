import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import multer from 'multer';
import nodemailer from 'nodemailer';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ดึงค่าจาก Environment Variable (MONGO_URI)
const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/your_database';

mongoose.connect(mongoURI)
  .then(() => console.log('MongoDB Connected Successfully!'))
  .catch((err) => console.error('MongoDB Connection Error:', err));


// Multer Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

// Mongoose Schemas
const roomSchema = new mongoose.Schema({
  name: String,
  type: String,
  price: Number,
  status: { type: String, default: 'available' },
  images: [String]
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
  customerName: String,
  email: String,
  phone: String,
  checkIn: String,
  checkOut: String,
  totalPrice: Number,
  slipUrl: String,
  status: { type: String, default: 'pending' }
}, { timestamps: true });

const refundSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
  bankName: String,
  accountNumber: String,
  accountName: String,
  amount: Number,
  slipUrl: String,
  status: { type: String, default: 'pending' }
}, { timestamps: true });

const Room = mongoose.model('Room', roomSchema);
const Booking = mongoose.model('Booking', bookingSchema);
const Refund = mongoose.model('Refund', refundSchema);

// Nodemailer Transporter (ดึงค่าจาก GMAIL_USER และ GMAIL_PASS)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS
  }
});

// --- ROOM ENDPOINTS ---
app.get('/api/rooms', async (req, res) => {
  try {
    const rooms = await Room.find();
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/rooms', upload.array('images', 5), async (req, res) => {
  try {
    const imageUrls = req.files.map(file => `${BASE_URL}/uploads/${file.filename}`);
    const room = new Room({ ...req.body, images: imageUrls });
    await room.save();
    res.status(201).json(room);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/rooms/:id', async (req, res) => {
  try {
    await Room.findByIdAndDelete(req.params.id);
    res.json({ message: 'Room deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- BOOKING ENDPOINTS ---
app.get('/api/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find().populate('roomId');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/bookings', upload.single('slip'), async (req, res) => {
  try {
    const slipUrl = req.file ? `${BASE_URL}/uploads/${req.file.filename}` : '';
    const booking = new Booking({ ...req.body, slipUrl });
    await booking.save();
    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/bookings/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findByIdAndUpdate(req.params.id, { status }, { new: true });
    
    // ส่งอีเมลเมื่ออนุมัติการจอง
    if (status === 'approved' && booking.email) {
      const refundLink = `${BASE_URL}/?view=refund&bookingId=${booking._id}`;
      await transporter.sendMail({
        from: process.env.GMAIL_USER,
        to: booking.email,
        subject: 'TXGER GROUP - ยืนยันสิทธิ์การเข้าพัก',
        html: `<p>การจองของคุณได้รับการอนุมัติแล้ว</p>
               <p>หากต้องการยื่นขอรับเงินมัดจำคืน สามารถคลิกได้ที่ลิงก์นี้: <a href="${refundLink}">${refundLink}</a></p>`
      });
    }

    res.json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/bookings/:id', async (req, res) => {
  try {
    await Booking.findByIdAndDelete(req.params.id);
    res.json({ message: 'Booking deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/bookings', async (req, res) => {
  try {
    await Booking.deleteMany({});
    res.json({ message: 'All bookings cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- REFUND ENDPOINTS ---
app.get('/api/refunds', async (req, res) => {
  try {
    const refunds = await Refund.find().populate('bookingId');
    res.json(refunds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/refunds', async (req, res) => {
  try {
    const refund = new Refund(req.body);
    await refund.save();
    res.status(201).json(refund);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/refunds/:id/approve', upload.single('slip'), async (req, res) => {
  try {
    const slipUrl = req.file ? `${BASE_URL}/uploads/${req.file.filename}` : '';
    const refund = await Refund.findByIdAndUpdate(
      req.params.id, 
      { status: 'approved', slipUrl }, 
      { new: true }
    );
    res.json(refund);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
