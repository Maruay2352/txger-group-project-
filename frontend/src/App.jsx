// frontend/src/App.jsx
import React, { useState, useEffect } from 'react';

// ตัวดักจับท่อ API อัตโนมัติข้ามคลาวด์ (ใช้ได้ทั้งเครื่อง localhost:5002 และเซิร์ฟเวอร์จริงบนอินเทอร์เน็ต)
const API_BASE_URL = window.location.hostname === 'localhost' 
  ? 'https://txger-backend.onrender.com' 
  : window.location.origin;

function LuxuryImageSlideshow({ images, altText }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  useEffect(() => {
    if (!images || images.length <= 1) return;
    const timer = setInterval(() => { setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length); }, 4500); 
    return () => clearInterval(timer);
  }, [images]);
  if (!images || images.length === 0) return <div style={{ height: '100%', backgroundColor: '#eae7dc' }}></div>;
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#111' }}>
      {images.map((imgUrl, index) => {
        const isActive = index === currentIndex;
        return (
          <img key={index} src={imgUrl} alt={`${altText} - ${index}`} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0, opacity: isActive ? 1 : 0, transform: isActive ? 'scale(1) translateX(0px)' : 'scale(1.08) translateX(20px)', filter: isActive ? 'blur(0px) brightness(1)' : 'blur(8px) brightness(0.6)', transition: 'opacity 1.2s cubic-bezier(0.23, 1, 0.32, 1), transform 1.6s cubic-bezier(0.16, 1, 0.3, 1), filter 1.4s cubic-bezier(0.25, 1, 0.5, 1)' }} />
        );
      })}
    </div>
  );
}

function App() {
  // สเตตัสควบคุมแอนิเมชั่นเปิดตัว 2 จังหวะเพื่อความลื่นไหลระดับ 60fps ไร้รอยสะดุด
  const [isSplashMounted, setIsSplashMounted] = useState(true); // ใช้ถอด Component ออกจาก DOM
  const [isSplashFading, setIsSplashFading] = useState(false);  // ใช้คุมการเฟด/เลื่อนม่าน

  const [pageUrlView, setPageUrlView] = useState('main'); 
  const [urlBookingId, setUrlBookingId] = useState('');
  
  const [customerRefundForm, setCustomerRefundForm] = useState({ bankName: 'พร้อมเพย์ (PromptPay)', accountNumber: '', accountName: '' });
  const [isRefundSubmitted, setIsRefundSubmitted] = useState(false);

  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', checkInDate: '', checkOutDate: '' });
  const [bookingStep, setBookingStep] = useState('form'); 
  const [currentBookingId, setCurrentBookingId] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    // 🎭 แอนิเมชั่นจังหวะที่ 1: เล่นไป 2.5 วินาที แล้วสั่งเริ่มกระบวนการเลื่อนม่านเฟดขึ้นด้านบน
    const fadeTimer = setTimeout(() => {
      setIsSplashFading(true);
    }, 2500);

    // 🎭 แอนิเมชั่นจังหวะที่ 2: พอเลื่อนม่านเสร็จสมบูรณ์ (ผ่านไปอีก 1.2 วินาที) สั่งถอด Splash ออกจากสารระบบถาวร หน้าเว็บหลักจะสแตนด์บายรออย่างสมบูรณ์แบบ
    const unmountTimer = setTimeout(() => {
      setIsSplashMounted(false);
    }, 3700);

    const queryParams = new URLSearchParams(window.location.search);
    const viewParam = queryParams.get('view');
    const idParam = queryParams.get('bookingId');
    if (viewParam === 'refund' && idParam) {
      setPageUrlView('refund_form'); setUrlBookingId(idParam);
    }
    const fetchAvailableRooms = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/rooms`);
        if (response.ok) setRooms(await response.json());
      } catch (error) { console.error(error); }
    };
    fetchAvailableRooms();
    const interval = setInterval(fetchAvailableRooms, 5000);
    return () => { clearInterval(interval); clearTimeout(fadeTimer); clearTimeout(unmountTimer); };
  }, []);

  const handleCustomerRefundSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE_URL}/api/refunds/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: urlBookingId, bankName: customerRefundForm.bankName, accountNumber: customerRefundForm.accountNumber, accountName: customerRefundForm.accountName })
      });
      if (response.ok) setIsRefundSubmitted(true);
    } catch (error) { alert('ระบบรับข้อมูลขัดข้อง'); }
  };

  const handleInfoSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          roomId: selectedRoom._id, 
          customerName: formData.name, 
          phone: formData.phone, 
          email: formData.email, 
          checkIn: formData.checkInDate, 
          checkOut: formData.checkOutDate 
        })
      });
      const data = await response.json();
      if (response.ok) { setCurrentBookingId(data._id); setBookingStep('payment'); }
    } catch (error) { alert('ฐานข้อมูลขัดข้อง'); }
  };

  const handleSlipSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) return alert('กรุณาเลือกรูปภาพสลิป');
    setIsUploading(true);
    const uploadForm = new FormData();
    uploadForm.append('slip', selectedFile);
    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${currentBookingId}/slip`, { method: 'POST', body: uploadForm });
      if (response.ok) { setBookingStep('success'); }
    } catch (error) { alert('ล้มเหลว'); } finally { setIsUploading(false); }
  };

  const closeAndReset = () => {
    setSelectedRoom(null); setBookingStep('form'); setCurrentBookingId(null); setSelectedFile(null);
    setFormData({ name: '', phone: '', email: '', checkInDate: '', checkOutDate: '' });
  };

  if (pageUrlView === 'refund_form') {
    return (
      <div style={{ backgroundColor: '#f9f9f6', minHeight: '100vh', padding: '60px 20px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif' }}>
        <div style={{ backgroundColor: '#ffffff', padding: '45px', maxWidth: '480px', width: '100%', border: '1px solid #e8e6e0', boxShadow: '0 25px 50px rgba(0,0,0,0.02)' }}>
          <header style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h2 style={{ color: '#e03131', margin: 0, fontSize: '1.8rem', letterSpacing: '4px' }}>TXGER GROUP</h2>
            <p style={{ margin: '5px 0 0 0', color: '#8a857c', fontSize: '0.75rem' }}>ระบบลงทะเบียนช่องทางการรับเงินคืนมัดจำแรกเข้า</p>
          </header>
          {!isRefundSubmitted ? (
            <form onSubmit={handleCustomerRefundSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.75rem', color: '#706c64', fontWeight: 'bold' }}>ชื่อ-นามสกุล เจ้าของบัญชี <span style={{ color: '#e03131' }}>(ต้องตรงกับชื่อผู้จอง)</span></label>
                <input type="text" required placeholder="ระบุชื่อจริง-นามสกุลจริง" style={{ width: '100%', padding: '10px 0', border: 'none', borderBottom: '1px solid #1a1a1a', fontSize: '0.95rem', outline: 'none' }} value={customerRefundForm.accountName} onChange={(e) => setCustomerRefundForm({...customerRefundForm, accountName: e.target.value})} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.75rem', color: '#706c64', fontWeight: 'bold' }}>เลือกธนาคารปลายทาง</label>
                <select style={{ width: '100%', padding: '10px', border: '1px solid #1a1a1a', outline: 'none', backgroundColor: '#fff', fontSize: '0.95rem' }} value={customerRefundForm.bankName} onChange={(e) => setCustomerRefundForm({...customerRefundForm, bankName: e.target.value})}>
                  <option value="พร้อมเพย์ (PromptPay)">พร้อมเพย์ (PromptPay)</option>
                  <option value="ธนาคารกสิกรไทย (KPLUS)">ธนาคารกสิกรไทย (KPLUS)</option>
                  <option value="ธนาคารไทยพาณิชย์ (SCB EASY)">ธนาคารไทยพาณิชย์ (SCB EASY)</option>
                  <option value="ธนาคารกรุงเทพ">ธนาคารกรุงเทพ</option>
                  <option value="ธนาคารกรุงไทย">ธนาคารกรุงไทย</option>
                  <option value="ธนาคารทหารไทยธนชาต (ttb)">ธนาคารทหารไทยธนชาต (ttb)</option>
                  <option value="ธนาคารกรุงศรีอยุธยา">ธนาคารกรุงศรีอยุธยา</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.75rem', color: '#706c64', fontWeight: 'bold' }}>เลขบัญชีธนาคาร หรือเบอร์พร้อมเพย์</label>
                <input type="text" required placeholder="ระบุเลขบัญชี" style={{ width: '100%', padding: '10px 0', border: 'none', borderBottom: '1px solid #1a1a1a', fontSize: '0.95rem', outline: 'none' }} value={customerRefundForm.accountNumber} onChange={(e) => setCustomerRefundForm({...customerRefundForm, accountNumber: e.target.value})} />
              </div>
              <button type="submit" style={{ background: '#e03131', color: 'white', border: 'none', padding: '16px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}>🚀 ยืนยันข้อมูลส่งคำขอรับเงินคืน</button>
            </form>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: '3.5rem', color: '#2b8a3e', marginBottom: '15px' }}>✓</div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#706c64' }}>ข้อมูลส่งเข้าสารระบบของแอดมินโครงการเรียบร้อยแล้ว</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#f9f9f6', minHeight: '100vh', padding: '60px 20px', position: 'relative' }}>
      
      <style>{`
        @keyframes grandReveal { 0% { opacity: 0; transform: translateY(15px); filter: blur(4px); } 100% { opacity: 1; transform: translateY(0); filter: blur(0); } }
        .luxury-card { animation: grandReveal 1s cubic-bezier(0.19, 1, 0.22, 1) both; transition: all 0.4s ease; }
        .luxury-card:hover { transform: translateY(-8px); box-shadow: 0 20px 40px rgba(154,140,117,0.1); }
        .btn-luxury { transition: all 0.3s ease; }
        .btn-luxury:hover { background-color: #9a8c75 !important; color: white !important; }

        /* 👑 คอนโทรลดีไซน์แอนิเมชั่นระดับมาสเตอร์พีซ (HarmonyOS NEXT Core Mechanics) */
        @keyframes lineGrow { 0% { width: 0%; opacity: 0; } 100% { width: 40%; opacity: 1; } }
        @keyframes txtRise { 0% { transform: translateY(25px); opacity: 0; filter: blur(4px); } 100% { transform: translateY(0); opacity: 1; filter: blur(0); } }
        @keyframes sloganFade { 0% { opacity: 0; letter-spacing: 0px; } 100% { opacity: 0.7; letter-spacing: 3px; } }
        
        .luxury-splash-bg {
          position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          background-color: #111111; display: flex; flex-direction: column;
          justify-content: center; align-items: center; z-index: 99999;
          transition: transform 1.2s cubic-bezier(0.85, 0, 0.15, 1), opacity 0.8s ease, visibility 1.2s;
        }
        /* จังหวะดีดม่านเลื่อนขึ้นฟ้าอย่างนุ่มนวลพริ้วไหว */
        .luxury-splash-bg.fade-out {
          transform: translateY(-100%);
          opacity: 0;
          visibility: hidden;
        }
        .luxury-splash-title {
          color: #ffffff; font-size: 2.5rem; font-weight: 300; letter-spacing: 12px; margin: 0;
          animation: txtRise 1.4s cubic-bezier(0.16, 1, 0.3, 1) both; animation-delay: 0.3s;
        }
        .luxury-splash-line {
          height: 1px; background-color: #9a8c75; margin: 20px 0;
          animation: lineGrow 1.5s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: 0.1s;
        }
        .luxury-splash-slogan {
          color: #9a8c75; font-size: 0.8rem; text-transform: uppercase; font-weight: 300; margin: 0;
          animation: sloganFade 1.6s cubic-bezier(0.19, 1, 0.22, 1) both; animation-delay: 0.8s;
        }
      `}</style>

      {/* 🌟 หน้ากากเปิดตัวแบบถอด Component ทิ้งถาวรเมื่อทำงานเสร็จ ไม่กวนการสตรีมฟรอนต์เอนด์หลัก */}
      {isSplashMounted && (
        <div className={`luxury-splash-bg ${isSplashFading ? 'fade-out' : ''}`}>
          <h1 className="luxury-splash-title">TXGER GROUP</h1>
          <div className="luxury-splash-line"></div>
          <p className="luxury-splash-slogan">The Refined Living Experience</p>
        </div>
      )}

      {/* 🏛️ โครงสร้างเนื้อหาหลักของเว็บ (รันได้อย่างสมบูรณ์แบบข้ามแรมเครื่องตามสเปคเดิมทั้งหมด) */}
      <header style={{ textAlign: 'center', maxWidth: '900px', margin: '0 auto 60px auto' }}>
        <h1 style={{ color: '#1a1a1a', margin: 0, fontSize: '2.4rem', letterSpacing: '8px', fontWeight: '300' }}>TXGER GROUP</h1>
        <div style={{ width: '40px', height: '1px', backgroundColor: '#9a8c75', margin: '20px auto' }}></div>
        <p style={{ margin: 0, color: '#8a857c', fontSize: '0.85rem', letterSpacing: '2px', textTransform: 'uppercase' }}>สุนทรียภาพแห่งการอยู่อาศัยที่เหนือระดับ</p>
      </header>

      <main style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '40px' }}>
          {rooms.map((room, index) => (
            <div key={room._id} className="luxury-card" style={{ backgroundColor: '#ffffff', border: '1px solid #e8e6e0', animationDelay: `${index * 0.1}s` }}>
              <div style={{ height: '260px', width: '100%', overflow: 'hidden', position: 'relative' }}>
                <LuxuryImageSlideshow images={room.images} altText={room.type} />
              </div>
              <div style={{ padding: '30px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '400' }}>{room.name}</h3>
                  <span style={{ fontSize: '0.8rem', color: '#9a8c75' }}>{room.type}</span>
                </div>
                <p style={{ margin: '15px 0 30px 0', color: '#706c64', fontSize: '0.9rem', lineHeight: '1.6' }}>{room.description || 'ห้องพักตกแต่งระดับลักชัวรี พร้อมสิ่งอำนวยความสะดวกครบครัน'}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f0ede6', paddingTop: '25px' }}>
                  <div><span style={{ fontSize: '0.75rem', color: '#a19c91', display: 'block' }}>อัตราค่าเช่า</span><strong>{room.price ? room.price.toLocaleString() : 0} บาท</strong></div>
                  {room.status === 'available' ? (
                    <button className="btn-luxury" style={{ backgroundColor: '#1a1a1a', color: '#ffffff', border: 'none', padding: '12px 24px', cursor: 'pointer', fontSize: '0.85rem' }} onClick={() => setSelectedRoom(room)}>ส่งคำขอจองห้องพัก</button>
                  ) : (
                    <span style={{ fontSize: '0.85rem', color: '#c0b6a3', letterSpacing: '1px' }}>{room.status === 'booked' ? '🔒 มีผู้เช่าแล้ว' : '⏳ รอแอดมินยืนยัน'}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Pop-up ระบบกรอกบิลชำระเงินลูกค้า */}
      {selectedRoom && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(17, 17, 17, 0.4)', backdropFilter: 'blur(15px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
          <div style={{ backgroundColor: '#ffffff', padding: '50px', maxWidth: '460px', width: '100%', border: '1px solid #e8e6e0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '35px' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '400' }}>
                {bookingStep === 'form' && `รายละเอียดคำขอจอง : ${selectedRoom.name}`}
                {bookingStep === 'payment' && `ชำระเงินมัดจำ : ${selectedRoom.name}`}
                {bookingStep === 'success' && `ส่งคำขอสำเร็จ`}
              </h3>
              <button style={{ background: 'none', border: 'none', fontSize: '1.8rem', cursor: 'pointer' }} onClick={closeAndReset}>×</button>
            </div>

            {bookingStep === 'form' && (
              <form onSubmit={handleInfoSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div><label style={{ fontSize: '0.75rem', color: '#706c64' }}>ชื่อ - นามสกุล ผู้เข้าพัก</label><input type="text" required placeholder="กรอกชื่อ-นามสกุลจริง" style={{ width: '100%', padding: '10px 0', border: 'none', borderBottom: '1px solid #1a1a1a', outline: 'none' }} value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} /></div>
                <div><label style={{ fontSize: '0.75rem', color: '#706c64' }}>เบอร์โทรศัพท์ติดต่อ</label><input type="tel" required placeholder="กรอกเบอร์โทรศัพท์" style={{ width: '100%', padding: '10px 0', border: 'none', borderBottom: '1px solid #1a1a1a', outline: 'none' }} value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} /></div>
                <div><label style={{ fontSize: '0.75rem', color: '#706c64' }}>ที่อยู่อีเมล</label><input type="email" required placeholder="example@email.com" style={{ width: '100%', padding: '10px 0', border: 'none', borderBottom: '1px solid #1a1a1a', outline: 'none' }} value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div><label style={{ fontSize: '0.75rem' }}>วันที่เข้าอยู่</label><input type="date" required style={{ width: '100%', padding: '10px 0', border: 'none', borderBottom: '1px solid #1a1a1a' }} value={formData.checkInDate} onChange={(e) => setFormData({...formData, checkInDate: e.target.value})} /></div>
                  <div><label style={{ fontSize: '0.75rem' }}>วันที่ย้ายออก</label><input type="date" required style={{ width: '100%', padding: '10px 0', border: 'none', borderBottom: '1px solid #1a1a1a' }} value={formData.checkOutDate} onChange={(e) => setFormData({...formData, checkOutDate: e.target.value})} /></div>
                </div>
                <button type="submit" className="btn-luxury" style={{ backgroundColor: '#1a1a1a', color: 'white', border: 'none', padding: '16px', cursor: 'pointer' }}>ต่อไป เพื่อชำระเงินมัดจำ</button>
              </form>
            )}

            {bookingStep === 'payment' && (
              <form onSubmit={handleSlipSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div style={{ backgroundColor: '#fdfbf7', padding: '25px', textAlign: 'center', border: '1px solid #e8e6e0' }}>
                  <span style={{ fontSize: '0.75rem', color: '#9a8c75', display: 'block', marginBottom: '10px', letterSpacing: '1px', textTransform: 'uppercase' }}>PROMPTPAY QR CODE</span>
                  <div style={{ backgroundColor: '#ffffff', padding: '10px', display: 'inline-block', border: '1px solid #f0ede6', marginBottom: '15px' }}>
                    <img src={`https://promptpay.io/0621785381/${selectedRoom.price}.png`} alt="Dynamic QR" style={{ width: '180px', height: '180px', display: 'block' }} />
                  </div>
                  <div style={{ fontSize: '0.9rem', color: '#1a1a1a', lineHeight: '1.7', borderTop: '1px solid #f0ede6', paddingTop: '15px', marginTop: '5px' }}>
                    ธนาคารกสิกรไทย (KBANK)<br/>
                    หมายเลขบัญชี: <strong style={{ fontSize: '1.15rem', color: '#1a1a1a', letterSpacing: '0.5px' }}>151-2-87056-9</strong><br/>
                    ชื่อบัญชี: <strong>บจก. ไทเกอร์ กรุ๊ป (TXGER GROUP)</strong><br/>
                    ยอดเงินมัดจำ: <strong style={{ color: '#9a8c75', fontSize: '1.15rem' }}>{selectedRoom.price ? selectedRoom.price.toLocaleString() : 0}.00 บาท</strong>
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.75rem', color: '#706c64' }}>📸 อัปโหลดรูปภาพหลักฐานสลิปการโอนเงิน</label>
                  <input type="file" accept="image/*" required style={{ fontSize: '0.85rem' }} onChange={(e) => setSelectedFile(e.target.files[0])} />
                </div>
                <button type="submit" className="btn-luxury" disabled={isUploading} style={{ backgroundColor: '#1a1a1a', color: 'white', padding: '16px', cursor: 'pointer', fontSize: '0.9rem', border: 'none', fontWeight: 'bold' }}>
                  {isUploading ? 'กำลังอัปโหลดสลิปธุรกรรม...' : 'ยืนยันธุรกรรมการจองห้องพัก'}
                </button>
              </form>
            )}

            {bookingStep === 'success' && (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: '3rem', color: '#9a8c75' }}>✓</div>
                <p style={{ fontSize: '0.85rem', color: '#666' }}>ส่งข้อมูลสลิปเข้าสารระบบเรียบร้อยแล้ว!</p>
                <button onClick={closeAndReset} style={{ backgroundColor: '#1a1a1a', color: 'white', border: 'none', padding: '12px 35px', marginTop: '25px', cursor: 'pointer' }}>กลับสู่หน้าหลัก</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
